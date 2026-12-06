// src/modules/livestream-cast/LiveSpectatorModal.tsx
import React, { useState, useEffect, useCallback } from 'react';
import {
  View,
  Text,
  TouchableOpacity,
  StyleSheet,
  ScrollView,
  Platform,
  ActivityIndicator,
} from 'react-native';
import { supabase } from '../../utils/supabase';
import { LiveMatchItem } from '../tournament-core/ArenaHubScreen';
import { AppLang } from '../i18n/translations';

interface Props {
  lang?: AppLang;
  match: LiveMatchItem;
  onClose: () => void;
}

function getVoterFingerprint(): string {
  if (typeof window === 'undefined' || !window.localStorage) return `anon_${Date.now()}`;
  let fp = window.localStorage.getItem('vibespeak_arena_voter_fp');
  if (!fp) {
    fp = `voter_${Math.random().toString(36).slice(2, 10)}_${Date.now()}`;
    window.localStorage.setItem('vibespeak_arena_voter_fp', fp);
  }
  return fp;
}

function convertToYouTubeEmbed(url?: string): string | null {
  if (!url) return null;
  const match = url.match(
    /(?:youtu\.be\/|youtube\.com\/(?:watch\?v=|live\/|embed\/|shorts\/))([a-zA-Z0-9_-]{11})/
  );
  return match && match[1] ? `https://www.youtube.com/embed/${match[1]}?autoplay=1&mute=1` : null;
}

export default function LiveSpectatorModal({ lang = 'vi', match, onClose }: Props) {
  const isVi = lang === 'vi';

  const [liveData, setLiveData] = useState<any>(match);
  const [hasVoted, setHasVoted] = useState<'P1' | 'P2' | null>(null);
  const [voting, setVoting] = useState<boolean>(false);
  const [refreshing, setRefreshing] = useState<boolean>(false);
  const [voteNotice, setVoteNotice] = useState<string>('');

  const fetchLatestMatch = useCallback(async () => {
    if (!supabase) return;
    setRefreshing(true);
    try {
      const { data } = await supabase
        .from('matches')
        .select('*')
        .eq('id', match.id)
        .maybeSingle();
      if (data) setLiveData(data);
    } finally {
      setRefreshing(false);
    }
  }, [match.id]);

  useEffect(() => {
    if (!supabase) return;

    fetchLatestMatch();

    const fp = getVoterFingerprint();
    supabase
      .from('match_votes')
      .select('voted_for')
      .eq('match_id', match.id)
      .eq('voter_fingerprint', fp)
      .maybeSingle()
      .then(({ data }) => {
        if (data?.voted_for) setHasVoted(data.voted_for as 'P1' | 'P2');
      });

    const channel = supabase
      .channel(`spectator-match-${match.id}`)
      .on(
        'postgres_changes',
        { event: 'UPDATE', schema: 'public', table: 'matches', filter: `id=eq.${match.id}` },
        (payload) => {
          if (payload.new) setLiveData(payload.new);
        }
      )
      .subscribe();

    return () => {
      supabase.removeChannel(channel);
    };
  }, [match.id, fetchLatestMatch]);

  const handleVote = async (side: 'P1' | 'P2') => {
    if (hasVoted || voting || !supabase) return;
    setVoting(true);
    setVoteNotice('');
    try {
      const fp = getVoterFingerprint();
      const { error } = await supabase.from('match_votes').insert([
        {
          match_id: match.id,
          voter_fingerprint: fp,
          voted_for: side,
        },
      ]);

      if (error) {
        setVoteNotice(
          isVi
            ? '⚠️ Thiết bị của bạn đã bình chọn cho trận đấu này rồi.'
            : '⚠️ This device has already cast a vote for this match.'
        );
        setHasVoted(side);
        return;
      }

      const { data: latestRow } = await supabase
        .from('matches')
        .select('audience_votes_p1, audience_votes_p2')
        .eq('id', match.id)
        .maybeSingle();

      const currentP1 = Number(latestRow?.audience_votes_p1 ?? liveData.audience_votes_p1 ?? 0);
      const currentP2 = Number(latestRow?.audience_votes_p2 ?? liveData.audience_votes_p2 ?? 0);
      const nextP1 = currentP1 + (side === 'P1' ? 1 : 0);
      const nextP2 = currentP2 + (side === 'P2' ? 1 : 0);

      await supabase
        .from('matches')
        .update({ audience_votes_p1: nextP1, audience_votes_p2: nextP2 })
        .eq('id', match.id);

      setLiveData((prev: any) => ({
        ...prev,
        audience_votes_p1: nextP1,
        audience_votes_p2: nextP2,
      }));
      setHasVoted(side);
      setVoteNotice(
        isVi
          ? '✅ Đã ghi nhận phiếu bình chọn của bạn!'
          : '✅ Your audience vote has been recorded!'
      );
    } finally {
      setVoting(false);
    }
  };

  const embedUrl = convertToYouTubeEmbed(liveData.live_stream_url);
  const votesP1 = Number(liveData.audience_votes_p1 || 0);
  const votesP2 = Number(liveData.audience_votes_p2 || 0);
  const rawTotal = votesP1 + votesP2;
  const p1Pct = rawTotal === 0 ? 50 : Math.round((votesP1 / rawTotal) * 100);
  const p2Pct = rawTotal === 0 ? 50 : 100 - p1Pct;

  const feedbackText = isVi
    ? liveData.ai_feedback?.vi
    : liveData.ai_feedback?.en || liveData.ai_feedback?.vi;

  return (
    <View style={styles.container}>
      <View style={styles.innerMax}>
        <View style={styles.header}>
          <TouchableOpacity style={styles.backBtn} onPress={onClose}>
            <Text style={styles.backText}>{isVi ? '← SẢNH GIẢI ĐẤU' : '← ARENA HUB'}</Text>
          </TouchableOpacity>
          <Text style={styles.liveTitle}>
            🔴 LIVESTREAM • {liveData.mode} ({liveData.cefr_level})
          </Text>
          <TouchableOpacity style={styles.refreshBtn} onPress={fetchLatestMatch} disabled={refreshing}>
            {refreshing ? (
              <ActivityIndicator size="small" color="#10B981" />
            ) : (
              <Text style={styles.refreshText}>🔄 {liveData.live_status || 'LIVE'}</Text>
            )}
          </TouchableOpacity>
        </View>

        <ScrollView contentContainerStyle={{ paddingBottom: 40 }}>
          {embedUrl && Platform.OS === 'web' && (
            <View style={styles.videoWrapper}>
              {React.createElement('iframe', {
                src: embedUrl,
                style: { width: '100%', height: '260px', border: 'none', borderRadius: '12px' },
                allow: 'autoplay; encrypted-media',
                allowFullScreen: true,
              })}
            </View>
          )}

          <View style={styles.promptCard}>
            <Text style={styles.promptLabel}>
              {isVi ? '📌 CHỦ ĐỀ / KIẾN NGHỊ TRẬN ĐẤU:' : '📌 MATCH TOPIC / DEBATE MOTION:'}
            </Text>
            <Text style={styles.promptText}>
              {liveData.prompt_data?.motion_en ||
                liveData.prompt_data?.prompt_en ||
                (isVi ? 'Đang cập nhật đề bài trực tiếp...' : 'Loading live match prompt...')}
            </Text>
          </View>

          <View style={styles.versusRow}>
            <View style={[styles.playerCard, { borderColor: '#38BDF8' }]}>
              <Text style={styles.sideTag}>
                {liveData.mode === 'DEBATE'
                  ? isVi
                    ? 'PHE ỦNG HỘ (PRO)'
                    : 'PROPOSITION (PRO)'
                  : isVi
                  ? 'THÍ SINH 1'
                  : 'COMPETITOR 1'}
              </Text>
              <Text style={styles.playerName}>{liveData.player1_name}</Text>
              <Text style={[styles.playerScore, { color: '#38BDF8' }]}>
                {liveData.player1_score || 0}
                {isVi ? 'đ' : ' pts'}
              </Text>
              {liveData.player1_audio_url && Platform.OS === 'web' ? (
                <View style={{ width: '100%', marginTop: 8 }}>
                  {React.createElement('audio', {
                    controls: true,
                    src: liveData.player1_audio_url,
                    style: { width: '100%', height: 34 },
                  })}
                </View>
              ) : null}
            </View>

            {liveData.player2_name ? (
              <View style={[styles.playerCard, { borderColor: '#A78BFA' }]}>
                <Text style={[styles.sideTag, { color: '#A78BFA' }]}>
                  {liveData.mode === 'DEBATE'
                    ? isVi
                      ? 'PHE PHẢN ĐỐI (CON)'
                      : 'OPPOSITION (CON)'
                    : isVi
                    ? 'THÍ SINH 2'
                    : 'COMPETITOR 2'}
                </Text>
                <Text style={styles.playerName}>{liveData.player2_name}</Text>
                <Text style={[styles.playerScore, { color: '#A78BFA' }]}>
                  {liveData.player2_score || 0}
                  {isVi ? 'đ' : ' pts'}
                </Text>
                {liveData.player2_audio_url && Platform.OS === 'web' ? (
                  <View style={{ width: '100%', marginTop: 8 }}>
                    {React.createElement('audio', {
                      controls: true,
                      src: liveData.player2_audio_url,
                      style: { width: '100%', height: 34 },
                    })}
                  </View>
                ) : null}
              </View>
            ) : null}
          </View>

          {liveData.player2_name && (
            <View style={styles.voteBox}>
              <Text style={styles.voteTitle}>
                {isVi
                  ? '👏 BÌNH CHỌN KHÁN GIẢ TRỰC TIẾP (1 PHIẾU / KHÁN GIẢ)'
                  : '👏 LIVE AUDIENCE VOTING (1 VOTE / SPECTATOR)'}
              </Text>
              <View style={styles.progressTrack}>
                <View style={[styles.progressFillP1, { width: `${p1Pct}%` }]} />
                <View style={[styles.progressFillP2, { width: `${p2Pct}%` }]} />
              </View>
              <View style={styles.voteCountRow}>
                <Text style={{ color: '#38BDF8', fontSize: 11, fontWeight: '800' }}>
                  {liveData.player1_name}: {votesP1} {isVi ? 'phiếu' : 'votes'} ({p1Pct}%)
                </Text>
                <Text style={{ color: '#A78BFA', fontSize: 11, fontWeight: '800' }}>
                  {liveData.player2_name}: {votesP2} {isVi ? 'phiếu' : 'votes'} ({p2Pct}%)
                </Text>
              </View>

              <View style={styles.voteBtnRow}>
                <TouchableOpacity
                  style={[styles.voteBtn, { backgroundColor: '#38BDF8' }, hasVoted && { opacity: 0.55 }]}
                  disabled={Boolean(hasVoted) || voting}
                  onPress={() => handleVote('P1')}
                >
                  <Text style={styles.voteBtnText}>
                    {hasVoted === 'P1'
                      ? isVi
                        ? '✅ ĐÃ CHỌN P1'
                        : '✅ VOTED P1'
                      : isVi
                      ? `👏 CỔ VŨ ${liveData.player1_name}`
                      : `👏 CHEER ${liveData.player1_name}`}
                  </Text>
                </TouchableOpacity>

                <TouchableOpacity
                  style={[styles.voteBtn, { backgroundColor: '#A78BFA' }, hasVoted && { opacity: 0.55 }]}
                  disabled={Boolean(hasVoted) || voting}
                  onPress={() => handleVote('P2')}
                >
                  <Text style={styles.voteBtnText}>
                    {hasVoted === 'P2'
                      ? isVi
                        ? '✅ ĐÃ CHỌN P2'
                        : '✅ VOTED P2'
                      : isVi
                      ? `🔥 CỔ VŨ ${liveData.player2_name}`
                      : `🔥 CHEER ${liveData.player2_name}`}
                  </Text>
                </TouchableOpacity>
              </View>
              {voteNotice ? <Text style={styles.voteNotice}>{voteNotice}</Text> : null}
            </View>
          )}

          {feedbackText ? (
            <View style={styles.feedbackCard}>
              <Text style={styles.feedbackHeader}>
                {isVi
                  ? '🤖 NHẬN XÉT TỪ HỘI ĐỒNG GIÁM KHẢO AI:'
                  : '🤖 AI EXAMINER BOARD FEEDBACK:'}
              </Text>
              <Text style={styles.feedbackBody}>{feedbackText}</Text>
            </View>
          ) : null}
        </ScrollView>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: '#0B1120', padding: 16 },
  innerMax: { maxWidth: 960, width: '100%', alignSelf: 'center', flex: 1 },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: 14,
    gap: 8,
  },
  backBtn: {
    paddingHorizontal: 12,
    paddingVertical: 8,
    backgroundColor: '#111827',
    borderRadius: 8,
    borderWidth: 1,
    borderColor: 'rgba(255,255,255,0.14)',
  },
  backText: { color: '#CBD5E1', fontSize: 11, fontWeight: '800' },
  liveTitle: { color: '#F43F5E', fontSize: 13, fontWeight: '900', textAlign: 'center', flex: 1 },
  refreshBtn: {
    backgroundColor: '#111827',
    paddingHorizontal: 10,
    paddingVertical: 7,
    borderRadius: 8,
    borderWidth: 1,
    borderColor: 'rgba(16,185,129,0.45)',
  },
  refreshText: { color: '#6EE7B7', fontSize: 10.5, fontWeight: '900' },

  videoWrapper: {
    marginBottom: 14,
    borderRadius: 14,
    overflow: 'hidden',
    borderWidth: 1.5,
    borderColor: 'rgba(244,63,94,0.6)',
    backgroundColor: '#020617',
  },
  promptCard: {
    backgroundColor: '#111827',
    padding: 15,
    borderRadius: 14,
    borderWidth: 1,
    borderColor: 'rgba(250,204,21,0.45)',
    marginBottom: 14,
  },
  promptLabel: { color: '#FACC15', fontSize: 10.5, fontWeight: '900', marginBottom: 5 },
  promptText: { color: '#FFFFFF', fontSize: 14, fontWeight: '800', lineHeight: 21 },

  versusRow: { flexDirection: 'row', flexWrap: 'wrap', gap: 12, marginBottom: 14 },
  playerCard: {
    flexGrow: 1,
    flexBasis: 260,
    backgroundColor: '#111827',
    borderRadius: 14,
    borderWidth: 1.5,
    padding: 14,
    alignItems: 'center',
  },
  sideTag: { color: '#38BDF8', fontSize: 10, fontWeight: '900', marginBottom: 4 },
  playerName: { color: '#FFFFFF', fontSize: 14, fontWeight: '800', textAlign: 'center', marginBottom: 4 },
  playerScore: { fontSize: 26, fontWeight: '900' },

  voteBox: {
    backgroundColor: '#111827',
    borderRadius: 14,
    borderWidth: 1,
    borderColor: 'rgba(255,255,255,0.1)',
    padding: 15,
    marginBottom: 14,
  },
  voteTitle: { color: '#FACC15', fontSize: 11, fontWeight: '900', textAlign: 'center', marginBottom: 10 },
  progressTrack: {
    flexDirection: 'row',
    height: 10,
    borderRadius: 5,
    overflow: 'hidden',
    backgroundColor: '#0B1120',
    marginBottom: 8,
  },
  progressFillP1: { backgroundColor: '#38BDF8', height: '100%' },
  progressFillP2: { backgroundColor: '#A78BFA', height: '100%' },
  voteCountRow: { flexDirection: 'row', justifyContent: 'space-between', marginBottom: 12 },
  voteBtnRow: { flexDirection: 'row', flexWrap: 'wrap', gap: 10 },
  voteBtn: { flex: 1, minWidth: 140, paddingVertical: 11, borderRadius: 10, alignItems: 'center' },
  voteBtnText: { color: '#020617', fontSize: 11, fontWeight: '900' },
  voteNotice: { color: '#6EE7B7', fontSize: 11, textAlign: 'center', marginTop: 9, fontWeight: '700' },

  feedbackCard: {
    backgroundColor: '#111827',
    borderRadius: 14,
    borderWidth: 1,
    borderColor: 'rgba(16,185,129,0.4)',
    padding: 14,
  },
  feedbackHeader: { color: '#6EE7B7', fontSize: 11, fontWeight: '900', marginBottom: 6 },
  feedbackBody: { color: '#E2E8F0', fontSize: 12.5, lineHeight: 19 },
});
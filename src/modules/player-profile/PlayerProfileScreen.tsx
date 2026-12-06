// E:\DuAnAI\VipeSpeak-arena\src\modules\player-profile\PlayerProfileScreen.tsx
import React, { useState, useEffect, useRef } from 'react';
import {
  View,
  Text,
  TouchableOpacity,
  StyleSheet,
  ScrollView,
  ActivityIndicator,
  TextInput,
  Platform,
} from 'react-native';
import { supabase } from '../../utils/supabase';
import { AppLang } from '../i18n/translations';

interface Props {
  lang?: AppLang;
  initialStudentCode?: string;
  onBack: () => void;
  onNavigateEvents?: () => void;
}

const CEFR_ORDER: Record<string, number> = {
  A1: 1,
  A2: 2,
  B1: 3,
  B2: 4,
  C1: 5,
  C2: 6,
};

function scoreToCefrCode(score: number): string {
  if (score >= 92) return 'C2';
  if (score >= 82) return 'C1';
  if (score >= 70) return 'B2';
  if (score >= 56) return 'B1';
  if (score >= 40) return 'A2';
  return 'A1';
}

function getHigherCefr(a?: string, b?: string): string {
  const upA = String(a || '').toUpperCase();
  const upB = String(b || '').toUpperCase();
  const rankA = CEFR_ORDER[upA] || 0;
  const rankB = CEFR_ORDER[upB] || 0;
  if (rankA === 0 && rankB === 0) return 'A1';
  return rankA >= rankB ? upA : upB;
}

function derivePeakFloorLevel(peakScore: number, resolvedCefr: string, isVi: boolean): string {
  const effectiveLevel = getHigherCefr(resolvedCefr, scoreToCefrCode(peakScore));
  if (effectiveLevel === 'C2') return isVi ? 'C2 (Khóa sàn C1+)' : 'C2 (Floor Locked C1+)';
  if (effectiveLevel === 'C1') return isVi ? 'C1 (Khóa sàn B2+)' : 'C1 (Floor Locked B2+)';
  if (effectiveLevel === 'B2') return isVi ? 'B2 (Khóa sàn B1+)' : 'B2 (Floor Locked B1+)';
  if (effectiveLevel === 'B1') return isVi ? 'B1 (Khóa sàn A2+)' : 'B1 (Floor Locked A2+)';
  return isVi ? `${effectiveLevel} (Đang tích lũy)` : `${effectiveLevel} (Building Foundation)`;
}

function normalizeStudentCode(raw: string): string {
  return raw.trim().toUpperCase().replace(/^SPEAK-/, '').trim();
}

function isOfficialPlacementMatch(m: any): boolean {
  const round = String(m?.round_name || '').toLowerCase();
  const feedbackVi = String(m?.ai_feedback?.vi || '').toLowerCase();
  const feedbackEn = String(m?.ai_feedback?.en || '').toLowerCase();
  return (
    m?.mode === 'SOLO' &&
    (round.includes('cefr 5-stage benchmark') ||
      round.includes('cefr official assessment') ||
      round.includes('kiểm định') ||
      round.includes('placement') ||
      round.includes('benchmark') ||
      feedbackVi.includes('báo cáo xếp hạng năng lực nói cefr') ||
      feedbackVi.includes('chứng nhận đạt chuẩn cefr') ||
      feedbackEn.includes('cefr speaking benchmark'))
  );
}

function compressAvatarToBlob(file: File): Promise<{ blob: Blob; dataUrl: string }> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = (ev) => {
      const img = new (window as any).Image();
      img.onload = () => {
        const canvas = document.createElement('canvas');
        const size = 240;
        canvas.width = size;
        canvas.height = size;
        const ctx = canvas.getContext('2d');
        const minSide = Math.min(img.width, img.height);
        const sx = (img.width - minSide) / 2;
        const sy = (img.height - minSide) / 2;
        ctx?.drawImage(img, sx, sy, minSide, minSide, 0, 0, size, size);
        const dataUrl = canvas.toDataURL('image/jpeg', 0.85);
        canvas.toBlob(
          (blob) => {
            canvas.width = 0;
            canvas.height = 0;
            if (blob) resolve({ blob, dataUrl });
            else reject(new Error('Avatar compression failed'));
          },
          'image/jpeg',
          0.85
        );
      };
      img.onerror = reject;
      img.src = ev.target?.result;
    };
    reader.onerror = reject;
    reader.readAsDataURL(file);
  });
}

export default function PlayerProfileScreen({
  lang = 'vi',
  initialStudentCode = '',
  onBack,
  onNavigateEvents,
}: Props) {
  const isVi = lang === 'vi';

  const [searchCode, setSearchCode] = useState<string>(initialStudentCode);
  const [profileData, setProfileData] = useState<any>(null);
  const [matchHistory, setMatchHistory] = useState<any[]>([]);
  const [loading, setLoading] = useState<boolean>(false);

  const [avatarUrl, setAvatarUrl] = useState<string>('');
  const [isUploadingAvatar, setIsUploadingAvatar] = useState<boolean>(false);
  const [avatarStatusMsg, setAvatarStatusMsg] = useState<string>('');

  const avatarFileRef = useRef<any>(null);

  const loadPlayerProfileAndMatches = async (codeToLoad: string) => {
    const cleanCode = normalizeStudentCode(codeToLoad);
    if (!cleanCode || !supabase) return;

    setLoading(true);
    setAvatarStatusMsg('');
    try {
      const [profRes, matchesRes] = await Promise.all([
        supabase
          .from('profiles')
          .select('*')
          .or(`student_code.ilike.${cleanCode},student_id.ilike.${cleanCode},speak_id.ilike.SPEAK-${cleanCode}`)
          .order('updated_at', { ascending: false })
          .limit(1)
          .maybeSingle(),
        supabase
          .from('matches')
          .select('*')
          .or(`player1_code.ilike.${cleanCode},player2_code.ilike.${cleanCode}`)
          .neq('round_name', 'CLASS_LIVE_BROADCAST')
          .order('created_at', { ascending: false })
          .limit(50),
      ]);

      const prof = profRes.data || null;
      const matches = matchesRes.data || [];

      setProfileData(prof);
      setMatchHistory(matches);

      const isMarkedPending =
        String(prof?.current_cefr || '').toUpperCase() === 'UNRATED' ||
        String(prof?.badge_title || '').toLowerCase().includes('chưa làm bài') ||
        String(prof?.badge_title || '').toLowerCase().includes('chờ kiểm định');

      const placementMatches = matches.filter(isOfficialPlacementMatch);
      if (placementMatches.length > 0) {
        const computedScores = placementMatches.map((m: any) =>
          Number(m.player1_score ?? m.final_score ?? 0)
        );
        const bestHistoryScore = Math.max(...computedScores);
        const cefrExamMatch = placementMatches[0];
        const highestLevel = getHigherCefr(
          getHigherCefr(
            isMarkedPending ? '' : prof?.current_cefr || prof?.cefr_level,
            cefrExamMatch?.cefr_level
          ),
          scoreToCefrCode(bestHistoryScore)
        );

        const currentDbPeak = Number(prof?.peak_score || 0);
        const currentDbCefr = String(prof?.current_cefr || prof?.cefr_level || '').toUpperCase();

        if (bestHistoryScore > currentDbPeak || highestLevel !== currentDbCefr || isMarkedPending) {
          const latestName =
            prof?.full_name ||
            placementMatches[0]?.player1_name?.replace(/\s*\([^)]*\)\s*$/, '') ||
            cleanCode;

          const syncPayload = {
            student_code: cleanCode,
            student_id: cleanCode,
            speak_id: `SPEAK-${cleanCode}`,
            full_name: latestName,
            cefr_level: highestLevel,
            current_cefr: highestLevel,
            peak_score: Math.max(currentDbPeak, bestHistoryScore),
            badge_title: `${highestLevel} Benchmarked Speaker`,
          };

          if (prof?.id) {
            await supabase.from('profiles').update(syncPayload).eq('id', prof.id);
          } else {
            await supabase.from('profiles').insert([syncPayload]);
          }
          setProfileData((prev: any) => ({ ...(prev || {}), ...syncPayload }));
        }
      }

      if (prof?.avatar_url) {
        setAvatarUrl(prof.avatar_url);
      } else {
        const { data: pubUrlObj } = supabase.storage
          .from('submissions')
          .getPublicUrl(`avatars/${cleanCode}.jpg`);
        if (pubUrlObj?.publicUrl) {
          setAvatarUrl(`${pubUrlObj.publicUrl}?t=${Date.now()}`);
        } else {
          setAvatarUrl('');
        }
      }
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    if (initialStudentCode) {
      setSearchCode(initialStudentCode);
      loadPlayerProfileAndMatches(initialStudentCode);
    }
  }, [initialStudentCode]);

  const handleAvatarSelected = async (fileList: FileList | null) => {
    if (!fileList || fileList.length === 0) return;
    const cleanCode = normalizeStudentCode(searchCode);
    if (!cleanCode) {
      setAvatarStatusMsg(
        isVi
          ? '⚠️ Vui lòng nhập MSSV vào ô tra cứu trước khi chụp/tải ảnh đại diện!'
          : '⚠️ Please enter your Student ID in the search bar before uploading an avatar!'
      );
      return;
    }

    setIsUploadingAvatar(true);
    setAvatarStatusMsg(
      isVi
        ? '⏳ Đang nén và lưu ảnh đại diện SPEAK-ID...'
        : '⏳ Compressing and saving SPEAK-ID avatar...'
    );
    try {
      const { blob, dataUrl } = await compressAvatarToBlob(fileList[0]);
      setAvatarUrl(dataUrl);

      if (supabase) {
        const storagePath = `avatars/${cleanCode}.jpg`;
        const { error: upErr } = await supabase.storage.from('submissions').upload(storagePath, blob, {
          contentType: 'image/jpeg',
          upsert: true,
        });

        if (!upErr) {
          const { data: urlObj } = supabase.storage.from('submissions').getPublicUrl(storagePath);
          if (urlObj?.publicUrl) {
            const freshUrl = `${urlObj.publicUrl}?t=${Date.now()}`;
            setAvatarUrl(freshUrl);
            if (profileData?.id) {
              await supabase
                .from('profiles')
                .update({ avatar_url: urlObj.publicUrl })
                .eq('id', profileData.id);
            }
          }
        }
      }
      setAvatarStatusMsg(
        isVi
          ? `✅ Đã cập nhật ảnh đại diện cho SPEAK-${cleanCode}!`
          : `✅ Updated avatar for SPEAK-${cleanCode}!`
      );
    } catch (err: any) {
      setAvatarStatusMsg(
        isVi
          ? `❌ Lỗi tải ảnh đại diện: ${err?.message || 'Thử lại sau'}`
          : `❌ Avatar upload failed: ${err?.message || 'Please try again'}`
      );
    } finally {
      setIsUploadingAvatar(false);
    }
  };

  const cleanSearch = normalizeStudentCode(searchCode);
  const totalMatches = matchHistory.length;
  const winsCount = matchHistory.filter(
    (m) => normalizeStudentCode(m.winner_code || '') === cleanSearch
  ).length;
  const winRate = totalMatches > 0 ? Math.round((winsCount / totalMatches) * 100) : 0;

  const placementOnlyMatches = matchHistory.filter(isOfficialPlacementMatch);
  const isAutoPromoted = String(profileData?.badge_title || '').includes('Auto-Promoted');
  const isUnassessed =
    cleanSearch.length > 0 &&
    !loading &&
    placementOnlyMatches.length === 0 &&
    !isAutoPromoted &&
    (String(profileData?.current_cefr || '').toUpperCase() === 'UNRATED' ||
      String(profileData?.badge_title || '').toLowerCase().includes('chưa làm bài') ||
      String(profileData?.badge_title || '').toLowerCase().includes('chờ kiểm định') ||
      !profileData?.current_cefr);

  const soloOnlyMatches = matchHistory.filter((m) => m.mode === 'SOLO');
  const allSoloScores = soloOnlyMatches.map((m) =>
    Number(m.player1_score ?? m.final_score ?? 0)
  );
  const historySoloPeak = allSoloScores.length > 0 ? Math.max(...allSoloScores) : 0;
  const peakScore = isUnassessed
    ? 0
    : Math.max(Number(profileData?.peak_score || 0), historySoloPeak);

  const cefrExamMatch = placementOnlyMatches[0];
  const effectiveCefrLevel = isUnassessed
    ? isVi
      ? 'CHƯA TEST'
      : 'UNRATED'
    : getHigherCefr(
        getHigherCefr(profileData?.current_cefr || profileData?.cefr_level, cefrExamMatch?.cefr_level),
        peakScore > 0 ? scoreToCefrCode(peakScore) : 'A1'
      );

  const hasVarVerified = matchHistory.some((m) => m.live_status === 'VAR_VERIFIED');
  const hasDebateMatch = matchHistory.some((m) => m.mode === 'DEBATE');
  const speakIdBadge = cleanSearch ? `SPEAK-${cleanSearch}` : 'SPEAK-ID-2026';

  const latestMatchName = matchHistory.find((m) => {
    const isP2 = normalizeStudentCode(m.player2_code || '') === cleanSearch;
    return isP2 ? Boolean(m.player2_name) : Boolean(m.player1_name);
  });
  const resolvedMatchName = latestMatchName
    ? normalizeStudentCode(latestMatchName.player2_code || '') === cleanSearch
      ? latestMatchName.player2_name
      : latestMatchName.player1_name
    : '';

  const displayName =
    profileData?.full_name ||
    resolvedMatchName ||
    cleanSearch ||
    (isVi ? 'Thí sinh VipeSpeak Arena' : 'VipeSpeak Arena Competitor');
  const fallbackInitial = displayName.charAt(0).toUpperCase();
  const displayBadgeSubtitle = isUnassessed
    ? isVi
      ? 'Chưa hoàn thành bài Đánh giá xếp hạng năng lực nói CEFR'
      : 'CEFR Speaking Placement Benchmark not yet completed'
    : profileData?.badge_title || `${effectiveCefrLevel} Benchmarked Speaker`;

  return (
    <View style={styles.container}>
      <View style={styles.innerMax}>
        <View style={styles.header}>
          <TouchableOpacity style={styles.backBtn} onPress={onBack}>
            <Text style={styles.backText}>{isVi ? '← TRANG CHỦ' : '← HOME'}</Text>
          </TouchableOpacity>
          <Text style={styles.headerTitle}>
            {isVi
              ? '🪪 HỘ CHIẾU NĂNG LỰC SPEAK-ID & LỊCH SỬ'
              : '🪪 SPEAK-ID PROFICIENCY PASSPORT & HISTORY'}
          </Text>
          {onNavigateEvents ? (
            <TouchableOpacity style={styles.eventsLinkBtn} onPress={onNavigateEvents}>
              <Text style={styles.eventsLinkText}>
                {isVi ? '📅 Sự Kiện & Ảnh Giải' : '📅 Events & Gallery'}
              </Text>
            </TouchableOpacity>
          ) : (
            <View style={styles.verifiedTag}>
              <Text style={styles.verifiedTagText}>CEFR FLOOR LOCK</Text>
            </View>
          )}
        </View>

        <View style={styles.searchRow}>
          <TextInput
            style={styles.searchInput}
            placeholder={
              isVi
                ? 'Nhập Mã số sinh viên (VD: 2685014)...'
                : 'Enter Student ID (e.g., 2685014)...'
            }
            placeholderTextColor="#64748B"
            autoCapitalize="characters"
            value={searchCode}
            onChangeText={setSearchCode}
            onSubmitEditing={() => loadPlayerProfileAndMatches(searchCode)}
          />
          <TouchableOpacity
            style={styles.searchBtn}
            onPress={() => loadPlayerProfileAndMatches(searchCode)}
          >
            <Text style={styles.searchBtnText}>
              {isVi ? '🔍 TRA CỨU HỘ CHIẾU' : '🔍 LOOKUP PASSPORT'}
            </Text>
          </TouchableOpacity>
        </View>

        {avatarStatusMsg ? (
          <View style={styles.toastBanner}>
            <Text style={styles.toastText}>{avatarStatusMsg}</Text>
          </View>
        ) : null}

        <ScrollView contentContainerStyle={{ paddingBottom: 50 }}>
          {loading ? (
            <ActivityIndicator size="large" color="#10B981" style={{ marginVertical: 30 }} />
          ) : (
            <>
              <View
                style={[
                  styles.profileCard,
                  isUnassessed && { borderColor: 'rgba(245,158,11,0.65)' },
                ]}
              >
                <View style={styles.profileTop}>
                  <View style={styles.identityLeftRow}>
                    <View style={styles.avatarColumn}>
                      <View
                        style={[
                          styles.avatarRing,
                          isUnassessed && { borderColor: '#F59E0B' },
                        ]}
                      >
                        {avatarUrl && Platform.OS === 'web' ? (
                          // @ts-ignore
                          <img
                            src={avatarUrl}
                            alt="Avatar SPEAK-ID"
                            onError={() => setAvatarUrl('')}
                            style={{
                              width: 78,
                              height: 78,
                              borderRadius: 39,
                              objectFit: 'cover',
                            }}
                          />
                        ) : (
                          <View style={styles.avatarFallback}>
                            <Text
                              style={[
                                styles.avatarFallbackText,
                                isUnassessed && { color: '#F59E0B' },
                              ]}
                            >
                              {fallbackInitial}
                            </Text>
                          </View>
                        )}
                      </View>

                      {Platform.OS === 'web' && (
                        // @ts-ignore
                        <input
                          ref={avatarFileRef}
                          type="file"
                          accept="image/*"
                          style={{ position: 'absolute', width: 1, height: 1, opacity: 0, pointerEvents: 'none' }}
                          onChange={(e: any) => {
                            handleAvatarSelected(e.target.files);
                            e.target.value = '';
                          }}
                        />
                      )}

                      <View style={styles.avatarBtnPair}>
                        {Platform.OS === 'web' && (
                          // @ts-ignore
                          <label
                            style={{
                              backgroundColor: 'rgba(16,185,129,0.18)',
                              border: '1px solid rgba(16,185,129,0.45)',
                              paddingLeft: 8,
                              paddingRight: 8,
                              paddingTop: 4,
                              paddingBottom: 4,
                              borderRadius: 6,
                              color: '#6EE7B7',
                              fontSize: 10,
                              fontWeight: 800,
                              cursor: 'pointer',
                              position: 'relative',
                              display: 'inline-flex',
                              alignItems: 'center',
                            }}
                          >
                            {isVi ? '📷 Chụp' : '📷 Snap'}
                            <input
                              type="file"
                              accept="image/*"
                              capture="user"
                              disabled={isUploadingAvatar}
                              style={{ position: 'absolute', width: 1, height: 1, opacity: 0 }}
                              onChange={(e: any) => {
                                handleAvatarSelected(e.target.files);
                                e.target.value = '';
                              }}
                            />
                          </label>
                        )}

                        <TouchableOpacity
                          style={styles.avatarMiniBtnSky}
                          disabled={isUploadingAvatar}
                          onPress={() => avatarFileRef.current?.click()}
                        >
                          <Text style={styles.avatarMiniBtnSkyText}>
                            {isVi ? '🖼️ Tải ảnh' : '🖼️ Upload'}
                          </Text>
                        </TouchableOpacity>
                      </View>
                    </View>

                    <View style={{ flex: 1 }}>
                      <View style={styles.idPillRow}>
                        <View style={styles.speakIdPill}>
                          <Text style={styles.speakIdPillText}>{speakIdBadge}</Text>
                        </View>
                        {hasVarVerified && (
                          <View style={styles.varPill}>
                            <Text style={styles.varPillText}>🛡️ VAR VERIFIED</Text>
                          </View>
                        )}
                      </View>
                      <Text style={styles.playerName}>{displayName}</Text>
                      <Text
                        style={[
                          styles.playerSub,
                          isUnassessed && { color: '#FBBF24', fontWeight: '700' },
                        ]}
                      >
                        ID: {cleanSearch || 'N/A'} • {isUnassessed ? '⚠️' : '🏅'} {displayBadgeSubtitle}
                      </Text>
                    </View>
                  </View>

                  <View
                    style={[
                      styles.cefrBadgeBox,
                      isUnassessed && { backgroundColor: '#F59E0B' },
                    ]}
                  >
                    <Text style={styles.cefrBadgeLabel}>
                      {isUnassessed
                        ? isVi
                          ? 'TRẠNG THÁI'
                          : 'STATUS'
                        : isVi
                        ? 'CHUẨN CEFR'
                        : 'CEFR TIER'}
                    </Text>
                    <Text
                      style={[
                        styles.cefrBadgeText,
                        isUnassessed && { fontSize: 13 },
                      ]}
                    >
                      {effectiveCefrLevel}
                    </Text>
                  </View>
                </View>

                {isUnassessed ? (
                  <View style={styles.unassessedAlertBox}>
                    <Text style={styles.unassessedAlertTitle}>
                      {isVi
                        ? '⚠️ CHƯA LÀM BÀI ĐÁNH GIÁ XẾP HẠNG NĂNG LỰC NÓI CEFR'
                        : '⚠️ CEFR SPEAKING BENCHMARK NOT YET COMPLETED'}
                    </Text>
                    <Text style={styles.unassessedAlertDesc}>
                      {isVi
                        ? 'Thí sinh này chưa hoàn thành bài đánh giá xếp hạng năng lực nói CEFR 5 bước tiêu chuẩn. Vui lòng quay lại Trang chủ và chọn mục "Kiểm Định CEFR" để xác lập trình độ chính thức.'
                        : 'This candidate has not completed the standard 5-stage CEFR Speaking Benchmark yet. Please return Home and open "CEFR Lab" to establish an official rating.'}
                    </Text>
                  </View>
                ) : (
                  <View style={styles.floorLockBar}>
                    <Text style={styles.floorLockText}>
                      {isVi ? '🔒 Đỉnh năng lực: ' : '🔒 Peak Rating: '}
                      <Text style={{ color: '#10B981', fontWeight: '900' }}>
                        {peakScore}/100{isVi ? 'đ' : ' pts'}
                      </Text>{' '}
                      • {isVi ? 'Mức sàn bảo vệ: ' : 'Floor Protection: '}
                      <Text style={{ color: '#7DD3FC', fontWeight: '900' }}>
                        {derivePeakFloorLevel(peakScore, effectiveCefrLevel, isVi)}
                      </Text>
                    </Text>
                  </View>
                )}

                <View style={styles.kpiRow}>
                  <View style={styles.kpiCell}>
                    <Text style={styles.kpiLabel}>{isVi ? 'ĐIỂM ELO' : 'ELO RATING'}</Text>
                    <Text style={[styles.kpiVal, { color: '#10B981' }]}>{profileData?.elo_rating || 1000}</Text>
                  </View>
                  <View style={styles.kpiCell}>
                    <Text style={styles.kpiLabel}>{isVi ? 'TỶ LỆ THẮNG' : 'WIN RATE'}</Text>
                    <Text style={[styles.kpiVal, { color: '#38BDF8' }]}>{winRate}%</Text>
                  </View>
                  <View style={styles.kpiCell}>
                    <Text style={styles.kpiLabel}>{isVi ? 'SỐ TRẬN' : 'MATCHES'}</Text>
                    <Text style={[styles.kpiVal, { color: '#FFFFFF' }]}>{totalMatches}</Text>
                  </View>
                  <View style={styles.kpiCell}>
                    <Text style={styles.kpiLabel}>{isVi ? 'TỐC ĐỘ TB' : 'AVG PACE'}</Text>
                    <Text style={[styles.kpiVal, { color: '#F59E0B' }]}>{profileData?.avg_wpm || 120} WPM</Text>
                  </View>
                </View>

                <View style={styles.badgesRow}>
                  <View style={[styles.skillBadge, peakScore >= 80 && styles.skillBadgeUnlocked]}>
                    <Text style={styles.skillBadgeText}>
                      {peakScore >= 80
                        ? isVi
                          ? '✅ Chuẩn Âm Vị IPA'
                          : '✅ IPA Phonetics Verified'
                        : isVi
                        ? '🔒 Chuẩn Âm Vị IPA (≥80đ)'
                        : '🔒 IPA Phonetics (≥80 pts)'}
                    </Text>
                  </View>
                  <View style={[styles.skillBadge, (profileData?.avg_wpm || 120) >= 115 && styles.skillBadgeUnlocked]}>
                    <Text style={styles.skillBadgeText}>
                      {(profileData?.avg_wpm || 120) >= 115
                        ? isVi
                          ? '✅ Phản Xạ Tự Nhiên'
                          : '✅ Natural Fluency'
                        : isVi
                        ? '🔒 Phản Xạ (≥115 WPM)'
                        : '🔒 Fluency (≥115 WPM)'}
                    </Text>
                  </View>
                  <View style={[styles.skillBadge, hasDebateMatch && styles.skillBadgeUnlocked]}>
                    <Text style={styles.skillBadgeText}>
                      {hasDebateMatch
                        ? isVi
                          ? '✅ Nhà Tranh Biện Debate'
                          : '✅ Debate Challenger'
                        : isVi
                        ? '🔒 Nhà Tranh Biện Debate'
                        : '🔒 Debate Challenger'}
                    </Text>
                  </View>
                </View>
              </View>

              <Text style={styles.sectionTitle}>
                {isVi
                  ? `⚔️ LỊCH SỬ THI ĐẤU & BẢN THU AUDIO REPLAY (${matchHistory.length})`
                  : `⚔️ MATCH HISTORY & AUDIO REPLAY ARCHIVE (${matchHistory.length})`}
              </Text>

              {matchHistory.length === 0 ? (
                <Text style={styles.emptyText}>
                  {isVi
                    ? 'Chưa tìm thấy lịch sử trận đấu cho MSSV này. Hãy nhập MSSV của bạn và bấm Tra cứu!'
                    : 'No match history found for this Student ID. Enter your ID above and click Lookup!'}
                </Text>
              ) : (
                matchHistory.map((m) => {
                  const isWinner = normalizeStudentCode(m.winner_code || '') === cleanSearch;
                  const isVarDone = m.live_status === 'VAR_VERIFIED';
                  const isSandbagVoided = String(m.winner_code || '') === 'DISQUALIFIED_SANDBAG';
                  const feedbackDisplay = isVi
                    ? m.ai_feedback?.vi
                    : m.ai_feedback?.en || m.ai_feedback?.vi;

                  return (
                    <View key={m.id} style={styles.matchCard}>
                      <View style={styles.matchTopRow}>
                        <View style={{ flexDirection: 'row', gap: 6, alignItems: 'center' }}>
                          <Text style={styles.modeTag}>
                            {m.mode} • CEFR {m.cefr_level}
                          </Text>
                          {isVarDone && <Text style={styles.varMiniBadge}>🛡️ VAR</Text>}
                        </View>
                        <Text
                          style={[
                            styles.outcomeTag,
                            { color: isSandbagVoided ? '#F43F5E' : isWinner ? '#10B981' : '#F59E0B' },
                          ]}
                        >
                          {isSandbagVoided
                            ? isVi
                              ? '⚠️ VƯỢT TRẦN (ĐÔN HẠNG)'
                              : '⚠️ CEILING BREACH (PROMOTED)'
                            : isWinner
                            ? isVi
                              ? '🏆 CHIẾN THẮNG'
                              : '🏆 VICTORY'
                            : isVi
                            ? '⚔️ HOÀN THÀNH'
                            : '⚔️ COMPLETED'}{' '}
                          • {m.final_score || m.player1_score}
                          {isVi ? 'đ' : ' pts'}
                        </Text>
                      </View>

                      <Text style={styles.matchPlayers}>
                        {m.player1_name} ({m.player1_score}
                        {isVi ? 'đ' : ' pts'})
                        {m.player2_name
                          ? `  🆚  ${m.player2_name} (${m.player2_score}${isVi ? 'đ' : ' pts'})`
                          : ''}
                      </Text>

                      {m.prompt_data?.motion_en ? (
                        <Text style={styles.matchPrompt}>📌 "{m.prompt_data.motion_en}"</Text>
                      ) : null}

                      {m.player1_audio_url ? (
                        <View style={styles.audioBlock}>
                          <Text style={styles.audioLabel}>
                            {isVi ? `🎙️ Bản thu ${m.player1_name}:` : `🎙️ ${m.player1_name} Recording:`}
                          </Text>
                          {React.createElement('audio', {
                            controls: true,
                            src: m.player1_audio_url,
                            style: { width: '100%', height: 34 },
                          })}
                        </View>
                      ) : null}

                      {m.player2_audio_url ? (
                        <View style={styles.audioBlock}>
                          <Text style={[styles.audioLabel, { color: '#A78BFA' }]}>
                            {isVi ? `🎙️ Bản thu ${m.player2_name}:` : `🎙️ ${m.player2_name} Recording:`}
                          </Text>
                          {React.createElement('audio', {
                            controls: true,
                            src: m.player2_audio_url,
                            style: { width: '100%', height: 34 },
                          })}
                        </View>
                      ) : null}

                      {feedbackDisplay ? (
                        <Text style={styles.aiNote}>💬 {feedbackDisplay}</Text>
                      ) : null}
                    </View>
                  );
                })
              )}
            </>
          )}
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
  headerTitle: { color: '#FFFFFF', fontSize: 14, fontWeight: '900', textAlign: 'center', flex: 1 },
  eventsLinkBtn: {
    backgroundColor: 'rgba(167,139,250,0.16)',
    borderWidth: 1,
    borderColor: 'rgba(167,139,250,0.45)',
    paddingHorizontal: 10,
    paddingVertical: 7,
    borderRadius: 8,
  },
  eventsLinkText: { color: '#DDD6FE', fontSize: 11, fontWeight: '800' },
  verifiedTag: {
    backgroundColor: 'rgba(56,189,248,0.15)',
    borderWidth: 1,
    borderColor: 'rgba(56,189,248,0.4)',
    paddingHorizontal: 9,
    paddingVertical: 5,
    borderRadius: 8,
  },
  verifiedTagText: { color: '#7DD3FC', fontSize: 10, fontWeight: '800' },

  searchRow: { flexDirection: 'row', gap: 10, marginBottom: 14 },
  searchInput: {
    flex: 1,
    backgroundColor: '#111827',
    borderWidth: 1,
    borderColor: 'rgba(255,255,255,0.16)',
    borderRadius: 10,
    paddingHorizontal: 14,
    paddingVertical: 11,
    color: '#FFFFFF',
    fontSize: 13,
  },
  searchBtn: {
    backgroundColor: '#10B981',
    paddingHorizontal: 18,
    borderRadius: 10,
    justifyContent: 'center',
  },
  searchBtnText: { color: '#020617', fontSize: 12, fontWeight: '900' },

  toastBanner: {
    backgroundColor: 'rgba(16,185,129,0.15)',
    borderWidth: 1,
    borderColor: 'rgba(16,185,129,0.45)',
    borderRadius: 10,
    padding: 10,
    marginBottom: 12,
  },
  toastText: { color: '#6EE7B7', fontSize: 12, fontWeight: '700', textAlign: 'center' },

  profileCard: {
    backgroundColor: '#111827',
    borderRadius: 18,
    borderWidth: 1.5,
    borderColor: 'rgba(16,185,129,0.4)',
    padding: 18,
    marginBottom: 18,
    gap: 12,
  },
  profileTop: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'flex-start',
    gap: 12,
    flexWrap: 'wrap',
  },
  identityLeftRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 14,
    flex: 1,
    minWidth: 260,
  },
  avatarColumn: { alignItems: 'center', gap: 6 },
  avatarRing: {
    width: 84,
    height: 84,
    borderRadius: 42,
    borderWidth: 2.5,
    borderColor: '#10B981',
    padding: 2,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: '#0B1120',
  },
  avatarFallback: {
    width: 76,
    height: 76,
    borderRadius: 38,
    backgroundColor: '#1E293B',
    alignItems: 'center',
    justifyContent: 'center',
  },
  avatarFallbackText: { color: '#10B981', fontSize: 28, fontWeight: '900' },
  avatarBtnPair: { flexDirection: 'row', gap: 5 },
  avatarMiniBtnSky: {
    backgroundColor: 'rgba(56,189,248,0.18)',
    borderWidth: 1,
    borderColor: 'rgba(56,189,248,0.45)',
    paddingHorizontal: 7,
    paddingVertical: 4,
    borderRadius: 6,
  },
  avatarMiniBtnSkyText: { color: '#7DD3FC', fontSize: 10, fontWeight: '800' },

  idPillRow: { flexDirection: 'row', flexWrap: 'wrap', gap: 8, marginBottom: 6 },
  speakIdPill: {
    backgroundColor: 'rgba(16,185,129,0.16)',
    borderWidth: 1,
    borderColor: 'rgba(16,185,129,0.4)',
    paddingHorizontal: 9,
    paddingVertical: 3,
    borderRadius: 6,
  },
  speakIdPillText: { color: '#6EE7B7', fontSize: 11, fontWeight: '900' },
  varPill: {
    backgroundColor: 'rgba(56,189,248,0.16)',
    borderWidth: 1,
    borderColor: 'rgba(56,189,248,0.4)',
    paddingHorizontal: 9,
    paddingVertical: 3,
    borderRadius: 6,
  },
  varPillText: { color: '#7DD3FC', fontSize: 11, fontWeight: '900' },
  playerName: { color: '#FFFFFF', fontSize: 18, fontWeight: '900' },
  playerSub: { color: '#94A3B8', fontSize: 12, marginTop: 2 },
  cefrBadgeBox: {
    backgroundColor: '#10B981',
    paddingHorizontal: 14,
    paddingVertical: 8,
    borderRadius: 12,
    alignItems: 'center',
  },
  cefrBadgeLabel: { color: '#020617', fontSize: 9, fontWeight: '900' },
  cefrBadgeText: { color: '#020617', fontSize: 18, fontWeight: '900' },

  unassessedAlertBox: {
    backgroundColor: 'rgba(245,158,11,0.14)',
    borderWidth: 1,
    borderColor: 'rgba(245,158,11,0.5)',
    borderRadius: 12,
    padding: 12,
    gap: 4,
  },
  unassessedAlertTitle: {
    color: '#FBBF24',
    fontSize: 12,
    fontWeight: '900',
  },
  unassessedAlertDesc: {
    color: '#FDE68A',
    fontSize: 11.5,
    lineHeight: 17,
  },

  floorLockBar: {
    backgroundColor: '#0B1120',
    borderWidth: 1,
    borderColor: 'rgba(56,189,248,0.25)',
    borderRadius: 10,
    paddingHorizontal: 12,
    paddingVertical: 9,
  },
  floorLockText: { color: '#CBD5E1', fontSize: 12 },

  kpiRow: { flexDirection: 'row', flexWrap: 'wrap', gap: 10 },
  kpiCell: {
    flex: 1,
    minWidth: 120,
    backgroundColor: '#0B1120',
    borderWidth: 1,
    borderColor: 'rgba(255,255,255,0.08)',
    padding: 12,
    borderRadius: 12,
    alignItems: 'center',
  },
  kpiLabel: { color: '#94A3B8', fontSize: 10, fontWeight: '800', marginBottom: 4 },
  kpiVal: { color: '#FFFFFF', fontSize: 16, fontWeight: '900' },

  badgesRow: { flexDirection: 'row', flexWrap: 'wrap', gap: 8 },
  skillBadge: {
    backgroundColor: '#0B1120',
    borderWidth: 1,
    borderColor: 'rgba(255,255,255,0.1)',
    borderRadius: 8,
    paddingHorizontal: 10,
    paddingVertical: 6,
  },
  skillBadgeUnlocked: {
    backgroundColor: 'rgba(16,185,129,0.12)',
    borderColor: 'rgba(16,185,129,0.4)',
  },
  skillBadgeText: { color: '#CBD5E1', fontSize: 11, fontWeight: '700' },

  sectionTitle: { color: '#FFFFFF', fontSize: 14, fontWeight: '900', marginBottom: 12 },
  emptyText: { color: '#94A3B8', fontSize: 13, textAlign: 'center', marginVertical: 24 },

  matchCard: {
    backgroundColor: '#111827',
    borderRadius: 14,
    borderWidth: 1,
    borderColor: 'rgba(255,255,255,0.1)',
    padding: 15,
    marginBottom: 12,
    gap: 8,
  },
  matchTopRow: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: 6 },
  modeTag: { color: '#7DD3FC', fontSize: 11.5, fontWeight: '900' },
  varMiniBadge: {
    backgroundColor: 'rgba(56,189,248,0.15)',
    color: '#7DD3FC',
    fontSize: 10,
    fontWeight: '800',
    paddingHorizontal: 7,
    paddingVertical: 2,
    borderRadius: 5,
  },
  outcomeTag: { fontSize: 11.5, fontWeight: '900' },
  matchPlayers: { color: '#FFFFFF', fontSize: 13.5, fontWeight: '800' },
  matchPrompt: { color: '#CBD5E1', fontSize: 12, fontStyle: 'italic' },
  audioBlock: {
    backgroundColor: '#0B1120',
    borderWidth: 1,
    borderColor: 'rgba(255,255,255,0.08)',
    padding: 10,
    borderRadius: 10,
    marginTop: 2,
  },
  audioLabel: { color: '#6EE7B7', fontSize: 11, fontWeight: '800', marginBottom: 6 },
  aiNote: { color: '#6EE7B7', fontSize: 11.5, lineHeight: 17 },
});
// E:\DuAnAI\VipeSpeak-arena\src\modules\tournament-core\DoublesPairScreen.tsx
import React, { useState, useEffect } from 'react';
import {
  View,
  Text,
  TouchableOpacity,
  StyleSheet,
  ScrollView,
  TextInput,
  ActivityIndicator,
} from 'react-native';
import { supabase } from '../../utils/supabase';
import { AppLang } from '../i18n/translations';

export type PairBattleMode = 'ROLEPLAY' | 'RELAY';
export type CefrCode = 'A1' | 'A2' | 'B1' | 'B2' | 'C1' | 'C2';
export type VerifyTick = 'GOLD' | 'BLUE' | 'GREY';

interface PlayerSlot {
  studentCode: string;
  fullName: string;
  cefrLevel: CefrCode;
  lockedMinCefr?: CefrCode | null;
  peakScore: number;
  eloRating: number;
  verifyTick: VerifyTick;
}

interface Props {
  lang?: AppLang;
  initialMode?: PairBattleMode;
  onBack: () => void;
  onLaunchTeamMatch: (payload: {
    mode: PairBattleMode;
    divisionCefr: CefrCode;
    teamCode: string;
    player1: PlayerSlot;
    player2: PlayerSlot;
  }) => void;
}

const CEFR_WEIGHT: Record<CefrCode, number> = {
  A1: 1.0,
  A2: 2.0,
  B1: 3.0,
  B2: 4.0,
  C1: 5.0,
  C2: 6.0,
};

const CEFR_DEFAULT_SCORE: Record<CefrCode, number> = {
  A1: 35,
  A2: 48,
  B1: 63,
  B2: 75,
  C1: 85,
  C2: 94,
};

const DIVISION_PRESETS: {
  id: CefrCode;
  labelVi: string;
  labelEn: string;
  maxCefrSum: number;
  maxScoreSum: number;
  descVi: string;
  descEn: string;
}[] = [
  {
    id: 'A2',
    labelVi: 'Bảng A2 (Sơ Cấp • Trần ≤ 4.0 bậc)',
    labelEn: 'Division A2 (Elementary • Cap ≤ 4.0)',
    maxCefrSum: 4.0,
    maxScoreSum: 138,
    descVi: 'Phù hợp cặp A2 + A2 hoặc A1 + B1 (Tổng điểm AI ≤ 138đ)',
    descEn: 'For A2 + A2 or A1 + B1 pairs (Combined AI Score ≤ 138)',
  },
  {
    id: 'B1',
    labelVi: 'Bảng B1 (Trung Cấp • Trần ≤ 6.0 bậc)',
    labelEn: 'Division B1 (Intermediate • Cap ≤ 6.0)',
    maxCefrSum: 6.0,
    maxScoreSum: 158,
    descVi: 'Phù hợp cặp B1 + B1 hoặc A2 + B2 (Tổng điểm AI ≤ 158đ)',
    descEn: 'For B1 + B1 or A2 + B2 pairs (Combined AI Score ≤ 158)',
  },
  {
    id: 'B2',
    labelVi: 'Bảng B2 (Trung Cao Cấp • Trần ≤ 8.0 bậc)',
    labelEn: 'Division B2 (Upper-Inter • Cap ≤ 8.0)',
    maxCefrSum: 8.0,
    maxScoreSum: 176,
    descVi: 'Phù hợp cặp B2 + B2 hoặc B1 + C1 (Tổng điểm AI ≤ 176đ)',
    descEn: 'For B2 + B2 or B1 + C1 pairs (Combined AI Score ≤ 176)',
  },
  {
    id: 'C1',
    labelVi: 'Bảng C1–C2 (Chuyên Sâu • Trần ≤ 12.0 bậc)',
    labelEn: 'Division C1–C2 (Advanced • Cap ≤ 12.0)',
    maxCefrSum: 12.0,
    maxScoreSum: 200,
    descVi: 'Bảng Open học thuật không giới hạn trần CEFR (Tổng điểm AI ≤ 200đ)',
    descEn: 'Open academic division with uncapped CEFR ceiling (Combined Score ≤ 200)',
  },
];

function scoreToCefr(score: number): CefrCode {
  if (score >= 92) return 'C2';
  if (score >= 82) return 'C1';
  if (score >= 70) return 'B2';
  if (score >= 56) return 'B1';
  if (score >= 40) return 'A2';
  return 'A1';
}

function normalizeCode(raw: string): string {
  return raw.trim().toUpperCase().replace(/^SPEAK-/, '').trim();
}

export default function DoublesPairScreen({
  lang = 'vi',
  initialMode = 'RELAY',
  onBack,
  onLaunchTeamMatch,
}: Props) {
  const isVi = lang === 'vi';

  const [pairMode, setPairMode] = useState<PairBattleMode>(initialMode);
  const [divisionId, setDivisionId] = useState<CefrCode>('B1');
  const [allowLevelGap, setAllowLevelGap] = useState<boolean>(true);

  useEffect(() => {
    setPairMode(initialMode);
  }, [initialMode]);

  const [p1, setP1] = useState<PlayerSlot>({
    studentCode: '',
    fullName: '',
    cefrLevel: 'B1',
    lockedMinCefr: null,
    peakScore: 63,
    eloRating: 1200,
    verifyTick: 'GREY',
  });

  const [p2, setP2] = useState<PlayerSlot>({
    studentCode: '',
    fullName: '',
    cefrLevel: 'B1',
    lockedMinCefr: null,
    peakScore: 63,
    eloRating: 1200,
    verifyTick: 'GREY',
  });

  const [loadingSlot, setLoadingSlot] = useState<1 | 2 | null>(null);
  const [noticeMsg, setNoticeMsg] = useState<string>('');
  const [validatedResult, setValidatedResult] = useState<{
    isValid: boolean;
    bannerType: 'OK' | 'WARN' | 'ERR';
    bannerText: string;
    cefrSum: number;
    maxCefrSum: number;
    scoreSum: number;
    maxScoreSum: number;
    teamCode: string;
  } | null>(null);

  const activePreset = DIVISION_PRESETS.find((d) => d.id === divisionId) || DIVISION_PRESETS[1];

  useEffect(() => {
    setValidatedResult(null);
  }, [pairMode, divisionId, allowLevelGap, p1.studentCode, p1.cefrLevel, p1.peakScore, p2.studentCode, p2.cefrLevel, p2.peakScore]);

  const handleLookupPlayer = async (slot: 1 | 2) => {
    const target = slot === 1 ? p1 : p2;
    const rawInput = target.studentCode.trim();
    const rawName = target.fullName.trim();

    if (!rawInput && !rawName) {
      setNoticeMsg(
        isVi
          ? `⚠️ Vui lòng nhập MSSV hoặc Họ tên của Thí sinh ${slot}!`
          : `⚠️ Please enter Student ID or Full Name for Member ${slot}!`
      );
      return;
    }

    setLoadingSlot(slot);
    setNoticeMsg('');
    try {
      if (!supabase) return;

      const cleanId = normalizeCode(rawInput);

      let profQuery = supabase.from('profiles').select('*');
      if (cleanId) {
        profQuery = profQuery.or(
          `student_code.ilike.${cleanId},student_id.ilike.${cleanId},speak_id.ilike.SPEAK-${cleanId}`
        );
      } else {
        profQuery = profQuery.ilike('full_name', `%${rawName}%`);
      }

      const { data: profList } = await profQuery.limit(1);
      const prof = profList && profList.length > 0 ? profList[0] : null;
      const resolvedCode = normalizeCode(String(prof?.student_code || prof?.student_id || cleanId || ''));

      let officialCefrScore: number | null = null;
      let officialCefrLevel: CefrCode | null = null;
      let latestSoloOrMatchScore: number | null = null;
      let hasVar = false;

      if (resolvedCode) {
        const { data: recentMatches } = await supabase
          .from('matches')
          .select('round_name, mode, cefr_level, final_score, player1_score, player2_score, player1_code, player2_code, live_status')
          .neq('round_name', 'CLASS_LIVE_BROADCAST')
          .or(`player1_code.ilike.${resolvedCode},player2_code.ilike.${resolvedCode}`)
          .order('created_at', { ascending: false })
          .limit(15);

        if (recentMatches && recentMatches.length > 0) {
          hasVar = recentMatches.some((m: any) => m.live_status === 'VAR_VERIFIED');

          // Nhận diện cả chuẩn cũ ("CEFR Official Assessment") lẫn chuẩn 5 bước ("CEFR 5-Stage Benchmark")
          const cefrExam = recentMatches.find((m: any) => {
            const rn = String(m.round_name || '').toLowerCase();
            return rn.includes('cefr 5-stage benchmark') || rn.includes('cefr official assessment');
          });

          if (cefrExam) {
            const examScore = Number(cefrExam.final_score ?? cefrExam.player1_score ?? 0);
            if (examScore >= 10) {
              officialCefrScore = examScore;
              const rawLvl = String(cefrExam.cefr_level || '').toUpperCase() as CefrCode;
              officialCefrLevel = CEFR_WEIGHT[rawLvl] ? rawLvl : scoreToCefr(examScore);
            }
          }

          const validSoloScores = recentMatches
            .filter((m: any) => m.mode === 'SOLO')
            .map((m: any) => Number(m.player1_score ?? m.final_score ?? 0))
            .filter((s: number) => s >= 10);

          if (validSoloScores.length > 0) {
            latestSoloOrMatchScore = validSoloScores[0];
          }
        }
      }

      const profCefrRaw = String(prof?.current_cefr || prof?.cefr_level || '').toUpperCase() as CefrCode;
      const hasValidProfCefr = Boolean(CEFR_WEIGHT[profCefrRaw]);

      let finalScore = target.peakScore;
      let resolvedCefr: CefrCode = target.cefrLevel;

      if (officialCefrScore !== null && officialCefrLevel) {
        finalScore = officialCefrScore;
        resolvedCefr = officialCefrLevel;
      } else if (hasValidProfCefr) {
        resolvedCefr = profCefrRaw;
        const profScore = Number(prof?.peak_score ?? 0);
        finalScore = profScore > 0 ? profScore : CEFR_DEFAULT_SCORE[profCefrRaw];
      } else if (latestSoloOrMatchScore !== null) {
        finalScore = latestSoloOrMatchScore;
        resolvedCefr = scoreToCefr(latestSoloOrMatchScore);
      }

      // Nếu hồ sơ đã được đôn hạng hoặc xác thực bậc cao hơn, giữ bậc cao nhất để chống hạ bậc
      if (hasValidProfCefr && CEFR_WEIGHT[profCefrRaw] > CEFR_WEIGHT[resolvedCefr]) {
        resolvedCefr = profCefrRaw;
        finalScore = Math.max(finalScore, Number(prof?.peak_score || CEFR_DEFAULT_SCORE[profCefrRaw]));
      }

      const isVerified = hasVar || officialCefrScore !== null || Boolean(prof) || latestSoloOrMatchScore !== null;
      const tick: VerifyTick = hasVar ? 'GOLD' : isVerified ? 'BLUE' : 'GREY';

      const updatedSlot: PlayerSlot = {
        studentCode: resolvedCode || target.studentCode,
        fullName: prof?.full_name || target.fullName || (isVi ? `Thí sinh ${resolvedCode}` : `Candidate ${resolvedCode}`),
        cefrLevel: resolvedCefr,
        lockedMinCefr: isVerified ? resolvedCefr : null,
        peakScore: finalScore,
        eloRating: Number(prof?.elo_rating || 1200),
        verifyTick: tick,
      };

      if (slot === 1) setP1(updatedSlot);
      else setP2(updatedSlot);

      const sourceLabel =
        officialCefrScore !== null
          ? isVi
            ? 'Báo cáo CEFR Benchmark'
            : 'CEFR Benchmark Report'
          : prof
          ? isVi
            ? 'Hồ sơ SPEAK-ID'
            : 'SPEAK-ID Profile'
          : latestSoloOrMatchScore !== null
          ? isVi
            ? 'Lịch sử thi SOLO'
            : 'SOLO Match History'
          : '';

      setNoticeMsg(
        sourceLabel
          ? isVi
            ? `✅ Đã tải ${updatedSlot.fullName} (${updatedSlot.studentCode}) • Bậc ${resolvedCefr} (${finalScore}đ — ${sourceLabel})`
            : `✅ Loaded ${updatedSlot.fullName} (${updatedSlot.studentCode}) • CEFR ${resolvedCefr} (${finalScore} pts — ${sourceLabel})`
          : isVi
          ? `ℹ️ Chưa thấy hồ sơ trên Supabase cho "${rawInput || rawName}", bạn có thể chọn bậc CEFR thủ công.`
          : `ℹ️ No Supabase profile found for "${rawInput || rawName}"; you may select the CEFR tier manually.`
      );
    } finally {
      setLoadingSlot(null);
    }
  };

  const handleValidateTeam = () => {
    const code1 = normalizeCode(p1.studentCode);
    const code2 = normalizeCode(p2.studentCode);
    const w1 = CEFR_WEIGHT[p1.cefrLevel];
    const w2 = CEFR_WEIGHT[p2.cefrLevel];
    const cefrSum = Number((w1 + w2).toFixed(1));
    const scoreSum = Math.round((Number(p1.peakScore) || 0) + (Number(p2.peakScore) || 0));
    const levelGap = Math.abs(w1 - w2);
    const maxGapAllowed = allowLevelGap ? 1.0 : 0.0;

    const teamCode = `${pairMode === 'RELAY' ? 'RLY' : 'RPL'}-${divisionId}-${(code1 || 'P1').slice(-4)}${(code2 || 'P2').slice(-4)}`;

    if (!code1 || !code2) {
      setValidatedResult({
        isValid: false,
        bannerType: 'ERR',
        bannerText: isVi
          ? '❌ THIẾU THÔNG TIN: Vui lòng nhập đầy đủ MSSV của cả 2 thành viên trong cặp!'
          : '❌ MISSING DETAILS: Please enter Student IDs for both team members!',
        cefrSum,
        maxCefrSum: activePreset.maxCefrSum,
        scoreSum,
        maxScoreSum: activePreset.maxScoreSum,
        teamCode,
      });
      return;
    }

    if (code1 === code2) {
      setValidatedResult({
        isValid: false,
        bannerType: 'ERR',
        bannerText: isVi
          ? '❌ TRÙNG THÀNH VIÊN: Hai thành viên trong cặp phải là 2 thí sinh khác nhau (không nhập trùng 1 MSSV)!'
          : '❌ DUPLICATE MEMBER: Both slots must be two distinct participants (cannot use the same Student ID)!',
        cefrSum,
        maxCefrSum: activePreset.maxCefrSum,
        scoreSum,
        maxScoreSum: activePreset.maxScoreSum,
        teamCode,
      });
      return;
    }

    if (divisionId !== 'C1' && levelGap > maxGapAllowed) {
      setValidatedResult({
        isValid: false,
        bannerType: 'ERR',
        bannerText: isVi
          ? `❌ LỆCH TRÌNH ĐỘ QUÁ MỨC (${p1.cefrLevel} + ${p2.cefrLevel}): Quy chế chống "gánh đội" chỉ cho phép chênh lệch tối đa ${maxGapAllowed} bậc CEFR!`
          : `❌ EXCESSIVE SKILL GAP (${p1.cefrLevel} + ${p2.cefrLevel}): Anti-boosting rules allow a maximum gap of ${maxGapAllowed} CEFR tier(s)!`,
        cefrSum,
        maxCefrSum: activePreset.maxCefrSum,
        scoreSum,
        maxScoreSum: activePreset.maxScoreSum,
        teamCode,
      });
      return;
    }

    if (cefrSum > activePreset.maxCefrSum || scoreSum > activePreset.maxScoreSum) {
      setValidatedResult({
        isValid: false,
        bannerType: 'ERR',
        bannerText: isVi
          ? `❌ VƯỢT TRẦN BẢNG ${divisionId}: Tổng cặp (${cefrSum} bậc / ${scoreSum}đ) vượt giới hạn cho phép (${activePreset.maxCefrSum} bậc / ${activePreset.maxScoreSum}đ)!`
          : `❌ EXCEEDS DIVISION ${divisionId} CAP: Combined rating (${cefrSum} tiers / ${scoreSum} pts) exceeds the limit (${activePreset.maxCefrSum} tiers / ${activePreset.maxScoreSum} pts)!`,
        cefrSum,
        maxCefrSum: activePreset.maxCefrSum,
        scoreSum,
        maxScoreSum: activePreset.maxScoreSum,
        teamCode,
      });
      return;
    }

    if (p1.verifyTick === 'GREY' || p2.verifyTick === 'GREY') {
      setValidatedResult({
        isValid: true,
        bannerType: 'WARN',
        bannerText: isVi
          ? `⚠️ ĐỦ ĐIỀU KIỆN ĐIỂM (${p1.cefrLevel} + ${p2.cefrLevel} = ${cefrSum} bậc) NHƯNG CÓ THÍ SINH TICK XÁM — Khuyến nghị làm 1 bài test CEFR Lab trước khi vào giải chính thức!`
          : `⚠️ ELIGIBLE BY RATING (${p1.cefrLevel} + ${p2.cefrLevel} = ${cefrSum} tiers) WITH UNVERIFIED GREY TICK — Completing a 5-stage CEFR Benchmark is recommended before official matches!`,
        cefrSum,
        maxCefrSum: activePreset.maxCefrSum,
        scoreSum,
        maxScoreSum: activePreset.maxScoreSum,
        teamCode,
      });
      return;
    }

    setValidatedResult({
      isValid: true,
      bannerType: 'OK',
      bannerText: isVi
        ? `✅ HỢP LỆ CHUẨN CEFR (${p1.cefrLevel} + ${p2.cefrLevel}) — Cặp đôi đủ điều kiện thi đấu ${pairMode === 'RELAY' ? 'Tiếp Sức Relay 2vs2' : 'Nhập Vai Roleplay'} Bảng ${divisionId}!`
        : `✅ CEFR VERIFIED (${p1.cefrLevel} + ${p2.cefrLevel}) — Pair is eligible to compete in Division ${divisionId} ${pairMode === 'RELAY' ? '2v2 Relay' : 'Roleplay'}!`,
      cefrSum,
      maxCefrSum: activePreset.maxCefrSum,
      scoreSum,
      maxScoreSum: activePreset.maxScoreSum,
      teamCode,
    });
  };

  const renderTickBadge = (tick: VerifyTick) => {
    if (tick === 'GOLD') {
      return (
        <View style={[styles.tickBadge, { borderColor: '#FACC15', backgroundColor: 'rgba(250,204,21,0.16)' }]}>
          <Text style={[styles.tickText, { color: '#FDE047' }]}>🟡 VAR VERIFIED</Text>
        </View>
      );
    }
    if (tick === 'BLUE') {
      return (
        <View style={[styles.tickBadge, { borderColor: '#38BDF8', backgroundColor: 'rgba(56,189,248,0.16)' }]}>
          <Text style={[styles.tickText, { color: '#7DD3FC' }]}>🔵 AI VERIFIED</Text>
        </View>
      );
    }
    return (
      <View style={[styles.tickBadge, { borderColor: '#94A3B8', backgroundColor: 'rgba(148,163,184,0.16)' }]}>
        <Text style={[styles.tickText, { color: '#CBD5E1' }]}>
          {isVi ? '⚪ CHƯA XÁC THỰC' : '⚪ UNVERIFIED'}
        </Text>
      </View>
    );
  };

  const renderPlayerCard = (slotNum: 1 | 2, player: PlayerSlot, setPlayer: (val: PlayerSlot) => void) => (
    <View style={styles.playerBox}>
      <View style={styles.playerHeader}>
        <Text style={styles.playerTitle}>
          {slotNum === 1
            ? isVi
              ? '👤 THÀNH VIÊN 1 (ANCHOR)'
              : '👤 MEMBER 1 (ANCHOR)'
            : isVi
            ? '👤 THÀNH VIÊN 2 (PARTNER)'
            : '👤 MEMBER 2 (PARTNER)'}
        </Text>
        {renderTickBadge(player.verifyTick)}
      </View>

      <Text style={styles.label}>
        {isVi ? 'Mã MSSV / SPEAK-ID:' : 'Student ID / SPEAK-ID:'}
      </Text>
      <View style={{ flexDirection: 'row', gap: 6 }}>
        <TextInput
          style={[styles.input, { flex: 1 }]}
          placeholder={isVi ? 'VD: 2685012...' : 'e.g., 2685012...'}
          placeholderTextColor="#64748B"
          autoCapitalize="characters"
          value={player.studentCode}
          onChangeText={(txt) => setPlayer({ ...player, studentCode: txt, lockedMinCefr: null })}
          onSubmitEditing={() => handleLookupPlayer(slotNum)}
        />
        <TouchableOpacity
          style={styles.lookupBtn}
          disabled={loadingSlot === slotNum}
          onPress={() => handleLookupPlayer(slotNum)}
        >
          {loadingSlot === slotNum ? (
            <ActivityIndicator size="small" color="#38BDF8" />
          ) : (
            <Text style={styles.lookupBtnText}>{isVi ? '🔍 Tra Cứu' : '🔍 Lookup'}</Text>
          )}
        </TouchableOpacity>
      </View>

      <View style={styles.twoCol}>
        <View style={{ flex: 1, minWidth: 130 }}>
          <Text style={styles.label}>{isVi ? 'Họ và tên:' : 'Full Name:'}</Text>
          <TextInput
            style={styles.input}
            placeholder={isVi ? 'Tên thí sinh...' : 'Participant name...'}
            placeholderTextColor="#64748B"
            value={player.fullName}
            onChangeText={(txt) => setPlayer({ ...player, fullName: txt })}
            onSubmitEditing={() => handleLookupPlayer(slotNum)}
          />
        </View>
        <View style={{ width: 95 }}>
          <Text style={styles.label}>{isVi ? 'Điểm Chuẩn CEFR:' : 'CEFR Score:'}</Text>
          <TextInput
            style={styles.input}
            keyboardType="numeric"
            value={String(player.peakScore)}
            onChangeText={(txt) => {
              const num = Number(txt) || 0;
              const derived = scoreToCefr(num);
              if (player.lockedMinCefr && CEFR_WEIGHT[derived] < CEFR_WEIGHT[player.lockedMinCefr]) {
                setNoticeMsg(
                  isVi
                    ? `🔒 Hồ sơ SPEAK-ID đã khóa sàn tối thiểu bậc ${player.lockedMinCefr}, không thể hạ điểm thấp hơn!`
                    : `🔒 SPEAK-ID floor is locked at CEFR ${player.lockedMinCefr} and cannot be lowered!`
                );
                return;
              }
              setPlayer({ ...player, peakScore: num, cefrLevel: derived });
            }}
          />
        </View>
      </View>

      <Text style={styles.label}>
        {isVi ? 'Bậc Năng Lực CEFR (Khung Châu Âu):' : 'CEFR Proficiency Level:'}
      </Text>
      <View style={styles.cefrRow}>
        {(['A1', 'A2', 'B1', 'B2', 'C1', 'C2'] as CefrCode[]).map((lvl) => {
          const isBelowFloor =
            Boolean(player.lockedMinCefr) &&
            CEFR_WEIGHT[lvl] < CEFR_WEIGHT[player.lockedMinCefr as CefrCode];
          return (
            <TouchableOpacity
              key={lvl}
              disabled={isBelowFloor}
              style={[
                styles.cefrChip,
                player.cefrLevel === lvl && styles.cefrChipActive,
                isBelowFloor && { opacity: 0.35 },
              ]}
              onPress={() =>
                setPlayer({
                  ...player,
                  cefrLevel: lvl,
                  peakScore: CEFR_DEFAULT_SCORE[lvl],
                })
              }
            >
              <Text style={[styles.cefrChipText, player.cefrLevel === lvl && styles.cefrChipTextActive]}>
                {lvl} ({CEFR_WEIGHT[lvl].toFixed(1)})
              </Text>
            </TouchableOpacity>
          );
        })}
      </View>
    </View>
  );

  return (
    <View style={styles.container}>
      <View style={styles.innerMax}>
        <View style={styles.header}>
          <TouchableOpacity style={styles.backBtn} onPress={onBack}>
            <Text style={styles.backText}>{isVi ? '← TRANG CHỦ' : '← HOME'}</Text>
          </TouchableOpacity>
          <Text style={styles.headerTitle}>
            {isVi
              ? '🤝 GHÉP CẶP ĐẤU ĐÔI & TIẾP SỨC CHUẨN CEFR'
              : '🤝 CEFR DOUBLES & RELAY TEAM MATCHMAKING'}
          </Text>
          <View style={{ width: 85 }} />
        </View>

        <ScrollView contentContainerStyle={{ paddingBottom: 60 }}>
          <View style={styles.card}>
            <Text style={styles.cardTitle}>
              {isVi
                ? '⚖️ THẨM ĐỊNH ĐỘI HÌNH 2VS2 (ROLEPLAY & RELAY)'
                : '⚖️ 2V2 TEAM ROSTER AUDIT (ROLEPLAY & RELAY)'}
            </Text>
            <Text style={styles.cardSub}>
              {isVi
                ? 'Hệ thống đối chiếu bậc CEFR (A1–C2) và điểm kiểm định gốc của 2 thành viên để ghép cặp cân bằng (VD: cặp B1 + B1 đấu với cặp B1 + B1 khác), ngăn chặn tình trạng lệch trình quá mức.'
                : 'Cross-checks both members’ CEFR tiers (A1–C2) and verified benchmark scores to ensure fair 2v2 matchmaking and prevent team boosting.'}
            </Text>

            <Text style={styles.label}>
              {isVi ? '1. Chọn Thể Thức Thi Đấu Cặp Đôi:' : '1. Select Doubles Competition Format:'}
            </Text>
            <View style={styles.modeSwitchRow}>
              <TouchableOpacity
                style={[styles.modeCard, pairMode === 'RELAY' && styles.modeCardActiveGreen]}
                onPress={() => setPairMode('RELAY')}
              >
                <Text style={styles.modeTitle}>
                  {isVi ? '🏃 TIẾP SỨC ĐỒNG ĐỘI (RELAY 2VS2)' : '🏃 TEAM RELAY (2V2)'}
                </Text>
                <Text style={styles.modeDesc}>
                  {isVi
                    ? '2 thí sinh nối tiếp lập luận theo chuỗi thời gian, cộng hưởng điểm mạch lạc & từ vựng.'
                    : 'Two speakers build a continuous argument sequentially, combining coherence and lexical range.'}
                </Text>
              </TouchableOpacity>

              <TouchableOpacity
                style={[styles.modeCard, pairMode === 'ROLEPLAY' && styles.modeCardActiveSky]}
                onPress={() => setPairMode('ROLEPLAY')}
              >
                <Text style={styles.modeTitle}>
                  {isVi ? '🎭 NHẬP VAI CẶP ĐÔI (ROLEPLAY)' : '🎭 DUO ROLEPLAY'}
                </Text>
                <Text style={styles.modeDesc}>
                  {isVi
                    ? '2 thí sinh đối thoại xử lý tình huống thực tế (Phỏng vấn, Đàm phán, Dịch vụ).'
                    : 'Two speakers interact live to resolve a practical scenario (interview, negotiation, customer service).'}
                </Text>
              </TouchableOpacity>
            </View>

            <Text style={[styles.label, { marginTop: 12 }]}>
              {isVi ? '2. Chọn Bảng Đấu & Trần Điểm CEFR:' : '2. Select Division & CEFR Rating Cap:'}
            </Text>
            <View style={styles.presetGrid}>
              {DIVISION_PRESETS.map((div) => (
                <TouchableOpacity
                  key={div.id}
                  style={[styles.presetBtn, divisionId === div.id && styles.presetBtnActive]}
                  onPress={() => setDivisionId(div.id)}
                >
                  <Text style={[styles.presetTitle, divisionId === div.id && { color: '#020617' }]}>
                    {isVi ? div.labelVi : div.labelEn}
                  </Text>
                  <Text style={[styles.presetSub, divisionId === div.id && { color: '#0F172A' }]}>
                    {isVi ? div.descVi : div.descEn}
                  </Text>
                </TouchableOpacity>
              ))}
            </View>

            <TouchableOpacity
              style={styles.toleranceToggle}
              onPress={() => setAllowLevelGap((v) => !v)}
            >
              <Text style={styles.toleranceText}>
                {allowLevelGap
                  ? isVi
                    ? '☑️ Cho phép ghép lệch tối đa 1 bậc CEFR (VD: A2 + B2 tương đương cặp B1 + B1)'
                    : '☑️ Allow up to 1-tier CEFR gap (e.g., A2 + B2 balances against B1 + B1)'
                  : isVi
                  ? '🔒 Bắt buộc đồng hạng CEFR (Chỉ ghép B1 + B1, B2 + B2...)'
                  : '🔒 Strict same-tier pairing only (B1 + B1, B2 + B2...)'}
              </Text>
            </TouchableOpacity>

            <View style={styles.playersGrid}>
              {renderPlayerCard(1, p1, setP1)}
              {renderPlayerCard(2, p2, setP2)}
            </View>

            {!!noticeMsg && (
              <View style={styles.noticeBox}>
                <Text style={styles.noticeText}>{noticeMsg}</Text>
              </View>
            )}

            <TouchableOpacity style={styles.validateBtn} onPress={handleValidateTeam}>
              <Text style={styles.validateBtnText}>
                {isVi
                  ? `⚡ KIỂM TRA TRẦN CEFR & XÁC NHẬN ĐỘI HÌNH ${pairMode}`
                  : `⚡ VERIFY CEFR CAP & CONFIRM ${pairMode} ROSTER`}
              </Text>
            </TouchableOpacity>

            {validatedResult && (
              <View style={styles.resultBox}>
                <View style={styles.resultHeader}>
                  <Text style={styles.resultTitle}>
                    {isVi ? '📊 KẾT QUẢ THẨM ĐỊNH CẶP ĐẤU' : '📊 TEAM ELIGIBILITY AUDIT RESULT'}
                  </Text>
                  <Text style={styles.teamCodeTag}>
                    {isVi ? `MÃ ĐỘI: ${validatedResult.teamCode}` : `TEAM ID: ${validatedResult.teamCode}`}
                  </Text>
                </View>

                <View style={styles.metricsRow}>
                  <View style={styles.metricCell}>
                    <Text style={styles.metricLabel}>
                      {isVi ? 'TỔNG BẬC CEFR CẶP' : 'COMBINED CEFR TIERS'}
                    </Text>
                    <Text style={[styles.metricValue, { color: '#38BDF8' }]}>
                      {validatedResult.cefrSum.toFixed(1)} / {validatedResult.maxCefrSum.toFixed(1)}
                    </Text>
                  </View>
                  <View style={styles.metricCell}>
                    <Text style={styles.metricLabel}>
                      {isVi ? 'TỔNG ĐIỂM AI CẶP' : 'COMBINED AI SCORE'}
                    </Text>
                    <Text style={[styles.metricValue, { color: '#FACC15' }]}>
                      {validatedResult.scoreSum} / {validatedResult.maxScoreSum}
                      {isVi ? 'đ' : ' pts'}
                    </Text>
                  </View>
                  <View style={styles.metricCell}>
                    <Text style={styles.metricLabel}>{isVi ? 'ĐỘI HÌNH' : 'LINEUP'}</Text>
                    <Text style={[styles.metricValue, { color: '#10B981' }]}>
                      {p1.cefrLevel} + {p2.cefrLevel}
                    </Text>
                  </View>
                </View>

                <View
                  style={[
                    styles.statusBanner,
                    validatedResult.bannerType === 'OK'
                      ? styles.bannerOk
                      : validatedResult.bannerType === 'WARN'
                      ? styles.bannerWarn
                      : styles.bannerErr,
                  ]}
                >
                  <Text style={styles.bannerText}>{validatedResult.bannerText}</Text>
                </View>

                {validatedResult.isValid && (
                  <TouchableOpacity
                    style={styles.launchMatchBtn}
                    onPress={() =>
                      onLaunchTeamMatch({
                        mode: pairMode,
                        divisionCefr: divisionId,
                        teamCode: validatedResult.teamCode,
                        player1: p1,
                        player2: p2,
                      })
                    }
                  >
                    <Text style={styles.launchMatchBtnText}>
                      {isVi
                        ? `⚔️ ĐƯA CẶP ĐÔI VÀO SÀN ĐẤU ${pairMode} NGAY ➔`
                        : `⚔️ ENTER ${pairMode} ARENA STAGE NOW ➔`}
                    </Text>
                  </TouchableOpacity>
                )}
              </View>
            )}
          </View>
        </ScrollView>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: '#0B1120', padding: 16 },
  innerMax: { maxWidth: 1080, width: '100%', alignSelf: 'center', flex: 1 },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: 14,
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

  card: {
    backgroundColor: '#111827',
    borderWidth: 1,
    borderColor: 'rgba(255,255,255,0.1)',
    borderRadius: 18,
    padding: 18,
    gap: 10,
  },
  cardTitle: { color: '#FACC15', fontSize: 15, fontWeight: '900' },
  cardSub: { color: '#94A3B8', fontSize: 12.5, lineHeight: 18, marginBottom: 4 },
  label: { color: '#7DD3FC', fontSize: 11.5, fontWeight: '800', marginBottom: 4 },

  modeSwitchRow: { flexDirection: 'row', flexWrap: 'wrap', gap: 10 },
  modeCard: {
    flexGrow: 1,
    flexBasis: 280,
    backgroundColor: '#0B1120',
    borderWidth: 1.5,
    borderColor: 'rgba(255,255,255,0.12)',
    borderRadius: 12,
    padding: 12,
    gap: 4,
  },
  modeCardActiveGreen: { borderColor: '#10B981', backgroundColor: 'rgba(16,185,129,0.12)' },
  modeCardActiveSky: { borderColor: '#38BDF8', backgroundColor: 'rgba(56,189,248,0.12)' },
  modeTitle: { color: '#FFFFFF', fontSize: 13, fontWeight: '900' },
  modeDesc: { color: '#94A3B8', fontSize: 11.5, lineHeight: 16 },

  presetGrid: { flexDirection: 'row', flexWrap: 'wrap', gap: 8 },
  presetBtn: {
    flexGrow: 1,
    flexBasis: 220,
    backgroundColor: '#0B1120',
    borderWidth: 1,
    borderColor: 'rgba(255,255,255,0.12)',
    borderRadius: 10,
    padding: 10,
    gap: 3,
  },
  presetBtnActive: { backgroundColor: '#10B981', borderColor: '#10B981' },
  presetTitle: { color: '#FFFFFF', fontSize: 12, fontWeight: '900' },
  presetSub: { color: '#94A3B8', fontSize: 10.5 },

  toleranceToggle: {
    backgroundColor: 'rgba(56,189,248,0.1)',
    borderWidth: 1,
    borderColor: 'rgba(56,189,248,0.3)',
    borderRadius: 9,
    padding: 10,
  },
  toleranceText: { color: '#7DD3FC', fontSize: 11.5, fontWeight: '700' },

  playersGrid: { flexDirection: 'row', flexWrap: 'wrap', gap: 12, marginTop: 4 },
  playerBox: {
    flexGrow: 1,
    flexBasis: 340,
    backgroundColor: '#0B1120',
    borderWidth: 1,
    borderColor: 'rgba(255,255,255,0.12)',
    borderRadius: 14,
    padding: 14,
    gap: 8,
  },
  playerHeader: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' },
  playerTitle: { color: '#FACC15', fontSize: 12.5, fontWeight: '900' },
  tickBadge: { borderWidth: 1, borderRadius: 99, paddingHorizontal: 8, paddingVertical: 2 },
  tickText: { fontSize: 10, fontWeight: '900' },

  twoCol: { flexDirection: 'row', flexWrap: 'wrap', gap: 8 },
  input: {
    backgroundColor: '#111827',
    borderWidth: 1,
    borderColor: 'rgba(255,255,255,0.15)',
    borderRadius: 8,
    paddingHorizontal: 10,
    paddingVertical: 8,
    color: '#FFFFFF',
    fontSize: 12.5,
  },
  lookupBtn: {
    backgroundColor: 'rgba(56,189,248,0.16)',
    borderWidth: 1,
    borderColor: '#38BDF8',
    borderRadius: 8,
    paddingHorizontal: 11,
    justifyContent: 'center',
  },
  lookupBtnText: { color: '#38BDF8', fontSize: 11.5, fontWeight: '800' },

  cefrRow: { flexDirection: 'row', flexWrap: 'wrap', gap: 5 },
  cefrChip: {
    backgroundColor: '#111827',
    borderWidth: 1,
    borderColor: 'rgba(255,255,255,0.12)',
    borderRadius: 7,
    paddingHorizontal: 8,
    paddingVertical: 5,
  },
  cefrChipActive: { backgroundColor: '#38BDF8', borderColor: '#38BDF8' },
  cefrChipText: { color: '#94A3B8', fontSize: 10.5, fontWeight: '800' },
  cefrChipTextActive: { color: '#020617', fontWeight: '900' },

  noticeBox: {
    backgroundColor: 'rgba(56,189,248,0.12)',
    borderWidth: 1,
    borderColor: 'rgba(56,189,248,0.35)',
    borderRadius: 9,
    padding: 9,
  },
  noticeText: { color: '#7DD3FC', fontSize: 12, textAlign: 'center', fontWeight: '700' },

  validateBtn: {
    backgroundColor: '#10B981',
    paddingVertical: 13,
    borderRadius: 12,
    alignItems: 'center',
    marginTop: 4,
  },
  validateBtnText: { color: '#020617', fontSize: 13, fontWeight: '900' },

  resultBox: {
    backgroundColor: '#0B1120',
    borderWidth: 1.5,
    borderColor: '#FACC15',
    borderRadius: 14,
    padding: 14,
    marginTop: 8,
    gap: 10,
  },
  resultHeader: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap' },
  resultTitle: { color: '#FACC15', fontSize: 13.5, fontWeight: '900' },
  teamCodeTag: { color: '#38BDF8', fontSize: 11.5, fontWeight: '800' },

  metricsRow: { flexDirection: 'row', flexWrap: 'wrap', gap: 8 },
  metricCell: {
    flex: 1,
    minWidth: 110,
    backgroundColor: '#111827',
    borderWidth: 1,
    borderColor: 'rgba(255,255,255,0.1)',
    borderRadius: 10,
    padding: 10,
    alignItems: 'center',
  },
  metricLabel: { color: '#94A3B8', fontSize: 10, fontWeight: '800' },
  metricValue: { fontSize: 18, fontWeight: '900', marginTop: 2 },

  statusBanner: { padding: 11, borderRadius: 10, borderWidth: 1 },
  bannerOk: { backgroundColor: 'rgba(16,185,129,0.16)', borderColor: '#10B981' },
  bannerWarn: { backgroundColor: 'rgba(250,204,21,0.16)', borderColor: '#FACC15' },
  bannerErr: { backgroundColor: 'rgba(239,68,68,0.18)', borderColor: '#EF4444' },
  bannerText: { color: '#F8FAFC', fontSize: 12, fontWeight: '800', textAlign: 'center', lineHeight: 18 },

  launchMatchBtn: {
    backgroundColor: '#38BDF8',
    paddingVertical: 12,
    borderRadius: 10,
    alignItems: 'center',
  },
  launchMatchBtnText: { color: '#020617', fontSize: 12.5, fontWeight: '900' },
});
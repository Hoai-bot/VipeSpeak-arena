// E:\DuAnAI\VipeSpeak-arena\src\modules\tournament-core\ArenaHubScreen.tsx
import React, { useState, useEffect, useMemo } from 'react';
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
import { ARENA_TRANSLATIONS, AppLang, getBilingualText } from '../i18n/translations';

// 🔧 TÀI KHOẢN NGÂN HÀNG CÔNG TY THỤ HƯỞNG VIETQR CHÍNH THỨC
const MERCHANT_BANK_CONFIG = {
  bankId: 'ICB', // VietinBank (eFAST)
  bankDisplayName: 'VietinBank • CN Lâm Đồng - PGD Phan Đình Phùng',
  accountNo: '114002975689',
  accountName: 'CTY TNHH IC DUONG VAO TUONG LAI CUA BAN',
};

export interface TournamentItem {
  id: string;
  title: { vi: string; en: string };
  description: { vi: string; en: string };
  mode: 'SOLO' | 'RELAY' | 'ROLEPLAY' | 'DEBATE';
  cefr_level: string;
  venue_type: 'ONLINE' | 'OFFLINE';
  device_mode: 'SINGLE_DEVICE' | 'TWO_DEVICES';
  status: 'UPCOMING' | 'LIVE' | 'ENDED';
  organizer_name: string;
  currency: 'VND' | 'USD';
  platform_fee: number;
  entry_fee_per_student: number;
  platform_commission_percent: number;
  start_at: string;
}

export interface LiveMatchItem {
  id: string;
  tournament_id: string;
  round_name: string;
  room_code?: string;
  mode: 'SOLO' | 'RELAY' | 'ROLEPLAY' | 'DEBATE';
  cefr_level: string;
  player1_code?: string;
  player2_code?: string;
  player1_name: string;
  player2_name?: string;
  player1_score: number;
  player2_score: number;
  final_score?: number;
  player1_audio_url?: string | null;
  player2_audio_url?: string | null;
  ai_feedback?: { vi?: string; en?: string } | null;
  live_status: string;
  live_stream_url?: string;
  audience_votes_p1: number;
  audience_votes_p2: number;
  created_at?: string;
}

interface PricingPackage {
  key: 'TRIAL' | 'CLUB' | 'PRO' | 'CENTER';
  badgeVi: string;
  badgeEn: string;
  nameVi: string;
  nameEn: string;
  baseFeeVnd: number;
  commissionPercent: number;
  ipaQuotaLabelVi: string;
  ipaQuotaLabelEn: string;
  featuresVi: string[];
  featuresEn: string[];
  accentColor: string;
}

const ARENA_PACKAGES: PricingPackage[] = [
  {
    key: 'TRIAL',
    badgeVi: '🆓 DÙNG THỬ NỘI BỘ',
    badgeEn: '🆓 INTERNAL TRIAL',
    nameVi: 'Gói Lớp Học Thử Nghiệm',
    nameEn: 'Trial Classroom',
    baseFeeVnd: 0,
    commissionPercent: 0,
    ipaQuotaLabelVi: '10 lượt AI IPA',
    ipaQuotaLabelEn: '10 AI IPA Audits',
    featuresVi: ['Mở 1 phòng thi nội bộ', 'Đầy đủ 4 chế độ SOLO/RELAY/ROLEPLAY/DEBATE'],
    featuresEn: ['1 internal classroom arena', 'Full SOLO/RELAY/ROLEPLAY/DEBATE modes'],
    accentColor: '#94A3B8',
  },
  {
    key: 'CLUB',
    badgeVi: '🥉 GÓI GIẢI LẺ CLUB',
    badgeEn: '🥉 CLUB SINGLE EVENT',
    nameVi: 'Gói CLB / Sự Kiện Lẻ',
    nameEn: 'Club Single Event',
    baseFeeVnd: 199000,
    commissionPercent: 6,
    ipaQuotaLabelVi: 'Tặng 30 lượt IPA',
    ipaQuotaLabelEn: '+30 IPA Audits Included',
    featuresVi: ['Tối đa 50 thí sinh / giải', 'Mở full Phòng Audio VAR Giảng Viên', 'Tự động đối soát lệ phí VietQR'],
    featuresEn: ['Up to 50 participants / event', 'Full Instructor Audio VAR Room', 'Automated VietQR fee reconciliation'],
    accentColor: '#38BDF8',
  },
  {
    key: 'PRO',
    badgeVi: '🥈 GÓI MỞ RỘNG PRO',
    badgeEn: '🥈 PRO CHAMPIONSHIP',
    nameVi: 'Gói Giải Đấu Quy Mô Lớn',
    nameEn: 'Pro Championship',
    baseFeeVnd: 399000,
    commissionPercent: 5,
    ipaQuotaLabelVi: 'Tặng 100 lượt IPA',
    ipaQuotaLabelEn: '+100 IPA Audits Included',
    featuresVi: ['Không giới hạn thí sinh', 'Full Audio VAR + Livestream đa sân', 'Lưu trữ toàn bộ Audio Replay'],
    featuresEn: ['Unlimited participants', 'Full Audio VAR + Multi-stage Livestream', 'Complete Audio Replay archive'],
    accentColor: '#A78BFA',
  },
  {
    key: 'CENTER',
    badgeVi: '🥇 TRUNG TÂM / KHOA THÁNG',
    badgeEn: '🥇 CENTER MONTHLY SAAS',
    nameVi: 'Gói Trung Tâm Anh Ngữ',
    nameEn: 'Center Monthly SaaS',
    baseFeeVnd: 790000,
    commissionPercent: 4,
    ipaQuotaLabelVi: 'Tặng 500 lượt IPA/tháng',
    ipaQuotaLabelEn: '+500 IPA Audits / Month',
    featuresVi: ['Tổ chức thi & xếp lớp CEFR không giới hạn 30 ngày', 'Cấp chứng nhận QR mang thương hiệu đơn vị'],
    featuresEn: ['Unlimited CEFR placement & tournaments for 30 days', 'Custom QR benchmark reports for your institution'],
    accentColor: '#10B981',
  },
];

function mapScoreToCefrTier(score: number): string {
  if (score >= 92) return 'C2';
  if (score >= 82) return 'C1';
  if (score >= 70) return 'B2';
  if (score >= 56) return 'B1';
  if (score >= 40) return 'A2';
  return 'A1';
}

interface Props {
  lang?: AppLang;
  onChangeLang?: (newLang: AppLang) => void;
  initialTab?: 'TOURNAMENTS' | 'AUDIO_VAR';
  onNavigateCefrTest: () => void;
  onNavigateProfile: () => void;
  onEnterMatchStage: (tournament: TournamentItem, matchId?: string) => void;
  onWatchLivestream: (match: LiveMatchItem) => void;
}

export default function ArenaHubScreen({
  lang: externalLang,
  onChangeLang,
  initialTab = 'TOURNAMENTS',
  onNavigateCefrTest,
  onNavigateProfile,
  onEnterMatchStage,
  onWatchLivestream,
}: Props) {
  const [internalLang, setInternalLang] = useState<AppLang>(externalLang || 'vi');
  const lang = externalLang ?? internalLang;
  const t = ARENA_TRANSLATIONS[lang];
  const isVi = lang === 'vi';

  const handleToggleLanguage = () => {
    const nextLang: AppLang = lang === 'vi' ? 'en' : 'vi';
    setInternalLang(nextLang);
    if (onChangeLang) onChangeLang(nextLang);
  };

  useEffect(() => {
    if (externalLang) setInternalLang(externalLang);
  }, [externalLang]);

  const [hubTab, setHubTab] = useState<'TOURNAMENTS' | 'AUDIO_VAR'>(initialTab);
  const [tournaments, setTournaments] = useState<TournamentItem[]>([]);
  const [liveMatches, setLiveMatches] = useState<LiveMatchItem[]>([]);
  const [recentMatches, setRecentMatches] = useState<LiveMatchItem[]>([]);
  const [leaderboard, setLeaderboard] = useState<any[]>([]);
  const [loading, setLoading] = useState<boolean>(true);

  const [instructorUser, setInstructorUser] = useState<{ email: string; name: string } | null>(null);
  const [authEmail, setAuthEmail] = useState<string>('icdalat@gmail.com');
  const [authPassword, setAuthPassword] = useState<string>('');
  const [authLoading, setAuthLoading] = useState<boolean>(false);
  const [authError, setAuthError] = useState<string>('');

  const [filterVenue, setFilterVenue] = useState<'ALL' | 'ONLINE' | 'OFFLINE'>('ALL');
  const [filterMode, setFilterMode] = useState<'ALL' | 'SOLO' | 'RELAY' | 'ROLEPLAY' | 'DEBATE'>('ALL');
  const [filterCefr, setFilterCefr] = useState<string>('ALL');

  const [selectedBillingTourney, setSelectedBillingTourney] = useState<TournamentItem | null>(null);
  const [billingStats, setBillingStats] = useState<{ count: number; gross: number; platformCut: number; net: number } | null>(null);

  const [showCreateModal, setShowCreateModal] = useState<boolean>(false);
  const [selectedPkgKey, setSelectedPkgKey] = useState<PricingPackage['key']>('CLUB');
  const [newTitleVi, setNewTitleVi] = useState<string>('');
  const [newOrganizer, setNewOrganizer] = useState<string>('');
  const [organizerPhone, setOrganizerPhone] = useState<string>('');
  const [entryFeeInput, setEntryFeeInput] = useState<string>('0');
  const [newMode, setNewMode] = useState<'SOLO' | 'RELAY' | 'ROLEPLAY' | 'DEBATE'>('SOLO');
  const [newCefr, setNewCefr] = useState<string>('B1');
  const [newVenue, setNewVenue] = useState<'ONLINE' | 'OFFLINE'>('ONLINE');
  const [newDeviceMode, setNewDeviceMode] = useState<'SINGLE_DEVICE' | 'TWO_DEVICES'>('SINGLE_DEVICE');
  const [isCreatingTourney, setIsCreatingTourney] = useState<boolean>(false);
  const [hubStatusMsg, setHubStatusMsg] = useState<string>('');

  const [createdInvoice, setCreatedInvoice] = useState<{
    partnerId: string;
    tourneyTitle: string;
    pkgName: string;
    amountVnd: number;
    transferNote: string;
    qrUrl: string;
    commissionPercent: number;
  } | null>(null);

  const [varScoreInputs, setVarScoreInputs] = useState<Record<string, { p1: string; p2: string }>>({});
  const [savingVarId, setSavingVarId] = useState<string | null>(null);
  const [varSearchQuery, setVarSearchQuery] = useState<string>('');

  useEffect(() => {
    setHubTab(initialTab);
  }, [initialTab]);

  useEffect(() => {
    checkExistingInstructorSession();
    loadArenaData();

    if (!supabase) return;
    const channel = supabase
      .channel('arena-live-updates')
      .on('postgres_changes', { event: '*', schema: 'public', table: 'matches' }, () => {
        fetchMatchesRealtime();
      })
      .subscribe();

    return () => {
      supabase.removeChannel(channel);
    };
  }, []);

  const checkExistingInstructorSession = async () => {
    if (!supabase) return;
    const { data } = await supabase.auth.getUser();
    const user = data?.user;
    if (!user) return;

    const { data: prof } = await supabase
      .from('profiles')
      .select('role, full_name')
      .eq('id', user.id)
      .maybeSingle();

    const metaRole = user.user_metadata?.role || user.app_metadata?.role;
    if (prof?.role === 'INSTRUCTOR' || metaRole === 'INSTRUCTOR') {
      setInstructorUser({
        email: user.email || 'icdalat@gmail.com',
        name: prof?.full_name || 'Instructor Admin',
      });
    }
  };

  const handleInstructorLogin = async () => {
    if (!supabase) return;
    const cleanEmail = authEmail.trim().toLowerCase();
    if (!cleanEmail || !authPassword) {
      setAuthError(
        isVi
          ? '⚠️ Vui lòng nhập đầy đủ Email Giảng viên và Mật khẩu.'
          : '⚠️ Please enter both Instructor Email and Password.'
      );
      return;
    }

    setAuthLoading(true);
    setAuthError('');
    try {
      const { data, error } = await supabase.auth.signInWithPassword({
        email: cleanEmail,
        password: authPassword,
      });
      if (error || !data.user) {
        throw new Error(error?.message || (isVi ? 'Sai email hoặc mật khẩu đăng nhập.' : 'Invalid email or password.'));
      }

      const { data: prof } = await supabase
        .from('profiles')
        .select('role, full_name')
        .eq('id', data.user.id)
        .maybeSingle();

      const metaRole = data.user.user_metadata?.role || data.user.app_metadata?.role;
      if (prof?.role !== 'INSTRUCTOR' && metaRole !== 'INSTRUCTOR') {
        await supabase.auth.signOut();
        throw new Error(
          isVi
            ? '⛔ Tài khoản này chưa được cấp quyền Giảng viên (INSTRUCTOR).'
            : '⛔ This account does not have INSTRUCTOR privileges.'
        );
      }

      setInstructorUser({
        email: data.user.email || cleanEmail,
        name: prof?.full_name || 'Instructor Admin',
      });
      setAuthPassword('');
      setHubStatusMsg(
        isVi
          ? `✅ Chào mừng Giảng viên ${prof?.full_name || cleanEmail} đã đăng nhập Cổng Quản Trị!`
          : `✅ Welcome ${prof?.full_name || cleanEmail} to the Instructor Portal!`
      );
    } catch (err: any) {
      setAuthError(err?.message || (isVi ? 'Lỗi xác thực giảng viên.' : 'Instructor authentication failed.'));
    } finally {
      setAuthLoading(false);
    }
  };

  const handleInstructorLogout = async () => {
    if (supabase) await supabase.auth.signOut();
    setInstructorUser(null);
    setShowCreateModal(false);
    setHubStatusMsg(
      isVi
        ? '🔒 Đã đăng xuất khỏi Cổng Quản Trị Giảng Viên.'
        : '🔒 Signed out of the Instructor Portal.'
    );
  };

  const fetchMatchesRealtime = async () => {
    if (!supabase) return;
    const [liveRes, recentRes] = await Promise.all([
      supabase
        .from('matches')
        .select('*')
        .eq('is_live', true)
        .neq('round_name', 'CLASS_LIVE_BROADCAST')
        .order('created_at', { ascending: false })
        .limit(12),
      supabase
        .from('matches')
        .select('*')
        .neq('round_name', 'CLASS_LIVE_BROADCAST')
        .order('created_at', { ascending: false })
        .limit(60),
    ]);
    if (liveRes.data) setLiveMatches(liveRes.data as LiveMatchItem[]);
    if (recentRes.data) setRecentMatches(recentRes.data as LiveMatchItem[]);
  };

  const loadArenaData = async () => {
    setLoading(true);
    try {
      if (!supabase) return;

      const [tourneyRes, liveRes, recentRes, rankRes] = await Promise.all([
        supabase.from('tournaments').select('*').order('created_at', { ascending: false }),
        supabase
          .from('matches')
          .select('*')
          .eq('is_live', true)
          .neq('round_name', 'CLASS_LIVE_BROADCAST')
          .order('created_at', { ascending: false })
          .limit(12),
        supabase
          .from('matches')
          .select('*')
          .neq('round_name', 'CLASS_LIVE_BROADCAST')
          .order('created_at', { ascending: false })
          .limit(60),
        supabase
          .from('profiles')
          .select('id, full_name, student_id, elo_rating, current_cefr, wins, total_matches, avg_wpm')
          .neq('role', 'INSTRUCTOR')
          .order('elo_rating', { ascending: false })
          .limit(10),
      ]);

      if (tourneyRes.data) setTournaments(tourneyRes.data as TournamentItem[]);
      if (liveRes.data) setLiveMatches(liveRes.data as LiveMatchItem[]);
      if (recentRes.data) setRecentMatches(recentRes.data as LiveMatchItem[]);
      if (rankRes.data) setLeaderboard(rankRes.data);
    } finally {
      setLoading(false);
    }
  };

  const selectedPackage = ARENA_PACKAGES.find((p) => p.key === selectedPkgKey) || ARENA_PACKAGES[1];

  const handleCreateTournamentWithVietQR = async () => {
    if (!instructorUser) {
      setHubTab('AUDIO_VAR');
      setHubStatusMsg(
        isVi
          ? '🔒 Vui lòng đăng nhập tài khoản Giảng viên (INSTRUCTOR) để mở giải đấu.'
          : '🔒 Please sign in as an INSTRUCTOR to launch a tournament.'
      );
      return;
    }
    if (!newTitleVi.trim() || !newOrganizer.trim()) {
      setHubStatusMsg(
        isVi
          ? '⚠️ Vui lòng nhập Tên giải đấu và Tên Đơn vị tổ chức / CLB!'
          : '⚠️ Please enter Tournament Title and Organizer Name!'
      );
      return;
    }
    if (!supabase) return;

    setIsCreatingTourney(true);
    setHubStatusMsg('');
    try {
      const cleanTitle = newTitleVi.trim();
      const partnerCode = `VS-${Math.floor(100000 + Math.random() * 900000)}`;
      const studentEntryFee = Math.max(0, Math.round(Number(entryFeeInput || 0)));
      const organizerLabel = organizerPhone.trim()
        ? `${newOrganizer.trim()} (${organizerPhone.trim()})`
        : newOrganizer.trim();

      const { data: created, error } = await supabase
        .from('tournaments')
        .insert([
          {
            title: { vi: cleanTitle, en: `${cleanTitle} (${newMode} • ${newCefr})` },
            description: {
              vi: `Giải đấu & Khảo thí nói chuẩn CEFR ${newCefr} (${newMode}) • Gói ${selectedPackage.nameVi} • Mã BTC: ${partnerCode}`,
              en: `CEFR ${newCefr} ${newMode} speaking arena • ${selectedPackage.nameEn} • Partner ID: ${partnerCode}`,
            },
            mode: newMode,
            cefr_level: newCefr,
            venue_type: newVenue,
            device_mode: newDeviceMode,
            status: selectedPackage.baseFeeVnd === 0 ? 'LIVE' : 'UPCOMING',
            organizer_name: organizerLabel,
            currency: 'VND',
            platform_fee: selectedPackage.baseFeeVnd,
            entry_fee_per_student: studentEntryFee,
            platform_commission_percent: selectedPackage.commissionPercent,
            start_at: new Date().toISOString(),
          },
        ])
        .select()
        .single();

      if (error) throw error;

      if (created) {
        setTournaments((prev) => [created as TournamentItem, ...prev]);
        setShowCreateModal(false);

        if (selectedPackage.baseFeeVnd > 0) {
          const transferNote = `VS ${selectedPackage.key} ${partnerCode.replace('VS-', '')}`;
          const vietQrImg = `https://img.vietqr.io/image/${MERCHANT_BANK_CONFIG.bankId}-${MERCHANT_BANK_CONFIG.accountNo}-compact2.png?amount=${selectedPackage.baseFeeVnd}&addInfo=${encodeURIComponent(
            transferNote
          )}&accountName=${encodeURIComponent(MERCHANT_BANK_CONFIG.accountName)}`;

          setCreatedInvoice({
            partnerId: partnerCode,
            tourneyTitle: cleanTitle,
            pkgName: isVi ? selectedPackage.nameVi : selectedPackage.nameEn,
            amountVnd: selectedPackage.baseFeeVnd,
            transferNote,
            qrUrl: vietQrImg,
            commissionPercent: selectedPackage.commissionPercent,
          });
        } else {
          setHubStatusMsg(
            isVi
              ? `✅ Đã kích hoạt miễn phí "${cleanTitle}" (Mã BTC: ${partnerCode})!`
              : `✅ Activated trial arena "${cleanTitle}" (${partnerCode})!`
          );
        }

        setNewTitleVi('');
      }
    } catch (err: any) {
      setHubStatusMsg(`❌ ${err?.message || (isVi ? 'Lỗi tạo giải đấu' : 'Failed to create tournament')}`);
    } finally {
      setIsCreatingTourney(false);
    }
  };

  const syncVarVerifiedProfile = async (studentCode: string | undefined, verifiedScore: number) => {
    if (!supabase || !studentCode) return;
    const cleanCode = String(studentCode).trim().toUpperCase().replace(/^SPEAK-/, '');
    if (!cleanCode || cleanCode === 'PARTNER_B' || cleanCode === 'INSTRUCTOR') return;

    const { data: prof } = await supabase
      .from('profiles')
      .select('id, peak_score')
      .or(`student_code.eq.${cleanCode},student_id.eq.${cleanCode}`)
      .maybeSingle();

    if (prof?.id) {
      const nextPeak = Math.max(Number(prof.peak_score || 0), verifiedScore);
      const nextCefr = mapScoreToCefrTier(nextPeak);
      await supabase
        .from('profiles')
        .update({
          peak_score: nextPeak,
          cefr_level: nextCefr,
          current_cefr: nextCefr,
          badge_title: `${nextCefr} VAR Verified Speaker`,
        })
        .eq('id', prof.id);
    }
  };

  const handleConfirmVarScore = async (match: LiveMatchItem) => {
    if (!supabase || !instructorUser) return;
    const draft = varScoreInputs[match.id];
    const p1Score = draft?.p1 !== undefined && draft.p1 !== '' ? Number(draft.p1) : Number(match.player1_score || 0);
    const p2Score = draft?.p2 !== undefined && draft.p2 !== '' ? Number(draft.p2) : Number(match.player2_score || 0);

    if (Number.isNaN(p1Score) || p1Score < 0 || p1Score > 100 || Number.isNaN(p2Score) || p2Score < 0 || p2Score > 100) {
      setHubStatusMsg(
        isVi
          ? '⚠️ Điểm thẩm định VAR phải nằm trong khoảng 0 – 100.'
          : '⚠️ VAR score must be between 0 and 100.'
      );
      return;
    }

    setSavingVarId(match.id);
    setHubStatusMsg('');
    try {
      const isPair = match.mode === 'RELAY' || match.mode === 'ROLEPLAY';
      const newFinal = isPair
        ? p2Score > 0
          ? Math.min(100, Math.round((p1Score + p2Score) / 2 + 5))
          : p1Score
        : match.player2_name
        ? Math.max(p1Score, p2Score)
        : p1Score;

      const newWinner =
        match.player2_code && p2Score > p1Score ? match.player2_code : match.player1_code || null;

      const { error } = await supabase
        .from('matches')
        .update({
          player1_score: Math.round(p1Score),
          player2_score: Math.round(p2Score),
          final_score: Math.round(newFinal),
          winner_code: newWinner,
          live_status: 'VAR_VERIFIED',
        })
        .eq('id', match.id);

      if (error) throw error;

      await Promise.all([
        syncVarVerifiedProfile(match.player1_code, Math.round(p1Score)),
        p2Score > 0 ? syncVarVerifiedProfile(match.player2_code, Math.round(p2Score)) : Promise.resolve(),
      ]);

      setRecentMatches((prev) =>
        prev.map((item) =>
          item.id === match.id
            ? {
                ...item,
                player1_score: Math.round(p1Score),
                player2_score: Math.round(p2Score),
                final_score: Math.round(newFinal),
                live_status: 'VAR_VERIFIED',
              }
            : item
        )
      );
      setHubStatusMsg(
        isVi
          ? `✅ Đã chốt phán quyết Audio VAR cho trận của ${match.player1_name} (${Math.round(newFinal)}đ)!`
          : `✅ Audio VAR verdict locked for ${match.player1_name} (${Math.round(newFinal)} pts)!`
      );
    } catch (err: any) {
      setHubStatusMsg(`❌ ${err?.message || (isVi ? 'Lỗi lưu điểm VAR' : 'Error saving VAR score')}`);
    } finally {
      setSavingVarId(null);
    }
  };

  const handleExportMatchesCsv = () => {
    if (filteredVarMatches.length === 0) {
      setHubStatusMsg(isVi ? '⚠️ Chưa có dữ liệu trận đấu để xuất file.' : '⚠️ No match data to export.');
      return;
    }

    const headers = isVi
      ? [
          'STT',
          'Ma_Phong',
          'The_Thuc',
          'Cap_Do_CEFR',
          'Thi_Sinh_1',
          'MSSV_1',
          'Diem_P1',
          'Thi_Sinh_2',
          'MSSV_2',
          'Diem_P2',
          'Diem_Tong_Ket',
          'Trang_Thai_VAR',
          'Ngay_Thi',
        ]
      : [
          'No',
          'Room_Code',
          'Mode',
          'CEFR_Level',
          'Player_1',
          'Student_ID_1',
          'P1_Score',
          'Player_2',
          'Student_ID_2',
          'P2_Score',
          'Final_Score',
          'VAR_Status',
          'Timestamp',
        ];

    const escapeCsv = (val: any) => `"${String(val ?? '').replace(/"/g, '""')}"`;

    const rows = filteredVarMatches.map((m, idx) => [
      idx + 1,
      m.room_code || m.id.slice(0, 6).toUpperCase(),
      m.mode,
      m.cefr_level,
      m.player1_name,
      m.player1_code || '',
      m.player1_score ?? 0,
      m.player2_name || '',
      m.player2_code || '',
      m.player2_score ?? '',
      m.final_score ?? m.player1_score ?? 0,
      m.live_status === 'VAR_VERIFIED' ? (isVi ? 'DA_CHOT_VAR' : 'VAR_VERIFIED') : (isVi ? 'AI_CHAM_TU_DONG' : 'AI_GRADED'),
      m.created_at ? new Date(m.created_at).toLocaleString(isVi ? 'vi-VN' : 'en-US') : '',
    ]);

    const csvContent =
      '\uFEFF' + [headers.map(escapeCsv).join(','), ...rows.map((r) => r.map(escapeCsv).join(','))].join('\n');

    if (Platform.OS === 'web') {
      const blob = new Blob([csvContent], { type: 'text/csv;charset=utf-8;' });
      const url = URL.createObjectURL(blob);
      const link = document.createElement('a');
      link.href = url;
      link.setAttribute('download', `VipeSpeak_Arena_Gradebook_${new Date().toISOString().slice(0, 10)}.csv`);
      document.body.appendChild(link);
      link.click();
      document.body.removeChild(link);
      URL.revokeObjectURL(url);
      setHubStatusMsg(isVi ? '✅ Đã xuất file Bảng Điểm Excel/CSV thành công!' : '✅ Exported gradebook CSV!');
    }
  };

  const handleInspectBilling = async (tourney: TournamentItem) => {
    setSelectedBillingTourney(tourney);
    if (!supabase) return;

    const { data } = await supabase
      .from('tournament_participants')
      .select('fee_paid, platform_cut_amount')
      .eq('tournament_id', tourney.id);

    const rows = data || [];
    const count = rows.length;
    const gross = rows.reduce((sum: number, r: any) => sum + Number(r.fee_paid || 0), 0);
    const commissionSum = rows.reduce((sum: number, r: any) => sum + Number(r.platform_cut_amount || 0), 0);
    const totalPlatformCut = Number(tourney.platform_fee || 0) + commissionSum;
    const net = Math.max(0, gross - totalPlatformCut);

    setBillingStats({ count, gross, platformCut: totalPlatformCut, net });
  };

  const filteredTournaments = useMemo(() => {
    return tournaments.filter((item) => {
      if (filterVenue !== 'ALL' && item.venue_type !== filterVenue) return false;
      if (filterMode !== 'ALL' && item.mode !== filterMode) return false;
      if (filterCefr !== 'ALL' && item.cefr_level !== filterCefr && item.cefr_level !== 'OPEN') return false;
      return true;
    });
  }, [tournaments, filterVenue, filterMode, filterCefr]);

  const filteredVarMatches = useMemo(() => {
    const q = varSearchQuery.trim().toLowerCase();
    if (!q) return recentMatches;
    return recentMatches.filter(
      (m) =>
        String(m.player1_name || '').toLowerCase().includes(q) ||
        String(m.player1_code || '').toLowerCase().includes(q) ||
        String(m.player2_name || '').toLowerCase().includes(q) ||
        String(m.player2_code || '').toLowerCase().includes(q) ||
        String(m.room_code || '').toLowerCase().includes(q) ||
        String(m.mode || '').toLowerCase().includes(q)
    );
  }, [recentMatches, varSearchQuery]);

  return (
    <View style={styles.container}>
      <View style={styles.innerMax}>
        <View style={styles.navbar}>
          <Text style={styles.brandTitle}>🏟️ {t.brand_title}</Text>
          <View style={styles.navActions}>
            {instructorUser ? (
              <TouchableOpacity style={styles.instructorBadgeBtn} onPress={handleInstructorLogout}>
                <Text style={styles.instructorBadgeText}>
                  🏫 {instructorUser.email} • {isVi ? 'Đăng xuất' : 'Sign Out'}
                </Text>
              </TouchableOpacity>
            ) : (
              <TouchableOpacity
                style={styles.instructorBadgeBtn}
                onPress={() => setHubTab('AUDIO_VAR')}
              >
                <Text style={styles.instructorBadgeText}>
                  {isVi ? '🏫 Đăng nhập Giảng viên' : '🏫 Instructor Sign In'}
                </Text>
              </TouchableOpacity>
            )}
            <TouchableOpacity style={styles.navBtn} onPress={onNavigateCefrTest}>
              <Text style={styles.navBtnText}>{t.nav_cefr_test}</Text>
            </TouchableOpacity>
            <TouchableOpacity style={styles.navBtn} onPress={onNavigateProfile}>
              <Text style={styles.navBtnText}>{t.nav_profile}</Text>
            </TouchableOpacity>
            <TouchableOpacity style={styles.langToggleBtn} onPress={handleToggleLanguage}>
              <Text style={styles.langToggleText}>🌐 {lang.toUpperCase()}</Text>
            </TouchableOpacity>
          </View>
        </View>

        {hubStatusMsg ? (
          <View style={styles.statusToast}>
            <Text style={styles.statusToastText}>{hubStatusMsg}</Text>
          </View>
        ) : null}

        <ScrollView contentContainerStyle={{ paddingBottom: 50 }}>
          <View style={styles.heroCard}>
            <Text style={styles.heroBadge}>✨ {t.hero_badge}</Text>
            <Text style={styles.heroTitle}>{t.hero_title}</Text>
            <Text style={styles.heroSubtitle}>{t.hero_subtitle}</Text>

            <View style={styles.heroBtnRow}>
              <TouchableOpacity
                style={styles.primaryCtaBtn}
                onPress={() => {
                  if (!instructorUser) {
                    setHubTab('AUDIO_VAR');
                    setHubStatusMsg(
                      isVi
                        ? '🔒 Vui lòng đăng nhập Cổng Quản Trị Giảng Viên (INSTRUCTOR) để mở giải đấu.'
                        : '🔒 Please sign in to the Instructor Portal to create a tournament.'
                    );
                    return;
                  }
                  setCreatedInvoice(null);
                  setShowCreateModal((v) => !v);
                }}
              >
                <Text style={styles.primaryCtaText}>
                  {showCreateModal
                    ? isVi
                      ? '✕ ĐÓNG CỔNG MỞ GIẢI'
                      : '✕ CLOSE BUILDER'
                    : isVi
                    ? '➕ MỞ GIẢI ĐẤU / PHÒNG THI (3 PHÚT)'
                    : '➕ CREATE ARENA ROOM (3 MIN)'}
                </Text>
              </TouchableOpacity>

              <TouchableOpacity style={styles.secondaryCtaBtn} onPress={onNavigateCefrTest}>
                <Text style={styles.secondaryCtaText}>{t.btn_cefr_placement}</Text>
              </TouchableOpacity>
            </View>
          </View>

          {createdInvoice && (
            <View style={styles.invoiceCard}>
              <View style={styles.invoiceHeader}>
                <View>
                  <Text style={styles.invoiceEyebrow}>
                    {isVi
                      ? '✅ VIETQR AUTO-SYNC • KÍCH HOẠT GIẢI ĐẤU'
                      : '✅ VIETQR AUTO-SYNC • TOURNAMENT ACTIVATION'}
                  </Text>
                  <Text style={styles.invoiceTitle}>{createdInvoice.tourneyTitle}</Text>
                </View>
                <TouchableOpacity onPress={() => setCreatedInvoice(null)}>
                  <Text style={styles.closeX}>✕</Text>
                </TouchableOpacity>
              </View>

              <View style={styles.invoiceBody}>
                {Platform.OS === 'web' && (
                  // @ts-ignore
                  <img
                    src={createdInvoice.qrUrl}
                    alt="VietQR Payment"
                    style={{
                      width: 175,
                      height: 175,
                      borderRadius: 12,
                      backgroundColor: '#FFFFFF',
                      padding: 6,
                    }}
                  />
                )}

                <View style={{ flex: 1, minWidth: 240, gap: 6 }}>
                  <Text style={styles.invoiceLine}>
                    🔑 <Text style={styles.boldWhite}>{isVi ? 'Mã Đơn Vị (Partner ID):' : 'Partner ID:'}</Text>{' '}
                    {createdInvoice.partnerId}
                  </Text>
                  <Text style={styles.invoiceLine}>
                    💎 <Text style={styles.boldWhite}>{isVi ? 'Gói dịch vụ:' : 'Selected Plan:'}</Text>{' '}
                    {createdInvoice.pkgName} (+{createdInvoice.commissionPercent}% {isVi ? 'phí vé' : 'ticket fee'})
                  </Text>
                  <Text style={styles.invoiceLine}>
                    💰 <Text style={styles.boldWhite}>{isVi ? 'Số tiền thanh toán:' : 'Amount Due:'}</Text>{' '}
                    <Text style={{ color: '#10B981', fontWeight: '900', fontSize: 15 }}>
                      {createdInvoice.amountVnd.toLocaleString()}đ
                    </Text>
                  </Text>
                  <Text style={styles.invoiceLine}>
                    🏢 <Text style={styles.boldWhite}>{isVi ? 'Đơn vị thụ hưởng:' : 'Beneficiary:'}</Text>{' '}
                    {MERCHANT_BANK_CONFIG.accountName}
                  </Text>
                  <Text style={styles.invoiceLine}>
                    🏦 <Text style={styles.boldWhite}>{isVi ? 'Ngân hàng:' : 'Bank:'}</Text>{' '}
                    {MERCHANT_BANK_CONFIG.bankDisplayName} • {isVi ? 'STK:' : 'Acct:'}{' '}
                    <Text style={{ color: '#7DD3FC', fontWeight: '900' }}>{MERCHANT_BANK_CONFIG.accountNo}</Text>
                  </Text>
                  <Text style={styles.invoiceLine}>
                    📝 <Text style={styles.boldWhite}>{isVi ? 'Nội dung CK:' : 'Transfer Memo:'}</Text>{' '}
                    <Text style={{ color: '#FCD34D', fontWeight: '900' }}>{createdInvoice.transferNote}</Text>
                  </Text>
                  <Text style={styles.invoiceHint}>
                    {isVi
                      ? 'Quét mã VietQR bằng App Ngân hàng bất kỳ. Hệ thống tự động đối soát và mở trạng thái LIVE ngay sau khi nhận thanh toán.'
                      : 'Scan VietQR with any banking app. The system automatically verifies payment and switches the tournament to LIVE.'}
                  </Text>
                </View>
              </View>
            </View>
          )}

          {showCreateModal && instructorUser && (
            <View style={styles.builderCard}>
              <Text style={styles.builderTitle}>
                💎 {isVi ? 'CHỌN GÓI VẬN HÀNH & KHỞI TẠO GIẢI ĐẤU' : 'SELECT PACKAGE & LAUNCH ARENA'}
              </Text>
              <Text style={styles.builderSub}>
                {isVi
                  ? 'Tích hợp trọn bộ AI Kiểm định IPA + Phòng Audio VAR Giảng Viên + Đối soát VietQR tự động'
                  : 'Includes Gemini IPA Audit + Teacher Audio VAR + Automated VietQR Billing'}
              </Text>

              <View style={styles.pkgGrid}>
                {ARENA_PACKAGES.map((pkg) => {
                  const isSelected = pkg.key === selectedPkgKey;
                  const feats = isVi ? pkg.featuresVi : pkg.featuresEn;
                  return (
                    <TouchableOpacity
                      key={pkg.key}
                      style={[
                        styles.pkgCard,
                        { borderColor: isSelected ? pkg.accentColor : 'rgba(255,255,255,0.1)' },
                        isSelected && { backgroundColor: 'rgba(16,185,129,0.08)' },
                      ]}
                      onPress={() => setSelectedPkgKey(pkg.key)}
                    >
                      <Text style={[styles.pkgBadge, { color: pkg.accentColor }]}>
                        {isVi ? pkg.badgeVi : pkg.badgeEn}
                      </Text>
                      <Text style={styles.pkgPrice}>
                        {pkg.baseFeeVnd === 0
                          ? isVi
                            ? '0đ (Miễn phí)'
                            : '0 VND (Free)'
                          : pkg.key === 'CENTER'
                          ? `${pkg.baseFeeVnd.toLocaleString()}đ/${isVi ? 'tháng' : 'mo'}`
                          : `${pkg.baseFeeVnd.toLocaleString()}đ/${isVi ? 'giải' : 'event'}`}
                      </Text>
                      <Text style={styles.pkgComm}>
                        {pkg.commissionPercent > 0
                          ? isVi
                            ? `+ ${pkg.commissionPercent}% phí lệ phí vé`
                            : `+ ${pkg.commissionPercent}% ticket fee`
                          : isVi
                          ? 'Không thu phí giao dịch'
                          : 'Zero transaction fee'}
                      </Text>
                      <Text style={styles.pkgQuota}>
                        ⚡ {isVi ? pkg.ipaQuotaLabelVi : pkg.ipaQuotaLabelEn}
                      </Text>
                      {feats.map((f, i) => (
                        <Text key={i} style={styles.pkgFeat}>
                          • {f}
                        </Text>
                      ))}
                    </TouchableOpacity>
                  );
                })}
              </View>

              <TextInput
                style={styles.input}
                placeholder={
                  isVi
                    ? 'Tên giải đấu / Kỳ thi (VD: VipeSpeak Open Championship 2026) (*)'
                    : 'Tournament or Exam Title (e.g., VipeSpeak Open Championship 2026) (*)'
                }
                placeholderTextColor="#64748B"
                value={newTitleVi}
                onChangeText={setNewTitleVi}
              />

              <View style={styles.twoColRow}>
                <TextInput
                  style={[styles.input, { flex: 1, minWidth: 220 }]}
                  placeholder={isVi ? 'Tên CLB / Trung tâm / Khoa tổ chức (*)' : 'Organizer / Center / Dept Name (*)'}
                  placeholderTextColor="#64748B"
                  value={newOrganizer}
                  onChangeText={setNewOrganizer}
                />
                <TextInput
                  style={[styles.input, { flex: 1, minWidth: 200 }]}
                  placeholder={isVi ? 'Số điện thoại / Zalo nhận mã BTC' : 'Organizer Phone / Zalo'}
                  placeholderTextColor="#64748B"
                  value={organizerPhone}
                  onChangeText={setOrganizerPhone}
                />
              </View>

              <View style={styles.twoColRow}>
                <View style={{ flex: 1, minWidth: 220 }}>
                  <Text style={styles.fieldLabel}>
                    {isVi ? 'Lệ phí thu mỗi thí sinh (VNĐ - nhập 0 nếu miễn phí):' : 'Entry Fee per Student (VND - 0 if free):'}
                  </Text>
                  <TextInput
                    style={styles.input}
                    keyboardType="numeric"
                    placeholder="0"
                    placeholderTextColor="#64748B"
                    value={entryFeeInput}
                    onChangeText={setEntryFeeInput}
                  />
                </View>

                <View style={{ flex: 1, minWidth: 220 }}>
                  <Text style={styles.fieldLabel}>{isVi ? 'Thể thức thi đấu:' : 'Arena Mode:'}</Text>
                  <View style={styles.filterRow}>
                    {(['SOLO', 'RELAY', 'ROLEPLAY', 'DEBATE'] as const).map((m) => (
                      <TouchableOpacity
                        key={m}
                        style={[styles.chip, newMode === m && styles.chipActive]}
                        onPress={() => setNewMode(m)}
                      >
                        <Text style={[styles.chipText, newMode === m && styles.chipTextActive]}>{m}</Text>
                      </TouchableOpacity>
                    ))}
                  </View>
                </View>
              </View>

              <View style={styles.twoColRow}>
                <View style={{ flex: 1, minWidth: 220 }}>
                  <Text style={styles.fieldLabel}>{isVi ? 'Cấp độ CEFR:' : 'Target CEFR:'}</Text>
                  <View style={styles.filterRow}>
                    {['A1', 'A2', 'B1', 'B2', 'C1', 'C2'].map((lvl) => (
                      <TouchableOpacity
                        key={lvl}
                        style={[styles.chipSmall, newCefr === lvl && styles.chipActive]}
                        onPress={() => setNewCefr(lvl)}
                      >
                        <Text style={[styles.chipText, newCefr === lvl && styles.chipTextActive]}>{lvl}</Text>
                      </TouchableOpacity>
                    ))}
                  </View>
                </View>

                <View style={{ flex: 1, minWidth: 220 }}>
                  <Text style={styles.fieldLabel}>{isVi ? 'Hình thức & Thiết bị:' : 'Venue & Devices:'}</Text>
                  <View style={styles.filterRow}>
                    {(['ONLINE', 'OFFLINE'] as const).map((v) => (
                      <TouchableOpacity
                        key={v}
                        style={[styles.chip, newVenue === v && styles.chipActiveSky]}
                        onPress={() => setNewVenue(v)}
                      >
                        <Text style={[styles.chipText, newVenue === v && styles.chipTextActive]}>
                          {v === 'ONLINE' ? '🌐 ONLINE' : '🏟️ OFFLINE'}
                        </Text>
                      </TouchableOpacity>
                    ))}
                    {(['SINGLE_DEVICE', 'TWO_DEVICES'] as const).map((d) => (
                      <TouchableOpacity
                        key={d}
                        style={[styles.chip, newDeviceMode === d && styles.chipActiveSky]}
                        onPress={() => setNewDeviceMode(d)}
                      >
                        <Text style={[styles.chipText, newDeviceMode === d && styles.chipTextActive]}>
                          {d === 'SINGLE_DEVICE'
                            ? isVi
                              ? '📱 1 máy'
                              : '📱 1 Device'
                            : isVi
                            ? '💻 2 máy'
                            : '💻 2 Devices'}
                        </Text>
                      </TouchableOpacity>
                    ))}
                  </View>
                </View>
              </View>

              <TouchableOpacity
                style={styles.primaryCtaBtn}
                disabled={isCreatingTourney}
                onPress={handleCreateTournamentWithVietQR}
              >
                {isCreatingTourney ? (
                  <ActivityIndicator color="#020617" />
                ) : (
                  <Text style={styles.primaryCtaText}>
                    {selectedPackage.baseFeeVnd > 0
                      ? isVi
                        ? `💳 TẠO GIẢI & LẤY MÃ VIETQR (${selectedPackage.baseFeeVnd.toLocaleString()}đ)`
                        : `💳 CREATE & GENERATE VIETQR (${selectedPackage.baseFeeVnd.toLocaleString()} VND)`
                      : isVi
                      ? '✅ KÍCH HOẠT PHÒNG THI MIỄN PHÍ NGAY'
                      : '✅ ACTIVATE FREE ARENA ROOM NOW'}
                  </Text>
                )}
              </TouchableOpacity>
            </View>
          )}

          <View style={styles.hubTabsRow}>
            <TouchableOpacity
              style={[styles.hubTabBtn, hubTab === 'TOURNAMENTS' && styles.hubTabBtnActive]}
              onPress={() => setHubTab('TOURNAMENTS')}
            >
              <Text style={[styles.hubTabText, hubTab === 'TOURNAMENTS' && styles.hubTabTextActive]}>
                ⚔️ {isVi ? `Sảnh Giải Đấu & BXH (${filteredTournaments.length})` : `Tournaments & ELO (${filteredTournaments.length})`}
              </Text>
            </TouchableOpacity>

            <TouchableOpacity
              style={[styles.hubTabBtn, hubTab === 'AUDIO_VAR' && styles.hubTabBtnVarActive]}
              onPress={() => setHubTab('AUDIO_VAR')}
            >
              <Text style={[styles.hubTabText, hubTab === 'AUDIO_VAR' && styles.hubTabTextVarActive]}>
                🏫 {isVi ? `Cổng Giảng Viên & Audio VAR (${recentMatches.length})` : `Instructor & Audio VAR (${recentMatches.length})`}
              </Text>
            </TouchableOpacity>
          </View>

          {hubTab === 'TOURNAMENTS' && (
            <>
              {liveMatches.length > 0 && (
                <View style={styles.liveSection}>
                  <Text style={styles.sectionTitle}>🔴 {t.live_badge} ({liveMatches.length})</Text>
                  <ScrollView horizontal showsHorizontalScrollIndicator={false}>
                    {liveMatches.map((m) => (
                      <View key={m.id} style={styles.liveCard}>
                        <View style={styles.liveHeaderRow}>
                          <Text style={styles.livePill}>🔴 LIVE • {m.mode}</Text>
                          <Text style={styles.cefrPill}>{m.cefr_level}</Text>
                        </View>
                        <Text style={styles.livePlayersText}>
                          {m.player1_name} {m.player2_name ? `🆚 ${m.player2_name}` : ''}
                        </Text>
                        <Text style={styles.liveScoreRow}>
                          {isVi
                            ? `Điểm AI: ${m.player1_score}đ ${m.player2_name ? `— ${m.player2_score}đ` : ''}`
                            : `AI Score: ${m.player1_score} ${m.player2_name ? `— ${m.player2_score}` : ''}`}{' '}
                          | 👏 {(m.audience_votes_p1 || 0) + (m.audience_votes_p2 || 0)}
                        </Text>
                        <TouchableOpacity style={styles.watchLiveBtn} onPress={() => onWatchLivestream(m)}>
                          <Text style={styles.watchLiveBtnText}>{t.btn_watch_live}</Text>
                        </TouchableOpacity>
                      </View>
                    ))}
                  </ScrollView>
                </View>
              )}

              <View style={styles.filterBox}>
                <View style={styles.filterRow}>
                  {(['ALL', 'ONLINE', 'OFFLINE'] as const).map((v) => (
                    <TouchableOpacity
                      key={v}
                      style={[styles.chip, filterVenue === v && styles.chipActive]}
                      onPress={() => setFilterVenue(v)}
                    >
                      <Text style={[styles.chipText, filterVenue === v && styles.chipTextActive]}>
                        {v === 'ALL' ? t.filter_all : v === 'ONLINE' ? t.filter_online : t.filter_offline}
                      </Text>
                    </TouchableOpacity>
                  ))}
                </View>

                <View style={styles.filterRow}>
                  {(['ALL', 'SOLO', 'RELAY', 'ROLEPLAY', 'DEBATE'] as const).map((m) => (
                    <TouchableOpacity
                      key={m}
                      style={[styles.chip, filterMode === m && styles.chipActiveSky]}
                      onPress={() => setFilterMode(m)}
                    >
                      <Text style={[styles.chipText, filterMode === m && styles.chipTextActive]}>
                        {m === 'ALL'
                          ? t.filter_all
                          : m === 'SOLO'
                          ? t.mode_solo
                          : m === 'RELAY'
                          ? t.mode_relay
                          : m === 'ROLEPLAY'
                          ? t.mode_roleplay
                          : t.mode_debate}
                      </Text>
                    </TouchableOpacity>
                  ))}
                </View>

                <View style={styles.filterRow}>
                  {['ALL', 'A1', 'A2', 'B1', 'B2', 'C1', 'C2'].map((lvl) => (
                    <TouchableOpacity
                      key={lvl}
                      style={[styles.chipSmall, filterCefr === lvl && styles.chipActive]}
                      onPress={() => setFilterCefr(lvl)}
                    >
                      <Text style={[styles.chipText, filterCefr === lvl && styles.chipTextActive]}>{lvl}</Text>
                    </TouchableOpacity>
                  ))}
                </View>
              </View>

              {loading ? (
                <ActivityIndicator size="large" color="#10B981" style={{ marginVertical: 24 }} />
              ) : (
                filteredTournaments.map((tourney) => (
                  <View key={tourney.id} style={styles.tourneyCard}>
                    <View style={styles.tourneyHeader}>
                      <View style={{ flexDirection: 'row', gap: 6, flexWrap: 'wrap' }}>
                        <Text style={styles.venueBadge}>
                          {tourney.venue_type === 'ONLINE' ? '🌐 ONLINE' : '🏟️ OFFLINE'}
                        </Text>
                        <Text style={styles.modeBadge}>{tourney.mode}</Text>
                        <Text style={styles.cefrPill}>CEFR {tourney.cefr_level}</Text>
                      </View>
                      <Text style={styles.feeBadge}>
                        {tourney.entry_fee_per_student > 0
                          ? `${isVi ? 'Vé:' : 'Fee:'} ${tourney.entry_fee_per_student.toLocaleString()} ${tourney.currency}`
                          : 'FREE ENTRY'}
                      </Text>
                    </View>

                    <Text style={styles.tourneyTitle}>{getBilingualText(tourney.title, lang)}</Text>
                    <Text style={styles.tourneyDesc}>{getBilingualText(tourney.description, lang)}</Text>
                    <Text style={styles.organizerMeta}>
                      🏛️ {tourney.organizer_name} •{' '}
                      {tourney.device_mode === 'SINGLE_DEVICE'
                        ? isVi
                          ? '📱 Chung 1 máy (Sân khấu)'
                          : '📱 Single Device (Stage)'
                        : isVi
                        ? '💻 2 thiết bị từ xa'
                        : '💻 Two Remote Devices'}
                    </Text>

                    <View style={styles.tourneyActions}>
                      <TouchableOpacity
                        style={styles.enterArenaBtn}
                        onPress={() => onEnterMatchStage(tourney)}
                      >
                        <Text style={styles.enterArenaBtnText}>⚔️ {t.btn_enter_arena}</Text>
                      </TouchableOpacity>

                      <TouchableOpacity
                        style={styles.billingBtn}
                        onPress={() => handleInspectBilling(tourney)}
                      >
                        <Text style={styles.billingBtnText}>
                          {isVi
                            ? `💰 ĐỐI SOÁT PHÍ (${tourney.platform_commission_percent || 0}%)`
                            : `💰 REVENUE AUDIT (${tourney.platform_commission_percent || 0}%)`}
                        </Text>
                      </TouchableOpacity>
                    </View>
                  </View>
                ))
              )}

              {selectedBillingTourney && billingStats && (
                <View style={styles.billingCard}>
                  <View style={{ flexDirection: 'row', justifyContent: 'space-between', marginBottom: 8 }}>
                    <Text style={styles.billingTitle}>{t.billing_title}</Text>
                    <TouchableOpacity onPress={() => setSelectedBillingTourney(null)}>
                      <Text style={{ color: '#F87171', fontWeight: 'bold', fontSize: 16 }}>✕</Text>
                    </TouchableOpacity>
                  </View>
                  <Text style={styles.billingSub}>
                    {getBilingualText(selectedBillingTourney.title, lang)} • {billingStats.count}{' '}
                    {isVi ? 'thí sinh đã check-in' : 'checked-in participants'}
                  </Text>
                  <View style={styles.billingGrid}>
                    <View style={styles.billingCell}>
                      <Text style={styles.billingLabel}>{t.billing_gross}</Text>
                      <Text style={styles.billingVal}>
                        {billingStats.gross.toLocaleString()} {selectedBillingTourney.currency}
                      </Text>
                    </View>
                    <View style={styles.billingCell}>
                      <Text style={styles.billingLabel}>
                        {t.billing_commission} ({selectedBillingTourney.platform_commission_percent || 0}% + Base)
                      </Text>
                      <Text style={[styles.billingVal, { color: '#F87171' }]}>
                        -{billingStats.platformCut.toLocaleString()} {selectedBillingTourney.currency}
                      </Text>
                    </View>
                    <View style={styles.billingCell}>
                      <Text style={styles.billingLabel}>{t.billing_net}</Text>
                      <Text style={[styles.billingVal, { color: '#10B981' }]}>
                        {billingStats.net.toLocaleString()} {selectedBillingTourney.currency}
                      </Text>
                    </View>
                  </View>
                </View>
              )}

              <View style={styles.leaderboardCard}>
                <Text style={styles.sectionTitle}>🏆 {t.leaderboard_title}</Text>
                {leaderboard.map((player, idx) => (
                  <View key={player.id || idx} style={styles.rankRow}>
                    <Text style={styles.rankIndex}>#{idx + 1}</Text>
                    <View style={{ flex: 1 }}>
                      <Text style={styles.rankName}>{player.full_name || 'Competitor'}</Text>
                      <Text style={styles.rankMeta}>
                        CEFR {player.current_cefr || 'B1'} • {player.wins || 0}W / {player.total_matches || 0}M •{' '}
                        {player.avg_wpm || 120} WPM
                      </Text>
                    </View>
                    <Text style={styles.rankElo}>{player.elo_rating || 1000} ELO</Text>
                  </View>
                ))}
              </View>
            </>
          )}

          {hubTab === 'AUDIO_VAR' && (
            !instructorUser ? (
              <View style={styles.authCard}>
                <Text style={styles.authIcon}>🏫</Text>
                <Text style={styles.authTitle}>
                  {isVi
                    ? 'CỔNG QUẢN TRỊ GIẢNG VIÊN & BAN TỔ CHỨC'
                    : 'INSTRUCTOR & ORGANIZER ADMIN PORTAL'}
                </Text>
                <Text style={styles.authSub}>
                  {isVi
                    ? 'Khu vực dành riêng cho Giảng viên (INSTRUCTOR) để mở giải đấu, thẩm định Audio VAR và xuất bảng điểm Excel.'
                    : 'Restricted area for verified INSTRUCTORS to create tournaments, audit Audio VAR recordings, and export gradebooks.'}
                </Text>

                {authError ? (
                  <View style={styles.authErrorBox}>
                    <Text style={styles.authErrorText}>{authError}</Text>
                  </View>
                ) : null}

                <Text style={styles.fieldLabel}>
                  {isVi ? 'Email Giảng viên (*):' : 'Instructor Email (*):'}
                </Text>
                <TextInput
                  style={styles.input}
                  placeholder="icdalat@gmail.com"
                  placeholderTextColor="#64748B"
                  autoCapitalize="none"
                  keyboardType="email-address"
                  value={authEmail}
                  onChangeText={setAuthEmail}
                />

                <Text style={styles.fieldLabel}>{isVi ? 'Mật khẩu (*):' : 'Password (*):'}</Text>
                <TextInput
                  style={styles.input}
                  placeholder="••••••••"
                  placeholderTextColor="#64748B"
                  secureTextEntry
                  value={authPassword}
                  onChangeText={setAuthPassword}
                  onSubmitEditing={handleInstructorLogin}
                />

                <TouchableOpacity
                  style={styles.primaryCtaBtn}
                  disabled={authLoading}
                  onPress={handleInstructorLogin}
                >
                  {authLoading ? (
                    <ActivityIndicator color="#020617" />
                  ) : (
                    <Text style={styles.primaryCtaText}>
                      {isVi ? '🔓 ĐĂNG NHẬP VÀO CỔNG QUẢN LÝ' : '🔓 SIGN IN TO ADMIN PORTAL'}
                    </Text>
                  )}
                </TouchableOpacity>
              </View>
            ) : (
              <View style={styles.varSection}>
                <View style={styles.varBanner}>
                  <View style={styles.varBannerTop}>
                    <View style={{ flex: 1 }}>
                      <Text style={styles.varBannerTitle}>
                        🛡️ {isVi ? 'PHÒNG THẨM ĐỊNH AUDIO VAR GIẢNG VIÊN' : 'INSTRUCTOR AUDIO VAR VERIFICATION LAB'}
                      </Text>
                      <Text style={styles.varBannerDesc}>
                        {isVi
                          ? 'Nghe lại bản ghi âm gốc từng lượt thi đấu (SOLO, RELAY, ROLEPLAY, DEBATE), kiểm tra nhận xét AI và bấm chốt điểm chính thức đồng bộ tức thì lên Hộ chiếu SPEAK-ID.'
                          : 'Replay original recordings across all arena matches, review AI audit notes, and lock verified scores directly onto SPEAK-ID.'}
                      </Text>
                    </View>

                    <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 8 }}>
                      <TouchableOpacity
                        style={styles.openBuilderMiniBtn}
                        onPress={() => {
                          setCreatedInvoice(null);
                          setShowCreateModal((v) => !v);
                        }}
                      >
                        <Text style={styles.openBuilderMiniText}>
                          {showCreateModal
                            ? isVi
                              ? '✕ Đóng form mở giải'
                              : '✕ Close Builder'
                            : isVi
                            ? '➕ Mở giải đấu mới'
                            : '➕ New Tournament'}
                        </Text>
                      </TouchableOpacity>

                      <TouchableOpacity style={styles.exportCsvBtn} onPress={handleExportMatchesCsv}>
                        <Text style={styles.exportCsvBtnText}>
                          📥 {isVi ? 'XUẤT BẢNG ĐIỂM EXCEL / CSV' : 'EXPORT EXCEL / CSV'}
                        </Text>
                      </TouchableOpacity>
                    </View>
                  </View>

                  <TextInput
                    style={[styles.input, { marginTop: 12 }]}
                    placeholder={
                      isVi
                        ? '🔍 Tìm nhanh theo Họ tên, MSSV, Mã phòng hoặc Thể thức (SOLO / RELAY / ROLEPLAY)...'
                        : '🔍 Filter by Student Name, ID, Room Code, or Mode...'
                    }
                    placeholderTextColor="#64748B"
                    value={varSearchQuery}
                    onChangeText={setVarSearchQuery}
                  />
                </View>

                {filteredVarMatches.length === 0 ? (
                  <Text style={styles.emptyVarText}>
                    {isVi ? 'Không tìm thấy trận đấu nào phù hợp.' : 'No matching recorded matches found.'}
                  </Text>
                ) : (
                  filteredVarMatches.map((m) => {
                    const draft = varScoreInputs[m.id] || {
                      p1: String(m.player1_score ?? 0),
                      p2: String(m.player2_score ?? 0),
                    };
                    const isVerified = m.live_status === 'VAR_VERIFIED';
                    const varFeedbackText = isVi
                      ? m.ai_feedback?.vi
                      : m.ai_feedback?.en || m.ai_feedback?.vi;

                    return (
                      <View key={m.id} style={styles.varCard}>
                        <View style={styles.varTopRow}>
                          <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 6, alignItems: 'center' }}>
                            <Text style={styles.modeBadge}>{m.mode}</Text>
                            <Text style={styles.cefrPill}>CEFR {m.cefr_level}</Text>
                            {m.room_code && <Text style={styles.roomChip}>🔑 {m.room_code}</Text>}
                            {typeof m.final_score === 'number' && (
                              <Text style={styles.finalPill}>
                                {isVi ? `Tổng: ${m.final_score}đ` : `Total: ${m.final_score}`}
                              </Text>
                            )}
                          </View>
                          <Text style={[styles.varStatusBadge, isVerified && styles.varStatusVerified]}>
                            {isVerified
                              ? isVi
                                ? '✅ ĐÃ CHỐT VAR'
                                : '✅ VAR VERIFIED'
                              : isVi
                              ? '🤖 AI CHẤM TỰ ĐỘNG'
                              : '🤖 AI GRADED'}
                          </Text>
                        </View>

                        <Text style={styles.varMatchTitle}>
                          {m.player1_name} ({m.player1_code || 'P1'})
                          {m.player2_name ? `  🆚  ${m.player2_name} (${m.player2_code || 'P2'})` : ''}
                        </Text>

                        <View style={styles.varAudioGrid}>
                          <View style={styles.varPlayerBox}>
                            <Text style={styles.varPlayerLabel}>
                              🎙️ P1: {m.player1_name} • AI: {m.player1_score}
                              {isVi ? 'đ' : ' pts'}
                            </Text>
                            {m.player1_audio_url && Platform.OS === 'web' ? (
                              // @ts-ignore
                              <audio src={m.player1_audio_url} controls style={{ width: '100%', height: 32, marginTop: 6 }} />
                            ) : (
                              <Text style={styles.noAudioNote}>
                                {isVi ? 'Không có file ghi âm P1' : 'No P1 audio file'}
                              </Text>
                            )}
                            <View style={styles.varInputRow}>
                              <Text style={styles.varInputLabel}>
                                {isVi ? 'Chốt điểm P1:' : 'VAR P1 Score:'}
                              </Text>
                              <TextInput
                                style={styles.varScoreInput}
                                keyboardType="numeric"
                                value={draft.p1}
                                onChangeText={(val) =>
                                  setVarScoreInputs((prev) => ({
                                    ...prev,
                                    [m.id]: { ...draft, p1: val },
                                  }))
                                }
                              />
                            </View>
                          </View>

                          {m.player2_name && (
                            <View style={styles.varPlayerBox}>
                              <Text style={styles.varPlayerLabel}>
                                🎙️ P2: {m.player2_name} • AI: {m.player2_score}
                                {isVi ? 'đ' : ' pts'}
                              </Text>
                              {m.player2_audio_url && Platform.OS === 'web' ? (
                                // @ts-ignore
                                <audio src={m.player2_audio_url} controls style={{ width: '100%', height: 32, marginTop: 6 }} />
                              ) : (
                                <Text style={styles.noAudioNote}>
                                  {isVi ? 'Không có file ghi âm P2' : 'No P2 audio file'}
                                </Text>
                              )}
                              <View style={styles.varInputRow}>
                                <Text style={styles.varInputLabel}>
                                  {isVi ? 'Chốt điểm P2:' : 'VAR P2 Score:'}
                                </Text>
                                <TextInput
                                  style={styles.varScoreInput}
                                  keyboardType="numeric"
                                  value={draft.p2}
                                  onChangeText={(val) =>
                                    setVarScoreInputs((prev) => ({
                                      ...prev,
                                      [m.id]: { ...draft, p2: val },
                                    }))
                                  }
                                />
                              </View>
                            </View>
                          )}
                        </View>

                        {varFeedbackText ? (
                          <Text style={styles.varFeedbackNote} numberOfLines={3}>
                            💬 {varFeedbackText}
                          </Text>
                        ) : null}

                        <TouchableOpacity
                          style={styles.confirmVarBtn}
                          disabled={savingVarId === m.id}
                          onPress={() => handleConfirmVarScore(m)}
                        >
                          {savingVarId === m.id ? (
                            <ActivityIndicator color="#020617" size="small" />
                          ) : (
                            <Text style={styles.confirmVarBtnText}>
                              ⚖️ {isVi ? 'CHỐT PHÁN QUYẾT AUDIO VAR & CẬP NHẬT ĐIỂM' : 'LOCK AUDIO VAR VERDICT'}
                            </Text>
                          )}
                        </TouchableOpacity>
                      </View>
                    );
                  })
                )}
              </View>
            )
          )}
        </ScrollView>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: '#0B1120', padding: 16 },
  innerMax: { maxWidth: 1160, width: '100%', alignSelf: 'center', flex: 1 },
  navbar: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 14,
    flexWrap: 'wrap',
    gap: 10,
  },
  brandTitle: { color: '#FFFFFF', fontSize: 15, fontWeight: '900' },
  navActions: { flexDirection: 'row', gap: 8, alignItems: 'center', flexWrap: 'wrap' },
  instructorBadgeBtn: {
    backgroundColor: 'rgba(245,158,11,0.16)',
    paddingHorizontal: 12,
    paddingVertical: 8,
    borderRadius: 8,
    borderWidth: 1,
    borderColor: 'rgba(245,158,11,0.5)',
  },
  instructorBadgeText: { color: '#FCD34D', fontSize: 11.5, fontWeight: '800' },
  navBtn: {
    backgroundColor: '#111827',
    paddingHorizontal: 12,
    paddingVertical: 8,
    borderRadius: 8,
    borderWidth: 1,
    borderColor: 'rgba(255,255,255,0.12)',
  },
  navBtnText: { color: '#E2E8F0', fontSize: 11.5, fontWeight: '700' },
  langToggleBtn: {
    backgroundColor: 'rgba(255,255,255,0.08)',
    borderWidth: 1,
    borderColor: 'rgba(255,255,255,0.18)',
    paddingHorizontal: 11,
    paddingVertical: 8,
    borderRadius: 8,
  },
  langToggleText: { color: '#FFFFFF', fontSize: 11.5, fontWeight: '800' },

  statusToast: {
    backgroundColor: 'rgba(16,185,129,0.15)',
    borderWidth: 1,
    borderColor: 'rgba(16,185,129,0.45)',
    borderRadius: 10,
    padding: 11,
    marginBottom: 12,
  },
  statusToastText: { color: '#6EE7B7', fontSize: 12, fontWeight: '700', textAlign: 'center' },

  authCard: {
    maxWidth: 480,
    width: '100%',
    alignSelf: 'center',
    backgroundColor: '#111827',
    borderRadius: 18,
    borderWidth: 1.5,
    borderColor: 'rgba(245,158,11,0.45)',
    padding: 24,
    gap: 12,
    marginVertical: 10,
  },
  authIcon: { fontSize: 34, textAlign: 'center' },
  authTitle: { color: '#FFFFFF', fontSize: 17, fontWeight: '900', textAlign: 'center' },
  authSub: { color: '#94A3B8', fontSize: 12.5, textAlign: 'center', lineHeight: 19 },
  authErrorBox: {
    backgroundColor: 'rgba(244,63,94,0.15)',
    borderWidth: 1,
    borderColor: 'rgba(244,63,94,0.45)',
    borderRadius: 10,
    padding: 10,
  },
  authErrorText: { color: '#FECDD3', fontSize: 12, fontWeight: '700', textAlign: 'center' },

  heroCard: {
    backgroundColor: '#111827',
    borderRadius: 18,
    borderWidth: 1,
    borderColor: 'rgba(16,185,129,0.35)',
    padding: 20,
    marginBottom: 16,
  },
  heroBadge: { color: '#10B981', fontSize: 11, fontWeight: '800', marginBottom: 6 },
  heroTitle: { color: '#FFFFFF', fontSize: 21, fontWeight: '900', marginBottom: 6 },
  heroSubtitle: { color: '#94A3B8', fontSize: 13, lineHeight: 20, marginBottom: 16 },
  heroBtnRow: { flexDirection: 'row', flexWrap: 'wrap', gap: 10 },
  primaryCtaBtn: {
    flex: 1,
    minWidth: 220,
    backgroundColor: '#10B981',
    paddingVertical: 13,
    paddingHorizontal: 16,
    borderRadius: 12,
    alignItems: 'center',
  },
  primaryCtaText: { color: '#020617', fontSize: 12.5, fontWeight: '900' },
  secondaryCtaBtn: {
    flex: 1,
    minWidth: 210,
    backgroundColor: 'rgba(56,189,248,0.12)',
    paddingVertical: 13,
    paddingHorizontal: 16,
    borderRadius: 12,
    borderWidth: 1,
    borderColor: 'rgba(56,189,248,0.4)',
    alignItems: 'center',
  },
  secondaryCtaText: { color: '#7DD3FC', fontSize: 12.5, fontWeight: '800' },

  invoiceCard: {
    backgroundColor: '#111827',
    borderRadius: 16,
    borderWidth: 1.5,
    borderColor: '#10B981',
    padding: 18,
    marginBottom: 18,
    gap: 12,
  },
  invoiceHeader: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'flex-start' },
  invoiceEyebrow: { color: '#10B981', fontSize: 11, fontWeight: '900' },
  invoiceTitle: { color: '#FFFFFF', fontSize: 17, fontWeight: '900', marginTop: 2 },
  closeX: { color: '#F87171', fontSize: 18, fontWeight: '900', paddingHorizontal: 6 },
  invoiceBody: { flexDirection: 'row', flexWrap: 'wrap', gap: 16, alignItems: 'center' },
  invoiceLine: { color: '#CBD5E1', fontSize: 12.5, lineHeight: 19 },
  boldWhite: { color: '#FFFFFF', fontWeight: '800' },
  invoiceHint: { color: '#94A3B8', fontSize: 11.5, fontStyle: 'italic', marginTop: 4 },

  builderCard: {
    backgroundColor: '#111827',
    borderRadius: 16,
    borderWidth: 1.5,
    borderColor: '#38BDF8',
    padding: 18,
    marginBottom: 18,
    gap: 12,
  },
  builderTitle: { color: '#7DD3FC', fontSize: 16, fontWeight: '900' },
  builderSub: { color: '#94A3B8', fontSize: 12 },
  pkgGrid: { flexDirection: 'row', flexWrap: 'wrap', gap: 10 },
  pkgCard: {
    flexGrow: 1,
    flexBasis: 230,
    backgroundColor: '#0B1120',
    borderWidth: 1.5,
    borderRadius: 12,
    padding: 12,
    gap: 4,
  },
  pkgBadge: { fontSize: 11, fontWeight: '900' },
  pkgPrice: { color: '#FFFFFF', fontSize: 16, fontWeight: '900', marginTop: 2 },
  pkgComm: { color: '#FCD34D', fontSize: 11, fontWeight: '700' },
  pkgQuota: { color: '#6EE7B7', fontSize: 11, fontWeight: '800', marginBottom: 4 },
  pkgFeat: { color: '#CBD5E1', fontSize: 11, lineHeight: 16 },

  twoColRow: { flexDirection: 'row', flexWrap: 'wrap', gap: 10 },
  fieldLabel: { color: '#CBD5E1', fontSize: 11.5, fontWeight: '700', marginBottom: 5 },
  input: {
    backgroundColor: '#0B1120',
    borderWidth: 1,
    borderColor: 'rgba(255,255,255,0.14)',
    borderRadius: 10,
    paddingHorizontal: 14,
    paddingVertical: 10,
    color: '#FFFFFF',
    fontSize: 13,
  },

  hubTabsRow: { flexDirection: 'row', gap: 10, marginBottom: 16 },
  hubTabBtn: {
    flex: 1,
    backgroundColor: '#111827',
    borderWidth: 1,
    borderColor: 'rgba(255,255,255,0.1)',
    borderRadius: 12,
    paddingVertical: 12,
    alignItems: 'center',
  },
  hubTabBtnActive: {
    backgroundColor: 'rgba(16,185,129,0.16)',
    borderColor: '#10B981',
  },
  hubTabBtnVarActive: {
    backgroundColor: 'rgba(56,189,248,0.16)',
    borderColor: '#38BDF8',
  },
  hubTabText: { color: '#94A3B8', fontSize: 12.5, fontWeight: '800' },
  hubTabTextActive: { color: '#6EE7B7' },
  hubTabTextVarActive: { color: '#7DD3FC' },

  liveSection: { marginBottom: 18 },
  sectionTitle: { color: '#FFFFFF', fontSize: 15, fontWeight: '900', marginBottom: 10 },
  liveCard: {
    width: 280,
    backgroundColor: '#111827',
    borderRadius: 14,
    borderWidth: 1.5,
    borderColor: 'rgba(244,63,94,0.55)',
    padding: 14,
    marginRight: 12,
  },
  liveHeaderRow: { flexDirection: 'row', justifyContent: 'space-between', marginBottom: 8 },
  livePill: { color: '#FDA4AF', fontSize: 11, fontWeight: '900' },
  cefrPill: {
    backgroundColor: 'rgba(16,185,129,0.18)',
    color: '#6EE7B7',
    fontSize: 10.5,
    fontWeight: '800',
    paddingHorizontal: 8,
    paddingVertical: 2,
    borderRadius: 6,
  },
  livePlayersText: { color: '#FFFFFF', fontSize: 13, fontWeight: '800', marginBottom: 4 },
  liveScoreRow: { color: '#7DD3FC', fontSize: 11.5, marginBottom: 10 },
  watchLiveBtn: { backgroundColor: '#F43F5E', paddingVertical: 8, borderRadius: 8, alignItems: 'center' },
  watchLiveBtnText: { color: '#FFFFFF', fontSize: 11.5, fontWeight: '900' },

  filterBox: { gap: 8, marginBottom: 16 },
  filterRow: { flexDirection: 'row', flexWrap: 'wrap', gap: 8 },
  chip: {
    backgroundColor: '#111827',
    paddingHorizontal: 12,
    paddingVertical: 7,
    borderRadius: 10,
    borderWidth: 1,
    borderColor: 'rgba(255,255,255,0.1)',
  },
  chipSmall: {
    backgroundColor: '#111827',
    paddingHorizontal: 11,
    paddingVertical: 6,
    borderRadius: 8,
    borderWidth: 1,
    borderColor: 'rgba(255,255,255,0.1)',
  },
  chipActive: { backgroundColor: '#10B981', borderColor: '#10B981' },
  chipActiveSky: { backgroundColor: '#38BDF8', borderColor: '#38BDF8' },
  chipText: { color: '#94A3B8', fontSize: 11.5, fontWeight: '700' },
  chipTextActive: { color: '#020617', fontWeight: '900' },

  tourneyCard: {
    backgroundColor: '#111827',
    borderRadius: 16,
    borderWidth: 1,
    borderColor: 'rgba(255,255,255,0.1)',
    padding: 16,
    marginBottom: 12,
  },
  tourneyHeader: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginBottom: 8 },
  venueBadge: {
    backgroundColor: 'rgba(56,189,248,0.15)',
    color: '#7DD3FC',
    fontSize: 10.5,
    fontWeight: '800',
    paddingHorizontal: 8,
    paddingVertical: 3,
    borderRadius: 6,
  },
  modeBadge: {
    backgroundColor: 'rgba(167,139,250,0.18)',
    color: '#DDD6FE',
    fontSize: 10.5,
    fontWeight: '800',
    paddingHorizontal: 8,
    paddingVertical: 3,
    borderRadius: 6,
  },
  feeBadge: { color: '#FCD34D', fontSize: 11.5, fontWeight: '900' },
  tourneyTitle: { color: '#FFFFFF', fontSize: 16, fontWeight: '900', marginBottom: 4 },
  tourneyDesc: { color: '#CBD5E1', fontSize: 12.5, lineHeight: 18, marginBottom: 8 },
  organizerMeta: { color: '#94A3B8', fontSize: 11.5, marginBottom: 12 },
  tourneyActions: { flexDirection: 'row', flexWrap: 'wrap', gap: 10 },
  enterArenaBtn: {
    flex: 1.4,
    minWidth: 180,
    backgroundColor: '#10B981',
    paddingVertical: 11,
    borderRadius: 10,
    alignItems: 'center',
  },
  enterArenaBtnText: { color: '#020617', fontSize: 12, fontWeight: '900' },
  billingBtn: {
    flex: 1,
    minWidth: 150,
    backgroundColor: '#0B1120',
    paddingVertical: 11,
    borderRadius: 10,
    borderWidth: 1,
    borderColor: 'rgba(245,158,11,0.4)',
    alignItems: 'center',
  },
  billingBtnText: { color: '#FCD34D', fontSize: 11.5, fontWeight: '800' },

  billingCard: {
    backgroundColor: '#111827',
    borderRadius: 16,
    borderWidth: 1.5,
    borderColor: 'rgba(245,158,11,0.5)',
    padding: 16,
    marginBottom: 16,
  },
  billingTitle: { color: '#FCD34D', fontSize: 14, fontWeight: '900' },
  billingSub: { color: '#7DD3FC', fontSize: 12, marginBottom: 12 },
  billingGrid: { flexDirection: 'row', flexWrap: 'wrap', gap: 10 },
  billingCell: {
    flex: 1,
    minWidth: 150,
    backgroundColor: '#0B1120',
    padding: 12,
    borderRadius: 10,
    borderWidth: 1,
    borderColor: 'rgba(255,255,255,0.08)',
  },
  billingLabel: { color: '#94A3B8', fontSize: 10.5, marginBottom: 4 },
  billingVal: { color: '#FFFFFF', fontSize: 14, fontWeight: '900' },

  leaderboardCard: {
    backgroundColor: '#111827',
    borderRadius: 16,
    borderWidth: 1,
    borderColor: 'rgba(56,189,248,0.3)',
    padding: 16,
    marginTop: 6,
  },
  rankRow: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingVertical: 10,
    borderBottomWidth: 1,
    borderBottomColor: 'rgba(255,255,255,0.06)',
    gap: 12,
  },
  rankIndex: { color: '#FCD34D', fontSize: 14, fontWeight: '900', width: 32 },
  rankName: { color: '#FFFFFF', fontSize: 13, fontWeight: '800' },
  rankMeta: { color: '#94A3B8', fontSize: 11, marginTop: 2 },
  rankElo: { color: '#10B981', fontSize: 13, fontWeight: '900' },

  varSection: { gap: 12 },
  varBanner: {
    backgroundColor: 'rgba(56,189,248,0.1)',
    borderWidth: 1,
    borderColor: 'rgba(56,189,248,0.35)',
    borderRadius: 14,
    padding: 16,
  },
  varBannerTop: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    justifyContent: 'space-between',
    alignItems: 'flex-start',
    gap: 12,
  },
  varBannerTitle: { color: '#7DD3FC', fontSize: 15, fontWeight: '900' },
  varBannerDesc: { color: '#CBD5E1', fontSize: 12.5, lineHeight: 19, marginTop: 4 },
  openBuilderMiniBtn: {
    backgroundColor: 'rgba(245,158,11,0.18)',
    borderWidth: 1,
    borderColor: 'rgba(245,158,11,0.5)',
    paddingHorizontal: 12,
    paddingVertical: 10,
    borderRadius: 10,
  },
  openBuilderMiniText: { color: '#FCD34D', fontSize: 12, fontWeight: '800' },
  exportCsvBtn: {
    backgroundColor: '#10B981',
    paddingHorizontal: 14,
    paddingVertical: 10,
    borderRadius: 10,
  },
  exportCsvBtnText: { color: '#020617', fontSize: 12, fontWeight: '900' },
  emptyVarText: { color: '#94A3B8', fontSize: 13, textAlign: 'center', paddingVertical: 24 },
  varCard: {
    backgroundColor: '#111827',
    borderWidth: 1,
    borderColor: 'rgba(255,255,255,0.1)',
    borderRadius: 16,
    padding: 16,
    gap: 10,
  },
  varTopRow: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: 8 },
  roomChip: { color: '#7DD3FC', fontSize: 11, fontWeight: '800' },
  finalPill: {
    backgroundColor: 'rgba(250,204,21,0.18)',
    color: '#FDE047',
    fontSize: 10.5,
    fontWeight: '900',
    paddingHorizontal: 8,
    paddingVertical: 2,
    borderRadius: 6,
  },
  varStatusBadge: { color: '#FCD34D', fontSize: 11, fontWeight: '800' },
  varStatusVerified: { color: '#6EE7B7' },
  varMatchTitle: { color: '#FFFFFF', fontSize: 15, fontWeight: '900' },
  varAudioGrid: { flexDirection: 'row', flexWrap: 'wrap', gap: 12 },
  varPlayerBox: {
    flex: 1,
    minWidth: 250,
    backgroundColor: '#0B1120',
    borderWidth: 1,
    borderColor: 'rgba(255,255,255,0.08)',
    borderRadius: 12,
    padding: 12,
  },
  varPlayerLabel: { color: '#E2E8F0', fontSize: 12, fontWeight: '800' },
  noAudioNote: { color: '#64748B', fontSize: 11.5, marginTop: 6 },
  varInputRow: { flexDirection: 'row', alignItems: 'center', gap: 10, marginTop: 10 },
  varInputLabel: { color: '#94A3B8', fontSize: 12, fontWeight: '700' },
  varScoreInput: {
    width: 72,
    backgroundColor: '#111827',
    borderWidth: 1,
    borderColor: '#38BDF8',
    borderRadius: 8,
    paddingHorizontal: 10,
    paddingVertical: 6,
    color: '#FFFFFF',
    fontSize: 13,
    fontWeight: '900',
    textAlign: 'center',
  },
  varFeedbackNote: { color: '#6EE7B7', fontSize: 12, lineHeight: 18 },
  confirmVarBtn: {
    backgroundColor: '#38BDF8',
    paddingVertical: 11,
    borderRadius: 10,
    alignItems: 'center',
  },
  confirmVarBtnText: { color: '#020617', fontSize: 12, fontWeight: '900' },
});
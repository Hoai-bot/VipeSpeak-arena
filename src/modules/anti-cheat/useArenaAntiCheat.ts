// E:\DuAnAI\VipeSpeak-arena\src\modules\anti-cheat\useArenaAntiCheat.ts
import { useState, useEffect, useRef, useCallback } from 'react';
import { Platform } from 'react-native';
import { supabase } from '../../utils/supabase';

export type ViolationEventType =
  | 'TAB_HIDDEN'
  | 'WINDOW_BLUR_SPLIT_SCREEN'
  | 'COPY_OR_SHORTCUT_BLOCKED';

export interface AntiCheatLogEntry {
  type: ViolationEventType;
  playerSlot: 'P1' | 'P2';
  timestamp: string;
  countAfterEvent: number;
}

interface UseArenaAntiCheatOptions {
  matchId: string | null;
  playerSlot: 'P1' | 'P2';
  isActive: boolean;
  maxAllowedSwitches?: number;
  onViolationWarning?: (count: number, isDisqualified: boolean, reasonType?: ViolationEventType) => void;
}

export function useArenaAntiCheat({
  matchId,
  playerSlot,
  isActive,
  maxAllowedSwitches = 2,
  onViolationWarning,
}: UseArenaAntiCheatOptions) {
  const [tabSwitchCount, setTabSwitchCount] = useState<number>(0);
  const [copyAttemptCount, setCopyAttemptCount] = useState<number>(0);
  const [isDisqualified, setIsDisqualified] = useState<boolean>(false);
  const [violationLogs, setViolationLogs] = useState<AntiCheatLogEntry[]>([]);

  const countRef = useRef<number>(0);
  const dqRef = useRef<boolean>(false);
  const logsRef = useRef<AntiCheatLogEntry[]>([]);
  const lastBlurTimestampRef = useRef<number>(0);

  // Reset trạng thái khi bước sang trận đấu mới
  useEffect(() => {
    countRef.current = 0;
    dqRef.current = false;
    logsRef.current = [];
    setTabSwitchCount(0);
    setCopyAttemptCount(0);
    setIsDisqualified(false);
    setViolationLogs([]);
  }, [matchId]);

  const syncViolationToSupabase = useCallback(
    async (nextLogs: AntiCheatLogEntry[], dq: boolean) => {
      if (!supabase || !matchId) return;
      try {
        const updatePayload: Record<string, any> = {
          anti_cheat_logs: nextLogs,
        };
        if (dq) {
          updatePayload.live_status = 'DISQUALIFIED';
          updatePayload.winner_code =
            playerSlot === 'P1' ? 'P2_WIN_BY_DQ' : 'P1_WIN_BY_DQ';
        }
        await supabase.from('matches').update(updatePayload).eq('id', matchId);
      } catch {
        // Bỏ qua nếu bảng matches chưa có cột anti_cheat_logs
      }
    },
    [matchId, playerSlot]
  );

  const registerFocusLoss = useCallback(
    (reasonType: 'TAB_HIDDEN' | 'WINDOW_BLUR_SPLIT_SCREEN') => {
      if (!isActive || dqRef.current) return;

      // Debounce 1200ms để tránh đếm trùng khi visibilitychange và window.blur nổ đồng thời
      const now = Date.now();
      if (now - lastBlurTimestampRef.current < 1200) return;
      lastBlurTimestampRef.current = now;

      const nextCount = countRef.current + 1;
      countRef.current = nextCount;
      setTabSwitchCount(nextCount);

      const dq = nextCount > maxAllowedSwitches;
      if (dq) {
        dqRef.current = true;
        setIsDisqualified(true);
      }

      const newEntry: AntiCheatLogEntry = {
        type: reasonType,
        playerSlot,
        timestamp: new Date().toISOString(),
        countAfterEvent: nextCount,
      };
      const updatedLogs = [...logsRef.current, newEntry];
      logsRef.current = updatedLogs;
      setViolationLogs(updatedLogs);

      if (onViolationWarning) {
        onViolationWarning(nextCount, dq, reasonType);
      }

      syncViolationToSupabase(updatedLogs, dq);
    },
    [isActive, maxAllowedSwitches, onViolationWarning, playerSlot, syncViolationToSupabase]
  );

  useEffect(() => {
    if (Platform.OS !== 'web' || typeof window === 'undefined' || typeof document === 'undefined') {
      return;
    }
    if (!isActive) return;

    // 1. Bắt chuyển tab / thu nhỏ trình duyệt
    const handleVisibilityChange = () => {
      if (document.hidden) {
        registerFocusLoss('TAB_HIDDEN');
      }
    };

    // 2. Bắt mất tiêu điểm cửa sổ (Split-screen mở song song ChatGPT / bấm sang app khác)
    const handleWindowBlur = () => {
      registerFocusLoss('WINDOW_BLUR_SPLIT_SCREEN');
    };

    // 3. Chặn chuột phải & sao chép đề bài (Copy / Cut / Ctrl+C / F12)
    const recordBlockedCopy = () => {
      setCopyAttemptCount((c) => c + 1);
      const entry: AntiCheatLogEntry = {
        type: 'COPY_OR_SHORTCUT_BLOCKED',
        playerSlot,
        timestamp: new Date().toISOString(),
        countAfterEvent: countRef.current,
      };
      logsRef.current = [...logsRef.current, entry];
      setViolationLogs(logsRef.current);
    };

    const handleContextMenu = (e: MouseEvent) => {
      e.preventDefault();
      recordBlockedCopy();
    };

    const handleCopyOrCut = (e: ClipboardEvent) => {
      e.preventDefault();
      recordBlockedCopy();
    };

    const handleKeyDown = (e: KeyboardEvent) => {
      const key = e.key.toLowerCase();
      const isCtrlOrMeta = e.ctrlKey || e.metaKey;

      // Chặn Ctrl+C, Ctrl+X, Ctrl+U (View Source), Ctrl+Shift+I, F12
      if (
        (isCtrlOrMeta && (key === 'c' || key === 'x' || key === 'u')) ||
        (isCtrlOrMeta && e.shiftKey && (key === 'i' || key === 'j' || key === 'c')) ||
        e.key === 'F12'
      ) {
        e.preventDefault();
        recordBlockedCopy();
      }
    };

    // Khóa chọn văn bản (user-select: none) trong lúc đang thi để chống quét chuột copy đề
    const prevUserSelect = document.body.style.userSelect;
    document.body.style.userSelect = 'none';

    document.addEventListener('visibilitychange', handleVisibilityChange);
    window.addEventListener('blur', handleWindowBlur);
    document.addEventListener('contextmenu', handleContextMenu);
    document.addEventListener('copy', handleCopyOrCut);
    document.addEventListener('cut', handleCopyOrCut);
    document.addEventListener('keydown', handleKeyDown);

    return () => {
      document.body.style.userSelect = prevUserSelect;
      document.removeEventListener('visibilitychange', handleVisibilityChange);
      window.removeEventListener('blur', handleWindowBlur);
      document.removeEventListener('contextmenu', handleContextMenu);
      document.removeEventListener('copy', handleCopyOrCut);
      document.removeEventListener('cut', handleCopyOrCut);
      document.removeEventListener('keydown', handleKeyDown);
    };
  }, [isActive, playerSlot, registerFocusLoss]);

  return {
    tabSwitchCount,
    copyAttemptCount,
    isDisqualified,
    violationLogs,
  };
}
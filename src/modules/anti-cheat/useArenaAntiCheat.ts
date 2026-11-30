// E:\DuAnAI\VipeSpeak-arena\src\modules\anti-cheat\useArenaAntiCheat.ts
import { useState, useEffect, useRef } from 'react';
import { supabase } from '../../utils/supabase';

interface AntiCheatOptions {
  matchId: string | null;
  playerSlot: 'P1' | 'P2';
  isActive: boolean;
  maxAllowedSwitches?: number;
  onViolationWarning?: (count: number, disqualified: boolean) => void;
}

export function useArenaAntiCheat({
  matchId,
  playerSlot,
  isActive,
  maxAllowedSwitches = 2,
  onViolationWarning,
}: AntiCheatOptions) {
  const [tabSwitchCount, setTabSwitchCount] = useState<number>(0);
  const [isDisqualified, setIsDisqualified] = useState<boolean>(false);

  const lastLeaveTimeRef = useRef<number | null>(null);
  const armedAtRef = useRef<number>(0);
  const warningCallbackRef = useRef(onViolationWarning);
  warningCallbackRef.current = onViolationWarning;

  // Reset trạng thái gian lận mỗi khi bắt đầu một trận đấu mới (matchId thay đổi)
  useEffect(() => {
    setTabSwitchCount(0);
    setIsDisqualified(false);
    lastLeaveTimeRef.current = null;
  }, [matchId]);

  useEffect(() => {
    if (!isActive || typeof document === 'undefined') {
      lastLeaveTimeRef.current = null;
      return;
    }

    // Chờ 2s sau khi mở phòng/bật mic để bỏ qua hộp thoại hệ thống của trình duyệt
    armedAtRef.current = Date.now() + 2000;

    const syncViolationToDb = async (nextCount: number, disqualified: boolean) => {
      if (!supabase || !matchId) return;
      try {
        const updateField =
          playerSlot === 'P1'
            ? { tab_switch_count_p1: nextCount, ...(disqualified ? { is_disqualified: true } : {}) }
            : { tab_switch_count_p2: nextCount, ...(disqualified ? { is_disqualified: true } : {}) };

        await supabase.from('matches').update(updateField).eq('id', matchId);
      } catch {
        // Bỏ qua lỗi mạng cục bộ để không làm gián đoạn luồng thi của thí sinh
      }
    };

    const registerViolation = () => {
      setTabSwitchCount((prev) => {
        const nextCount = prev + 1;
        const disqualified = nextCount > maxAllowedSwitches;
        if (disqualified) setIsDisqualified(true);

        if (warningCallbackRef.current) {
          warningCallbackRef.current(nextCount, disqualified);
        }

        syncViolationToDb(nextCount, disqualified);
        return nextCount;
      });
    };

    const handleVisibilityChange = () => {
      if (Date.now() < armedAtRef.current) return;

      if (document.hidden) {
        lastLeaveTimeRef.current = Date.now();
      } else if (lastLeaveTimeRef.current) {
        const awayMs = Date.now() - lastLeaveTimeRef.current;
        lastLeaveTimeRef.current = null;
        if (awayMs >= 2000) {
          registerViolation();
        }
      }
    };

    document.addEventListener('visibilitychange', handleVisibilityChange);

    return () => {
      document.removeEventListener('visibilitychange', handleVisibilityChange);
    };
  }, [isActive, matchId, playerSlot, maxAllowedSwitches]);

  return { tabSwitchCount, isDisqualified };
}
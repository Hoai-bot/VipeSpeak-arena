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

  useEffect(() => {
    if (!isActive || typeof document === 'undefined') {
      lastLeaveTimeRef.current = null;
      return;
    }

    // Chờ 1.5s sau khi mở phòng/bật mic để bỏ qua hộp thoại hệ thống của trình duyệt
    armedAtRef.current = Date.now() + 1500;

    const registerViolation = () => {
      setTabSwitchCount((prev) => {
        const nextCount = prev + 1;
        const disqualified = nextCount > maxAllowedSwitches;
        if (disqualified) setIsDisqualified(true);

        if (onViolationWarning) {
          onViolationWarning(nextCount, disqualified);
        }

        if (supabase && matchId) {
          const updateField =
            playerSlot === 'P1'
              ? { tab_switch_count_p1: nextCount, ...(disqualified ? { is_disqualified: true } : {}) }
              : { tab_switch_count_p2: nextCount, ...(disqualified ? { is_disqualified: true } : {}) };

          supabase.from('matches').update(updateField).eq('id', matchId).then(() => {});
        }

        return nextCount;
      });
    };

    // Chỉ bắt sự kiện chuyển sang tab khác hoặc ẩn trình duyệt xuống nền (document.hidden)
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
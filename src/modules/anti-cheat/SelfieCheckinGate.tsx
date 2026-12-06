// E:\DuAnAI\VipeSpeak-arena\src\modules\anti-cheat\SelfieCheckinGate.tsx
import React, { useState, useEffect, useRef, useCallback } from 'react';
import {
  View,
  Text,
  TouchableOpacity,
  StyleSheet,
  ActivityIndicator,
  Platform,
} from 'react-native';
import { supabase } from '../../utils/supabase';
import { AppLang } from '../i18n/translations';

interface Props {
  lang?: AppLang;
  studentCode: string;
  playerName: string;
  matchLabel?: string;
  onVerified: (selfieUrl: string) => void;
  onCancel?: () => void;
}

export default function SelfieCheckinGate({
  lang = 'vi',
  studentCode,
  playerName,
  matchLabel = 'Official Arena Match',
  onVerified,
  onCancel,
}: Props) {
  const isVi = lang === 'vi';

  const [countdown, setCountdown] = useState<number | null>(null);
  const [cameraReady, setCameraReady] = useState<boolean>(false);
  const [cameraError, setCameraError] = useState<string>('');
  const [uploading, setUploading] = useState<boolean>(false);

  const videoRef = useRef<any>(null);
  const streamRef = useRef<MediaStream | null>(null);

  const stopCamera = useCallback(() => {
    if (streamRef.current) {
      streamRef.current.getTracks().forEach((track) => track.stop());
      streamRef.current = null;
    }
    if (videoRef.current) {
      videoRef.current.srcObject = null;
    }
    setCameraReady(false);
  }, []);

  const startCamera = useCallback(async () => {
    if (Platform.OS !== 'web' || typeof navigator === 'undefined' || !navigator.mediaDevices?.getUserMedia) {
      setCameraError(
        isVi
          ? 'Trình duyệt không hỗ trợ Camera trực tiếp. Vui lòng dùng Chrome/Safari bản mới nhất.'
          : 'Browser does not support live camera capture. Please use modern Chrome/Safari.'
      );
      return;
    }

    try {
      stopCamera();
      setCameraError('');
      const stream = await navigator.mediaDevices.getUserMedia({
        video: { facingMode: 'user', width: { ideal: 640 }, height: { ideal: 480 } },
        audio: false,
      });
      streamRef.current = stream;
      setTimeout(() => {
        if (videoRef.current) {
          videoRef.current.srcObject = stream;
          videoRef.current.play?.().catch(() => {});
          setCameraReady(true);
        }
      }, 60);
    } catch {
      setCameraError(
        isVi
          ? '⚠️ Vui lòng cấp quyền truy cập Camera trên trình duyệt để xác thực danh tính trước trận đấu.'
          : '⚠️ Please allow Camera access in your browser to verify identity before entering the match.'
      );
    }
  }, [isVi, stopCamera]);

  useEffect(() => {
    startCamera();
    return () => stopCamera();
  }, [startCamera, stopCamera]);

  const captureAndUploadSelfie = useCallback(async () => {
    const videoEl = videoRef.current;
    if (!videoEl) return;

    setUploading(true);
    try {
      const canvas = document.createElement('canvas');
      const targetW = 480;
      const ratio = (videoEl.videoHeight || 480) / (videoEl.videoWidth || 640);
      const targetH = Math.round(targetW * ratio);
      canvas.width = targetW;
      canvas.height = targetH;

      const ctx = canvas.getContext('2d');
      if (ctx) {
        ctx.translate(targetW, 0);
        ctx.scale(-1, 1);
        ctx.drawImage(videoEl, 0, 0, targetW, targetH);
      }

      const dataUrl = canvas.toDataURL('image/jpeg', 0.8);
      const blob: Blob | null = await new Promise((resolve) =>
        canvas.toBlob((b) => resolve(b), 'image/jpeg', 0.8)
      );
      canvas.width = 0;
      canvas.height = 0;

      stopCamera();

      let finalUrl = dataUrl;
      if (supabase && blob) {
        const cleanCode = (studentCode || 'GUEST').replace(/[^a-zA-Z0-9_-]/g, '');
        const filePath = `checkin/${cleanCode}_${Date.now()}.jpg`;
        const { error } = await supabase.storage.from('submissions').upload(filePath, blob, {
          contentType: 'image/jpeg',
          upsert: true,
        });
        if (!error) {
          const { data: pubData } = supabase.storage.from('submissions').getPublicUrl(filePath);
          if (pubData?.publicUrl) finalUrl = pubData.publicUrl;
        }
      }

      onVerified(finalUrl);
    } finally {
      setUploading(false);
    }
  }, [onVerified, stopCamera, studentCode]);

  useEffect(() => {
    if (countdown === null) return;
    if (countdown === 0) {
      setCountdown(null);
      captureAndUploadSelfie();
      return;
    }
    const timer = setTimeout(() => setCountdown((c) => (c !== null ? c - 1 : null)), 1000);
    return () => clearTimeout(timer);
  }, [countdown, captureAndUploadSelfie]);

  return (
    <View style={styles.card}>
      <Text style={styles.badge}>
        {isVi ? '🛡️ XÁC THỰC DANH TÍNH TRƯỚC TRẬN' : '🛡️ PRE-MATCH BIOMETRIC CHECK-IN'}
      </Text>
      <Text style={styles.title}>
        {isVi ? `Selfie Check-in 3 Giây • ${playerName}` : `3-Second Selfie Check-in • ${playerName}`}
      </Text>
      <Text style={styles.sub}>
        {isVi
          ? `Ảnh khuôn mặt của bạn sẽ được đính kèm phiếu điểm "${matchLabel}" để đối chiếu với Hộ chiếu SPEAK-ID.`
          : `Your live snapshot will be attached to the "${matchLabel}" scorecard to verify against your SPEAK-ID passport.`}
      </Text>

      {cameraError ? (
        <View style={styles.errorBox}>
          <Text style={styles.errorText}>{cameraError}</Text>
          <TouchableOpacity style={styles.retryBtn} onPress={startCamera}>
            <Text style={styles.retryBtnText}>{isVi ? '🔄 Thử bật lại Camera' : '🔄 Retry Camera'}</Text>
          </TouchableOpacity>
        </View>
      ) : (
        <View style={styles.previewWrap}>
          {Platform.OS === 'web' &&
            React.createElement('video', {
              ref: videoRef,
              autoPlay: true,
              playsInline: true,
              muted: true,
              style: {
                width: '100%',
                maxWidth: 360,
                height: 250,
                borderRadius: 14,
                objectFit: 'cover',
                backgroundColor: '#020617',
                transform: 'scaleX(-1)',
                border: '2px solid #10B981',
              },
            })}

          {countdown !== null && countdown > 0 && (
            <View style={styles.countdownOverlay}>
              <Text style={styles.countdownNumber}>{countdown}</Text>
            </View>
          )}
        </View>
      )}

      <View style={styles.btnRow}>
        {onCancel && (
          <TouchableOpacity
            style={styles.cancelBtn}
            disabled={uploading || countdown !== null}
            onPress={() => {
              stopCamera();
              onCancel();
            }}
          >
            <Text style={styles.cancelBtnText}>{isVi ? '← Quay lại' : '← Cancel'}</Text>
          </TouchableOpacity>
        )}

        <TouchableOpacity
          style={[styles.captureBtn, (!cameraReady || uploading || countdown !== null) && { opacity: 0.6 }]}
          disabled={!cameraReady || uploading || countdown !== null}
          onPress={() => setCountdown(3)}
        >
          {uploading ? (
            <ActivityIndicator color="#020617" />
          ) : (
            <Text style={styles.captureBtnText}>
              {countdown !== null
                ? isVi
                  ? `📸 Đang chụp sau ${countdown}s...`
                  : `📸 Capturing in ${countdown}s...`
                : isVi
                ? '📸 BẮT ĐẦU SELFIE CHECK-IN (3S)'
                : '📸 START 3S SELFIE CHECK-IN'}
            </Text>
          )}
        </TouchableOpacity>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  card: {
    backgroundColor: '#111827',
    borderWidth: 1.5,
    borderColor: 'rgba(16,185,129,0.5)',
    borderRadius: 18,
    padding: 18,
    alignItems: 'center',
    gap: 10,
    marginVertical: 10,
  },
  badge: { color: '#6EE7B7', fontSize: 11, fontWeight: '900' },
  title: { color: '#FFFFFF', fontSize: 16, fontWeight: '900', textAlign: 'center' },
  sub: { color: '#94A3B8', fontSize: 12, textAlign: 'center', lineHeight: 18, maxWidth: 460 },
  previewWrap: { position: 'relative', alignItems: 'center', justifyContent: 'center', marginVertical: 6 },
  countdownOverlay: {
    position: 'absolute',
    width: 84,
    height: 84,
    borderRadius: 42,
    backgroundColor: 'rgba(2, 6, 23, 0.75)',
    borderWidth: 2,
    borderColor: '#FACC15',
    alignItems: 'center',
    justifyContent: 'center',
  },
  countdownNumber: { color: '#FACC15', fontSize: 40, fontWeight: '900' },
  errorBox: {
    backgroundColor: 'rgba(244,63,94,0.15)',
    borderWidth: 1,
    borderColor: 'rgba(244,63,94,0.45)',
    borderRadius: 12,
    padding: 12,
    alignItems: 'center',
    gap: 8,
  },
  errorText: { color: '#FECDD3', fontSize: 12, textAlign: 'center' },
  retryBtn: { backgroundColor: '#38BDF8', paddingHorizontal: 14, paddingVertical: 8, borderRadius: 8 },
  retryBtnText: { color: '#020617', fontSize: 11.5, fontWeight: '900' },
  btnRow: { flexDirection: 'row', gap: 10, width: '100%', maxWidth: 420, marginTop: 4 },
  cancelBtn: {
    backgroundColor: '#1E293B',
    paddingHorizontal: 14,
    paddingVertical: 12,
    borderRadius: 10,
    justifyContent: 'center',
  },
  cancelBtnText: { color: '#CBD5E1', fontSize: 12, fontWeight: '800' },
  captureBtn: {
    flex: 1,
    backgroundColor: '#10B981',
    paddingVertical: 12,
    borderRadius: 10,
    alignItems: 'center',
  },
  captureBtnText: { color: '#020617', fontSize: 12, fontWeight: '900' },
});
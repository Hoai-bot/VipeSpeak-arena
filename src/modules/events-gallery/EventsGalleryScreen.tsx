// E:\DuAnAI\VipeSpeak-arena\src\modules\events-gallery\EventsGalleryScreen.tsx
import React, { useState, useEffect, useRef, useCallback } from 'react';
import {
  View,
  Text,
  TouchableOpacity,
  StyleSheet,
  ScrollView,
  TextInput,
  ActivityIndicator,
  Platform,
} from 'react-native';
import { supabase } from '../../utils/supabase';
import { TournamentItem } from '../tournament-core/ArenaHubScreen';
import { AppLang, getBilingualText } from '../i18n/translations';

export interface ArenaPhotoItem {
  id: string;
  storagePath?: string;
  status: 'APPROVED' | 'PENDING';
  tourTitle: string;
  uploaderName: string;
  studentCode: string;
  caption: string;
  imageUrl: string;
  createdAt: string;
}

interface Props {
  lang?: AppLang;
  onBack: () => void;
  onEnterTournamentStage: (tournament: TournamentItem) => void;
}

const DEFAULT_POSTERS: Record<string, string> = {
  SOLO: 'https://images.unsplash.com/photo-1523240795612-9a054b0db644?auto=format&fit=crop&w=900&q=80',
  RELAY: 'https://images.unsplash.com/photo-1522202176988-66273c2fd55f?auto=format&fit=crop&w=900&q=80',
  ROLEPLAY: 'https://images.unsplash.com/photo-1517245386807-bb43f82c33c4?auto=format&fit=crop&w=900&q=80',
  DEBATE: 'https://images.unsplash.com/photo-1475721027785-f74eccf877e2?auto=format&fit=crop&w=900&q=80',
};

const INITIAL_DEMO_PHOTOS: ArenaPhotoItem[] = [
  {
    id: 'photo-demo-1',
    status: 'APPROVED',
    tourTitle: 'VipeSpeak CEFR Open Championship 2026',
    uploaderName: 'Nguyễn Minh Khang',
    studentCode: '2685014',
    caption: 'Debate B2 group stage check-in • VipeSpeak Arena',
    imageUrl: 'https://images.unsplash.com/photo-1523580494863-6f3031224c94?auto=format&fit=crop&w=900&q=80',
    createdAt: '2026-11-23T08:30:00Z',
  },
  {
    id: 'photo-demo-2',
    status: 'APPROVED',
    tourTitle: 'Workplace Roleplay Arena K4',
    uploaderName: 'Trần Thảo Vy',
    studentCode: '2685029',
    caption: 'Duo completed workplace communication Roleplay challenge',
    imageUrl: 'https://images.unsplash.com/photo-1522202176988-66273c2fd55f?auto=format&fit=crop&w=900&q=80',
    createdAt: '2026-11-22T14:20:00Z',
  },
  {
    id: 'photo-demo-3',
    status: 'APPROVED',
    tourTitle: 'AI English Speaking Benchmark Day • SPEAK-ID',
    uploaderName: 'VipeSpeak Organizers',
    studentCode: 'INSTRUCTOR',
    caption: 'CEFR Speaking Benchmark Reports with QR verification',
    imageUrl: 'https://images.unsplash.com/photo-1540575467063-178a50c2df87?auto=format&fit=crop&w=900&q=80',
    createdAt: '2026-11-21T16:45:00Z',
  },
];

function toSafeStorageSlug(input: string, maxLen = 40): string {
  return (
    input
      .normalize('NFD')
      .replace(/[\u0300-\u036f]/g, '')
      .replace(/đ/g, 'd')
      .replace(/Đ/g, 'D')
      .replace(/[^a-zA-Z0-9-]+/g, '_')
      .replace(/^_+|_+$/g, '')
      .slice(0, maxLen) || 'item'
  );
}

function safeDecodeLabel(raw: string, fallback: string): string {
  if (!raw) return fallback;
  try {
    return decodeURIComponent(raw).replace(/_/g, ' ').trim() || fallback;
  } catch {
    return raw.replace(/_/g, ' ').trim() || fallback;
  }
}

function compressImageSourceToBlob(
  source: File | Blob,
  maxWidth = 1080,
  quality = 0.82
): Promise<{ blob: Blob; dataUrl: string }> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = (ev) => {
      const img = new (window as any).Image();
      img.onload = () => {
        const canvas = document.createElement('canvas');
        let w = img.width;
        let h = img.height;
        if (w > maxWidth) {
          h = Math.round((h * maxWidth) / w);
          w = maxWidth;
        }
        canvas.width = w;
        canvas.height = h;
        const ctx = canvas.getContext('2d');
        ctx?.drawImage(img, 0, 0, w, h);
        const dataUrl = canvas.toDataURL('image/jpeg', quality);
        canvas.toBlob(
          (blob) => {
            canvas.width = 0;
            canvas.height = 0;
            if (blob) resolve({ blob, dataUrl });
            else reject(new Error('Image compression failed'));
          },
          'image/jpeg',
          quality
        );
      };
      img.onerror = reject;
      img.src = ev.target?.result;
    };
    reader.onerror = reject;
    reader.readAsDataURL(source);
  });
}

export default function EventsGalleryScreen({ lang = 'vi', onBack, onEnterTournamentStage }: Props) {
  const isVi = lang === 'vi';

  const [tournaments, setTournaments] = useState<TournamentItem[]>([]);
  const [customPosterMap, setCustomPosterMap] = useState<Record<string, string>>({});
  const [approvedPhotos, setApprovedPhotos] = useState<ArenaPhotoItem[]>(INITIAL_DEMO_PHOTOS);
  const [pendingPhotos, setPendingPhotos] = useState<ArenaPhotoItem[]>([]);
  const [loading, setLoading] = useState<boolean>(true);

  const [statusFilter, setStatusFilter] = useState<'ALL' | 'LIVE' | 'UPCOMING' | 'ENDED'>('ALL');
  const [modeFilter, setModeFilter] = useState<'ALL' | 'SOLO' | 'RELAY' | 'ROLEPLAY' | 'DEBATE'>('ALL');

  const [showStudioPanel, setShowStudioPanel] = useState<boolean>(false);
  const [modPinInput, setModPinInput] = useState<string>('');
  const [isModeratorUnlocked, setIsModeratorUnlocked] = useState<boolean>(false);
  const [isVerifyingPin, setIsVerifyingPin] = useState<boolean>(false);

  const [eventTitleInput, setEventTitleInput] = useState<string>('');
  const [eventOrgInput, setEventOrgInput] = useState<string>('Foreign Languages Dept • VipeSpeak Lab');
  const [eventModeInput, setEventModeInput] = useState<'SOLO' | 'RELAY' | 'ROLEPLAY' | 'DEBATE'>('DEBATE');
  const [eventCefrInput, setEventCefrInput] = useState<string>('B1');
  const [posterPreviewUrl, setPosterPreviewUrl] = useState<string>('');
  const [posterBlob, setPosterBlob] = useState<Blob | null>(null);
  const [isPublishingEvent, setIsPublishingEvent] = useState<boolean>(false);

  const [uploaderName, setUploaderName] = useState<string>(() => {
    if (Platform.OS === 'web' && typeof window !== 'undefined') {
      return window.localStorage.getItem('vipespeak_checkin_name') || '';
    }
    return '';
  });
  const [uploaderCode, setUploaderCode] = useState<string>(() => {
    if (Platform.OS === 'web' && typeof window !== 'undefined') {
      return window.localStorage.getItem('vipespeak_checkin_code') || '';
    }
    return '';
  });
  const [photoCaption, setPhotoCaption] = useState<string>('');
  const [isUploadingPhotos, setIsUploadingPhotos] = useState<boolean>(false);
  const [moderatingPath, setModeratingPath] = useState<string | null>(null);
  const [studioNotice, setStudioNotice] = useState<string>('');

  const [lightboxPhoto, setLightboxPhoto] = useState<ArenaPhotoItem | null>(null);

  const posterInputRef = useRef<any>(null);
  const cameraInputRef = useRef<any>(null);
  const galleryInputRef = useRef<any>(null);

  const [isLiveCamOpen, setIsLiveCamOpen] = useState<boolean>(false);
  const [facingMode, setFacingMode] = useState<'user' | 'environment'>('user');
  const videoPreviewRef = useRef<any>(null);
  const mediaStreamRef = useRef<MediaStream | null>(null);

  const stopLiveCamera = useCallback(() => {
    if (mediaStreamRef.current) {
      mediaStreamRef.current.getTracks().forEach((t) => t.stop());
      mediaStreamRef.current = null;
    }
    if (videoPreviewRef.current) {
      videoPreviewRef.current.srcObject = null;
    }
    setIsLiveCamOpen(false);
  }, []);

  const parseStoragePhoto = useCallback(
    (
      fileObj: any,
      folder: 'gallery/approved' | 'gallery/pending',
      status: 'APPROVED' | 'PENDING'
    ): ArenaPhotoItem => {
      const fullPath = `${folder}/${fileObj.name}`;
      const { data: urlObj } = supabase!.storage.from('submissions').getPublicUrl(fullPath);
      const parts = fileObj.name.replace(/\.[^/.]+$/, '').split('__');
      const code = safeDecodeLabel(parts[1] || '', 'SPEAK-ID');
      const name = safeDecodeLabel(parts[2] || '', 'Arena Competitor');
      const cap = safeDecodeLabel(parts[3] || '', 'VipeSpeak Arena Live Moment');
      return {
        id: fileObj.id || fullPath,
        storagePath: fullPath,
        status,
        tourTitle: 'VipeSpeak Arena Live Gallery',
        uploaderName: name,
        studentCode: code,
        caption: cap,
        imageUrl: urlObj?.publicUrl || '',
        createdAt: fileObj.created_at || new Date().toISOString(),
      };
    },
    []
  );

  const loadEventsAndPhotos = useCallback(async () => {
    setLoading(true);
    try {
      if (!supabase) return;

      const [tourRes, approvedRes, pendingRes] = await Promise.all([
        supabase.from('tournaments').select('*').order('created_at', { ascending: false }),
        supabase.storage.from('submissions').list('gallery/approved', {
          limit: 40,
          sortBy: { column: 'created_at', order: 'desc' },
        }),
        supabase.storage.from('submissions').list('gallery/pending', {
          limit: 40,
          sortBy: { column: 'created_at', order: 'desc' },
        }),
      ]);

      if (tourRes.data && tourRes.data.length > 0) {
        setTournaments(tourRes.data as TournamentItem[]);
        const pMap: Record<string, string> = {};
        tourRes.data.forEach((t: any) => {
          const { data: pUrl } = supabase!.storage.from('submissions').getPublicUrl(`posters/${t.id}.jpg`);
          if (pUrl?.publicUrl) pMap[t.id] = pUrl.publicUrl;
        });
        setCustomPosterMap(pMap);
      }

      const approvedCloud = (approvedRes.data || [])
        .filter((f) => f.name && !f.name.startsWith('.'))
        .map((f) => parseStoragePhoto(f, 'gallery/approved', 'APPROVED'));

      const pendingCloud = (pendingRes.data || [])
        .filter((f) => f.name && !f.name.startsWith('.'))
        .map((f) => parseStoragePhoto(f, 'gallery/pending', 'PENDING'));

      setApprovedPhotos(approvedCloud.length > 0 ? [...approvedCloud, ...INITIAL_DEMO_PHOTOS] : INITIAL_DEMO_PHOTOS);
      setPendingPhotos(pendingCloud);
    } finally {
      setLoading(false);
    }
  }, [parseStoragePhoto]);

  useEffect(() => {
    loadEventsAndPhotos();
    return () => {
      stopLiveCamera();
    };
  }, [loadEventsAndPhotos, stopLiveCamera]);

  const persistUploaderIdentity = (nameVal: string, codeVal: string) => {
    if (Platform.OS === 'web' && typeof window !== 'undefined') {
      window.localStorage.setItem('vipespeak_checkin_name', nameVal.trim());
      window.localStorage.setItem('vipespeak_checkin_code', codeVal.trim().toUpperCase());
    }
  };

  const processAndUploadSources = async (sources: (File | Blob)[]) => {
    if (!sources || sources.length === 0) return;
    if (Platform.OS !== 'web') return;

    const cleanCode = uploaderCode.trim().toUpperCase();
    const cleanName = uploaderName.trim();

    if (!cleanCode || !cleanName) {
      setStudioNotice(
        isVi
          ? '⚠️ Vui lòng nhập đầy đủ Họ tên và Mã số sinh viên (MSSV) trước khi chụp/tải ảnh!'
          : '⚠️ Please enter your Full Name and Student ID before capturing/uploading photos!'
      );
      return;
    }

    if (sources.length > 3) {
      setStudioNotice(
        isVi
          ? '⚠️ Để tránh quá tải, mỗi lần chỉ được tải lên tối đa 3 ảnh.'
          : '⚠️ Maximum 3 photos per upload batch.'
      );
      return;
    }

    persistUploaderIdentity(cleanName, cleanCode);

    const cleanCaption =
      photoCaption.trim() || (isVi ? 'Khoảnh khắc thi đấu tại VipeSpeak Arena' : 'VipeSpeak Arena Live Moment');
    const targetFolder = isModeratorUnlocked ? 'gallery/approved' : 'gallery/pending';
    const targetStatus: 'APPROVED' | 'PENDING' = isModeratorUnlocked ? 'APPROVED' : 'PENDING';

    setIsUploadingPhotos(true);
    setStudioNotice(
      isModeratorUnlocked
        ? isVi
          ? `⏳ Đang đăng trực tiếp ${sources.length} ảnh công khai (Quyền BTC/Giảng viên)...`
          : `⏳ Publishing ${sources.length} photo(s) directly to public gallery...`
        : isVi
        ? `⏳ Đang nén & gửi ${sources.length} ảnh vào hàng chờ kiểm duyệt của BTC...`
        : `⏳ Compressing & submitting ${sources.length} photo(s) for moderator approval...`
    );

    try {
      const newlyAdded: ArenaPhotoItem[] = [];

      for (let i = 0; i < sources.length; i++) {
        const { blob, dataUrl } = await compressImageSourceToBlob(sources[i], 1080, 0.82);

        let finalImageUrl = dataUrl;
        let storagePath = '';

        if (supabase) {
          const safeCode = toSafeStorageSlug(cleanCode, 20);
          const safeName = toSafeStorageSlug(cleanName, 36);
          const safeCap = toSafeStorageSlug(cleanCaption, 50);
          storagePath = `${targetFolder}/${Date.now()}_${i}__${safeCode}__${safeName}__${safeCap}.jpg`;

          const { data: upRes } = await supabase.storage.from('submissions').upload(storagePath, blob, {
            contentType: 'image/jpeg',
            upsert: true,
          });

          if (upRes) {
            const { data: pubObj } = supabase.storage.from('submissions').getPublicUrl(storagePath);
            if (pubObj?.publicUrl) finalImageUrl = pubObj.publicUrl;
          }
        }

        newlyAdded.push({
          id: `local-${Date.now()}-${i}`,
          storagePath,
          status: targetStatus,
          tourTitle: 'VipeSpeak Arena Live Gallery',
          uploaderName: cleanName,
          studentCode: cleanCode,
          caption: cleanCaption,
          imageUrl: finalImageUrl,
          createdAt: new Date().toISOString(),
        });
      }

      if (targetStatus === 'APPROVED') {
        setApprovedPhotos((prev) => [...newlyAdded, ...prev]);
        setStudioNotice(
          isVi
            ? `✅ Đã đăng công khai ${newlyAdded.length} ảnh lên Thư viện Sự kiện!`
            : `✅ Published ${newlyAdded.length} photo(s) to the public gallery!`
        );
      } else {
        setPendingPhotos((prev) => [...newlyAdded, ...prev]);
        setStudioNotice(
          isVi
            ? `✅ Đã chụp & gửi ${newlyAdded.length} ảnh! Ảnh của bạn đang hiển thị nhãn "CHỜ BTC DUYỆT" bên dưới.`
            : `✅ Uploaded ${newlyAdded.length} photo(s)! Your photo is tagged "PENDING APPROVAL" below.`
        );
      }

      setPhotoCaption('');
    } catch (err: any) {
      setStudioNotice(
        isVi
          ? `❌ Lỗi tải ảnh: ${err?.message || 'Vui lòng thử lại'}`
          : `❌ Photo upload error: ${err?.message || 'Please try again'}`
      );
    } finally {
      setIsUploadingPhotos(false);
    }
  };

  const handleFilesSelected = async (fileList: FileList | null) => {
    if (!fileList || fileList.length === 0) return;
    await processAndUploadSources(Array.from(fileList));
  };

  const openLiveCamera = async (targetFacing: 'user' | 'environment' = facingMode) => {
    if (!uploaderCode.trim() || !uploaderName.trim()) {
      setStudioNotice(
        isVi
          ? '⚠️ Vui lòng nhập đầy đủ Họ tên và Mã số sinh viên (MSSV) trước khi bật Camera!'
          : '⚠️ Please enter your Full Name and Student ID before opening the camera!'
      );
      return;
    }
    if (typeof navigator === 'undefined' || !navigator.mediaDevices?.getUserMedia) {
      cameraInputRef.current?.click();
      return;
    }

    try {
      stopLiveCamera();
      const stream = await navigator.mediaDevices.getUserMedia({
        video: { facingMode: { ideal: targetFacing }, width: { ideal: 1280 }, height: { ideal: 720 } },
        audio: false,
      });
      mediaStreamRef.current = stream;
      setFacingMode(targetFacing);
      setIsLiveCamOpen(true);
      setTimeout(() => {
        if (videoPreviewRef.current) {
          videoPreviewRef.current.srcObject = stream;
          videoPreviewRef.current.play?.().catch(() => {});
        }
      }, 80);
    } catch {
      setStudioNotice(
        isVi
          ? 'ℹ️ Trình duyệt chưa cấp quyền WebRTC — vui lòng bấm nút màu vàng "📱 CAM ĐIỆN THOẠI" bên cạnh!'
          : 'ℹ️ WebRTC camera permission denied — please tap the yellow "📱 MOBILE CAM" button next to it!'
      );
      cameraInputRef.current?.click();
    }
  };

  const captureFromLiveCamera = () => {
    const videoEl = videoPreviewRef.current;
    if (!videoEl) return;

    const canvas = document.createElement('canvas');
    const w = videoEl.videoWidth || 1080;
    const h = videoEl.videoHeight || 720;
    canvas.width = w;
    canvas.height = h;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    if (facingMode === 'user') {
      ctx.translate(w, 0);
      ctx.scale(-1, 1);
    }
    ctx.drawImage(videoEl, 0, 0, w, h);

    canvas.toBlob(
      async (blob) => {
        canvas.width = 0;
        canvas.height = 0;
        stopLiveCamera();
        if (!blob) return;
        await processAndUploadSources([blob]);
      },
      'image/jpeg',
      0.85
    );
  };

  const handleVerifyModeratorPin = async () => {
    if (!modPinInput.trim()) {
      setStudioNotice(
        isVi ? '⚠️ Vui lòng nhập mã PIN Giảng viên / BTC.' : '⚠️ Please enter the Instructor / Organizer PIN.'
      );
      return;
    }
    setIsVerifyingPin(true);
    try {
      const res = await fetch('/api/verify-moderator', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ pin: modPinInput.trim() }),
      });
      const data = await res.json();
      if (data?.success) {
        setIsModeratorUnlocked(true);
        setModPinInput('');
        setStudioNotice(
          isVi
            ? '🛡️ Đã xác thực thành công quyền Giảng viên / Ban Tổ Chức!'
            : '🛡️ Instructor / Organizer Moderator privileges unlocked!'
        );
      } else {
        setIsModeratorUnlocked(false);
        setStudioNotice(`❌ ${data?.message || (isVi ? 'Sai mã PIN kiểm duyệt.' : 'Invalid moderator PIN.')}`);
      }
    } catch {
      setStudioNotice(
        isVi ? '❌ Không thể kết nối máy chủ xác thực PIN.' : '❌ Unable to connect to PIN verification server.'
      );
    } finally {
      setIsVerifyingPin(false);
    }
  };

  const handlePosterPicked = async (fileList: FileList | null) => {
    if (!fileList || fileList.length === 0) return;
    try {
      const { blob, dataUrl } = await compressImageSourceToBlob(fileList[0], 1000, 0.85);
      setPosterBlob(blob);
      setPosterPreviewUrl(dataUrl);
      setStudioNotice(
        isVi ? '✔ Đã chọn ảnh Poster sự kiện sẵn sàng đăng.' : '✔ Event poster image selected and ready.'
      );
    } catch {
      setStudioNotice(isVi ? '⚠️ Không thể đọc ảnh Poster.' : '⚠️ Could not read poster image.');
    }
  };

  const handlePublishEventWithPoster = async () => {
    if (!isModeratorUnlocked) {
      setStudioNotice(
        isVi
          ? '🔒 Vui lòng xác thực Mã PIN Giảng viên / BTC để đăng sự kiện chính thức!'
          : '🔒 Please verify Instructor / Organizer PIN before publishing official events!'
      );
      return;
    }
    if (!eventTitleInput.trim()) {
      setStudioNotice(isVi ? '⚠️ Vui lòng nhập Tên sự kiện / Giải đấu!' : '⚠️ Please enter the Event / Tournament Title!');
      return;
    }
    if (!supabase) return;

    setIsPublishingEvent(true);
    setStudioNotice(
      isVi ? '⏳ Đang đăng sự kiện & lưu Poster lên hệ thống...' : '⏳ Publishing event & saving poster...'
    );
    try {
      const cleanTitle = eventTitleInput.trim();
      const { data: created, error } = await supabase
        .from('tournaments')
        .insert([
          {
            title: { vi: cleanTitle, en: `${cleanTitle} (${eventModeInput} • ${eventCefrInput})` },
            description: {
              vi: `Sự kiện khảo thí & thi đấu tiếng Anh chuẩn CEFR ${eventCefrInput} (${eventModeInput})`,
              en: `Official CEFR ${eventCefrInput} ${eventModeInput} speaking benchmark & tournament`,
            },
            mode: eventModeInput,
            cefr_level: eventCefrInput,
            venue_type: 'ONLINE',
            device_mode: 'SINGLE_DEVICE',
            status: 'LIVE',
            organizer_name: eventOrgInput.trim() || 'VipeSpeak Arena Organizers',
            currency: 'VND',
            platform_fee: 0,
            entry_fee_per_student: 0,
            platform_commission_percent: 0,
            start_at: new Date().toISOString(),
          },
        ])
        .select()
        .single();

      if (error) throw error;

      if (created) {
        if (posterBlob) {
          await supabase.storage.from('submissions').upload(`posters/${created.id}.jpg`, posterBlob, {
            contentType: 'image/jpeg',
            upsert: true,
          });
          if (posterPreviewUrl) {
            setCustomPosterMap((prev) => ({ ...prev, [created.id]: posterPreviewUrl }));
          }
        }
        setTournaments((prev) => [created as TournamentItem, ...prev]);
        setEventTitleInput('');
        setPosterBlob(null);
        setPosterPreviewUrl('');
        setStudioNotice(
          isVi
            ? `✅ Đã xuất bản sự kiện "${cleanTitle}" thành công!`
            : `✅ Event "${cleanTitle}" published successfully!`
        );
      }
    } catch (err: any) {
      setStudioNotice(
        isVi
          ? `❌ Lỗi đăng sự kiện: ${err?.message || 'Thử lại'}`
          : `❌ Failed to publish event: ${err?.message || 'Please retry'}`
      );
    } finally {
      setIsPublishingEvent(false);
    }
  };

  const handleApprovePhoto = async (photo: ArenaPhotoItem) => {
    if (!supabase) return;
    const itemKey = photo.storagePath || photo.id;
    setModeratingPath(itemKey);
    try {
      const safeCode = toSafeStorageSlug(photo.studentCode, 20);
      const safeName = toSafeStorageSlug(photo.uploaderName, 36);
      const safeCap = toSafeStorageSlug(photo.caption, 50);
      const newPath = `gallery/approved/${Date.now()}__${safeCode}__${safeName}__${safeCap}.jpg`;

      const imgRes = await fetch(photo.imageUrl);
      if (!imgRes.ok) throw new Error(isVi ? 'Không đọc được dữ liệu ảnh gốc' : 'Could not fetch original image');
      const imgBlob = await imgRes.blob();

      const { error: upErr } = await supabase.storage.from('submissions').upload(newPath, imgBlob, {
        contentType: 'image/jpeg',
        upsert: true,
      });
      if (upErr) throw upErr;

      if (photo.storagePath) {
        await supabase.storage.from('submissions').remove([photo.storagePath]);
      }

      const { data: urlObj } = supabase.storage.from('submissions').getPublicUrl(newPath);
      const approvedItem: ArenaPhotoItem = {
        ...photo,
        id: newPath,
        storagePath: newPath,
        status: 'APPROVED',
        imageUrl: urlObj?.publicUrl || photo.imageUrl,
      };

      setPendingPhotos((prev) => prev.filter((p) => (p.storagePath || p.id) !== itemKey));
      setApprovedPhotos((prev) => [approvedItem, ...prev]);
      setStudioNotice(
        isVi
          ? `✅ Đã duyệt hiển thị công khai ảnh của ${photo.uploaderName}!`
          : `✅ Approved photo by ${photo.uploaderName} for public display!`
      );
    } catch (err: any) {
      setStudioNotice(
        isVi
          ? `❌ Lỗi duyệt ảnh: ${err?.message || 'Thử lại'}`
          : `❌ Error approving photo: ${err?.message || 'Please retry'}`
      );
    } finally {
      setModeratingPath(null);
    }
  };

  const handleRejectDeletePhoto = async (photo: ArenaPhotoItem) => {
    if (!supabase) return;
    const itemKey = photo.storagePath || photo.id;
    setModeratingPath(itemKey);
    try {
      if (photo.storagePath) {
        await supabase.storage.from('submissions').remove([photo.storagePath]);
      }

      setPendingPhotos((prev) => prev.filter((p) => (p.storagePath || p.id) !== itemKey));
      setApprovedPhotos((prev) => prev.filter((p) => (p.storagePath || p.id) !== itemKey));
      setStudioNotice(isVi ? '🗑️ Đã xóa ảnh khỏi hệ thống!' : '🗑️ Photo deleted from gallery!');
    } catch (err: any) {
      setStudioNotice(
        isVi
          ? `❌ Lỗi xóa ảnh: ${err?.message || 'Thử lại'}`
          : `❌ Error deleting photo: ${err?.message || 'Please retry'}`
      );
    } finally {
      setModeratingPath(null);
    }
  };

  const filteredTournaments = tournaments.filter((t) => {
    const st = String(t.status || 'LIVE').toUpperCase();
    if (statusFilter !== 'ALL' && st !== statusFilter) return false;
    if (modeFilter !== 'ALL' && t.mode !== modeFilter) return false;
    return true;
  });

  const myPendingPhotos = uploaderCode.trim()
    ? pendingPhotos.filter((p) => p.studentCode === uploaderCode.trim().toUpperCase())
    : [];
  const visibleGalleryPhotos = [...myPendingPhotos, ...approvedPhotos];

  return (
    <View style={styles.container}>
      <View style={styles.innerMax}>
        <View style={styles.header}>
          <TouchableOpacity
            style={styles.backBtn}
            onPress={() => {
              stopLiveCamera();
              onBack();
            }}
          >
            <Text style={styles.backText}>{isVi ? '← TRANG CHỦ' : '← HOME'}</Text>
          </TouchableOpacity>
          <Text style={styles.headerTitle}>
            {isVi
              ? '📅 SỰ KIỆN GIẢI ĐẤU & THƯ VIỆN ẢNH THỰC ĐỊA'
              : '📅 TOURNAMENT EVENTS & LIVE PHOTO GALLERY'}
          </Text>
          <TouchableOpacity
            style={styles.uploadToggleBtn}
            onPress={() => {
              if (showStudioPanel) stopLiveCamera();
              setShowStudioPanel((v) => !v);
            }}
          >
            <Text style={styles.uploadToggleText}>
              {showStudioPanel
                ? isVi
                  ? '✕ Đóng Cổng Đăng'
                  : '✕ Close Studio'
                : isVi
                ? '📸 Đăng Ảnh / Quản Lý'
                : '📸 Upload / Manage'}
            </Text>
          </TouchableOpacity>
        </View>

        <ScrollView contentContainerStyle={{ paddingBottom: 60 }}>
          {showStudioPanel && (
            <View style={{ gap: 14, marginBottom: 16 }}>
              <View style={styles.modAuthBar}>
                <View style={{ flex: 1, minWidth: 220 }}>
                  <Text style={styles.modAuthTitle}>
                    🛡️{' '}
                    {isModeratorUnlocked
                      ? isVi
                        ? 'ĐÃ MỞ KHÓA QUYỀN GIẢNG VIÊN / BTC'
                        : 'INSTRUCTOR / ORGANIZER MODERATOR UNLOCKED'
                      : isVi
                      ? 'CHẾ ĐỘ THÍ SINH (ẢNH CHỜ DUYỆT)'
                      : 'PARTICIPANT MODE (PHOTOS QUEUED FOR APPROVAL)'}
                  </Text>
                  <Text style={styles.modAuthSub}>
                    {isModeratorUnlocked
                      ? isVi
                        ? 'Ảnh bạn đăng sẽ hiển thị công khai ngay. Bạn có thể duyệt hoặc xóa ảnh bên dưới.'
                        : 'Your uploaded photos appear publicly immediately. You can approve or remove queued photos below.'
                      : isVi
                      ? 'Nhập Họ tên + MSSV rồi bấm "BẬT CAMERA CHỤP NGAY" hoặc "CAM ĐIỆN THOẠI" để check-in trực tiếp.'
                      : 'Enter your Name + Student ID, then tap "OPEN LIVE CAMERA" or "MOBILE CAM" to check in.'}
                  </Text>
                </View>

                {isModeratorUnlocked ? (
                  <TouchableOpacity
                    style={styles.modLockBtn}
                    onPress={() => setIsModeratorUnlocked(false)}
                  >
                    <Text style={styles.modLockBtnText}>
                      {isVi ? '🔒 Khóa quyền BTC' : '🔒 Lock Moderator'}
                    </Text>
                  </TouchableOpacity>
                ) : (
                  <View style={{ flexDirection: 'row', gap: 8, alignItems: 'center' }}>
                    <TextInput
                      style={styles.modPinInput}
                      secureTextEntry
                      placeholder={isVi ? 'Nhập mã PIN Giáo viên / BTC...' : 'Enter Instructor / BTC PIN...'}
                      placeholderTextColor="#64748B"
                      value={modPinInput}
                      onChangeText={setModPinInput}
                      onSubmitEditing={handleVerifyModeratorPin}
                    />
                    <TouchableOpacity
                      style={styles.modVerifyBtn}
                      disabled={isVerifyingPin}
                      onPress={handleVerifyModeratorPin}
                    >
                      {isVerifyingPin ? (
                        <ActivityIndicator color="#020617" size="small" />
                      ) : (
                        <Text style={styles.modVerifyBtnText}>
                          {isVi ? '🔓 Xác Thực' : '🔓 Verify'}
                        </Text>
                      )}
                    </TouchableOpacity>
                  </View>
                )}
              </View>

              <View style={styles.studioGrid}>
                <View style={styles.studioCard}>
                  <Text style={[styles.studioTitle, { color: '#7DD3FC' }]}>
                    {isVi
                      ? '📸 1. Chụp Ảnh Qua Điện Thoại / Upload Ảnh Check-in'
                      : '📸 1. Capture or Upload Check-in Photos'}
                  </Text>
                  <View style={styles.twoColRow}>
                    <TextInput
                      style={[styles.input, { flex: 1, minWidth: 160 }]}
                      placeholder={isVi ? 'Họ và tên (*)' : 'Full Name (*)'}
                      placeholderTextColor="#64748B"
                      value={uploaderName}
                      onChangeText={setUploaderName}
                    />
                    <TextInput
                      style={[styles.input, { flex: 1, minWidth: 130 }]}
                      placeholder={isVi ? 'MSSV / SPEAK-ID (*)' : 'Student ID / SPEAK-ID (*)'}
                      placeholderTextColor="#64748B"
                      autoCapitalize="characters"
                      value={uploaderCode}
                      onChangeText={setUploaderCode}
                    />
                  </View>

                  <TextInput
                    style={styles.input}
                    placeholder={
                      isVi
                        ? 'Chú thích ảnh (VD: Check-in vòng bảng Debate B2)...'
                        : 'Photo caption (e.g., Debate B2 group stage check-in)...'
                    }
                    placeholderTextColor="#64748B"
                    value={photoCaption}
                    onChangeText={setPhotoCaption}
                  />

                  {Platform.OS === 'web' && (
                    // @ts-ignore
                    <input
                      ref={galleryInputRef}
                      type="file"
                      accept="image/*"
                      multiple
                      style={{ position: 'absolute', width: 1, height: 1, opacity: 0, pointerEvents: 'none' }}
                      onChange={(e: any) => {
                        handleFilesSelected(e.target.files);
                        e.target.value = '';
                      }}
                    />
                  )}

                  {Platform.OS === 'web' && isLiveCamOpen && (
                    <View style={styles.liveCamBox}>
                      {/* @ts-ignore */}
                      <video
                        ref={videoPreviewRef}
                        autoPlay
                        playsInline
                        muted
                        style={{
                          width: '100%',
                          maxHeight: 280,
                          borderRadius: 10,
                          backgroundColor: '#020617',
                          objectFit: 'cover',
                          transform: facingMode === 'user' ? 'scaleX(-1)' : 'none',
                        }}
                      />
                      <View style={styles.cameraActionsRow}>
                        <TouchableOpacity
                          style={[styles.cameraBtn, { backgroundColor: '#10B981' }]}
                          onPress={captureFromLiveCamera}
                        >
                          <Text style={styles.cameraBtnText}>
                            {isVi ? '📸 CHỤP & GỬI NGAY' : '📸 CAPTURE & SUBMIT'}
                          </Text>
                        </TouchableOpacity>
                        <TouchableOpacity
                          style={[styles.galleryPickBtn, { backgroundColor: '#38BDF8' }]}
                          onPress={() => openLiveCamera(facingMode === 'user' ? 'environment' : 'user')}
                        >
                          <Text style={styles.galleryPickText}>
                            {isVi ? '🔄 ĐỔI CAM TRƯỚC/SAU' : '🔄 FLIP CAMERA'}
                          </Text>
                        </TouchableOpacity>
                        <TouchableOpacity
                          style={[styles.rejectBtn, { paddingVertical: 11, paddingHorizontal: 12 }]}
                          onPress={stopLiveCamera}
                        >
                          <Text style={styles.rejectBtnText}>{isVi ? '✕ Đóng' : '✕ Close'}</Text>
                        </TouchableOpacity>
                      </View>
                    </View>
                  )}

                  <View style={styles.cameraActionsRow}>
                    <TouchableOpacity
                      style={styles.cameraBtn}
                      disabled={isUploadingPhotos}
                      onPress={() => openLiveCamera('user')}
                    >
                      <Text style={styles.cameraBtnText}>
                        {isVi ? '📷 BẬT CAMERA CHỤP NGAY' : '📷 OPEN LIVE CAMERA'}
                      </Text>
                    </TouchableOpacity>

                    {Platform.OS === 'web' && (
                      // @ts-ignore
                      <label
                        style={{
                          flex: 1,
                          minWidth: 140,
                          backgroundColor: '#F59E0B',
                          paddingTop: 11,
                          paddingBottom: 11,
                          borderRadius: 10,
                          textAlign: 'center',
                          color: '#020617',
                          fontSize: 11.5,
                          fontWeight: 900,
                          cursor: 'pointer',
                          display: 'flex',
                          alignItems: 'center',
                          justifyContent: 'center',
                          position: 'relative',
                        }}
                      >
                        {isVi ? '📱 CAM ĐIỆN THOẠI' : '📱 MOBILE CAM'}
                        <input
                          ref={cameraInputRef}
                          type="file"
                          accept="image/*"
                          capture="user"
                          style={{ position: 'absolute', width: 1, height: 1, opacity: 0 }}
                          onChange={(e: any) => {
                            handleFilesSelected(e.target.files);
                            e.target.value = '';
                          }}
                        />
                      </label>
                    )}

                    <TouchableOpacity
                      style={styles.galleryPickBtn}
                      disabled={isUploadingPhotos}
                      onPress={() => galleryInputRef.current?.click()}
                    >
                      <Text style={styles.galleryPickText}>
                        {isVi ? '🖼️ CHỌN ẢNH CÓ SẴN' : '🖼️ CHOOSE FROM GALLERY'}
                      </Text>
                    </TouchableOpacity>
                  </View>

                  {isUploadingPhotos && <ActivityIndicator color="#10B981" style={{ marginTop: 6 }} />}
                </View>

                {isModeratorUnlocked && (
                  <View style={styles.studioCard}>
                    <Text style={styles.studioTitle}>
                      {isVi
                        ? '🏆 2. Đăng Sự Kiện Giải Đấu & Poster (BTC / Giáo Viên)'
                        : '🏆 2. Publish Tournament Event & Poster (Moderator)'}
                    </Text>
                    <TextInput
                      style={styles.input}
                      placeholder={
                        isVi
                          ? 'Tên sự kiện / Kỳ thi (VD: Chung kết Tranh biện B2)...'
                          : 'Event / Exam Title (e.g., B2 Debate Finals)...'
                      }
                      placeholderTextColor="#64748B"
                      value={eventTitleInput}
                      onChangeText={setEventTitleInput}
                    />
                    <TextInput
                      style={styles.input}
                      placeholder={
                        isVi ? 'Đơn vị tổ chức / Giáo viên phụ trách...' : 'Organizer / Lead Instructor...'
                      }
                      placeholderTextColor="#64748B"
                      value={eventOrgInput}
                      onChangeText={setEventOrgInput}
                    />

                    <View style={styles.filterRow}>
                      {(['SOLO', 'RELAY', 'ROLEPLAY', 'DEBATE'] as const).map((m) => (
                        <TouchableOpacity
                          key={m}
                          style={[styles.chipSmall, eventModeInput === m && styles.chipActive]}
                          onPress={() => setEventModeInput(m)}
                        >
                          <Text style={[styles.chipText, eventModeInput === m && styles.chipTextActive]}>{m}</Text>
                        </TouchableOpacity>
                      ))}
                      {['A2', 'B1', 'B2', 'C1'].map((lvl) => (
                        <TouchableOpacity
                          key={lvl}
                          style={[styles.chipSmall, eventCefrInput === lvl && styles.chipActiveSky]}
                          onPress={() => setEventCefrInput(lvl)}
                        >
                          <Text style={[styles.chipText, eventCefrInput === lvl && styles.chipTextActive]}>{lvl}</Text>
                        </TouchableOpacity>
                      ))}
                    </View>

                    {Platform.OS === 'web' && (
                      // @ts-ignore
                      <input
                        ref={posterInputRef}
                        type="file"
                        accept="image/*"
                        style={{ display: 'none' }}
                        onChange={(e: any) => handlePosterPicked(e.target.files)}
                      />
                    )}

                    <TouchableOpacity
                      style={styles.posterPickBox}
                      onPress={() => posterInputRef.current?.click()}
                    >
                      <Text style={styles.posterPickText}>
                        {posterPreviewUrl
                          ? isVi
                            ? '✅ Đã chọn ảnh Poster sự kiện (Bấm để đổi)'
                            : '✅ Event poster selected (Tap to change)'
                          : isVi
                          ? '🖼️ Chọn ảnh Poster sự kiện (JPG/PNG)'
                          : '🖼️ Select Event Poster Image (JPG/PNG)'}
                      </Text>
                    </TouchableOpacity>

                    <TouchableOpacity
                      style={styles.publishEventBtn}
                      disabled={isPublishingEvent}
                      onPress={handlePublishEventWithPoster}
                    >
                      {isPublishingEvent ? (
                        <ActivityIndicator color="#020617" />
                      ) : (
                        <Text style={styles.publishEventBtnText}>
                          {isVi ? '🚀 ĐĂNG SỰ KIỆN & LƯU POSTER' : '🚀 PUBLISH EVENT & SAVE POSTER'}
                        </Text>
                      )}
                    </TouchableOpacity>
                  </View>
                )}
              </View>

              {isModeratorUnlocked && (
                <View style={styles.pendingQueueBox}>
                  <Text style={styles.pendingQueueTitle}>
                    {isVi
                      ? `⏳ HÀNG CHỜ KIỂM DUYỆT ẢNH THÍ SINH (${pendingPhotos.length})`
                      : `⏳ PARTICIPANT PHOTO APPROVAL QUEUE (${pendingPhotos.length})`}
                  </Text>
                  {pendingPhotos.length === 0 ? (
                    <Text style={styles.pendingEmpty}>
                      {isVi ? 'Không có ảnh nào đang chờ duyệt.' : 'No photos currently awaiting approval.'}
                    </Text>
                  ) : (
                    <View style={styles.photoGrid}>
                      {pendingPhotos.map((p) => {
                        const itemKey = p.storagePath || p.id;
                        return (
                          <View key={itemKey} style={styles.pendingCard}>
                            {Platform.OS === 'web' && (
                              // @ts-ignore
                              <img
                                src={p.imageUrl}
                                alt={p.caption}
                                style={{ width: '100%', height: 135, objectFit: 'cover' }}
                              />
                            )}
                            <View style={{ padding: 10, gap: 6 }}>
                              <Text style={styles.photoUploader}>
                                🪪 {p.uploaderName} ({p.studentCode})
                              </Text>
                              <Text style={styles.photoCaption} numberOfLines={2}>
                                {p.caption}
                              </Text>
                              <View style={{ flexDirection: 'row', gap: 6, marginTop: 4 }}>
                                <TouchableOpacity
                                  style={styles.approveBtn}
                                  disabled={moderatingPath === itemKey}
                                  onPress={() => handleApprovePhoto(p)}
                                >
                                  <Text style={styles.approveBtnText}>
                                    {isVi ? '✅ Duyệt' : '✅ Approve'}
                                  </Text>
                                </TouchableOpacity>
                                <TouchableOpacity
                                  style={styles.rejectBtn}
                                  disabled={moderatingPath === itemKey}
                                  onPress={() => handleRejectDeletePhoto(p)}
                                >
                                  <Text style={styles.rejectBtnText}>
                                    {isVi ? '🗑️ Xóa' : '🗑️ Delete'}
                                  </Text>
                                </TouchableOpacity>
                              </View>
                            </View>
                          </View>
                        );
                      })}
                    </View>
                  )}
                </View>
              )}
            </View>
          )}

          {!!studioNotice && (
            <View style={styles.noticeBanner}>
              <Text style={styles.noticeText}>{studioNotice}</Text>
            </View>
          )}

          <View style={styles.filterCard}>
            <View style={styles.filterRow}>
              {(
                [
                  { key: 'ALL', labelVi: 'Tất cả sự kiện', labelEn: 'All Events' },
                  { key: 'LIVE', labelVi: '🔴 Đang diễn ra', labelEn: '🔴 Live Now' },
                  { key: 'UPCOMING', labelVi: '📅 Sắp tới', labelEn: '📅 Upcoming' },
                  { key: 'ENDED', labelVi: '✅ Đã kết thúc', labelEn: '✅ Ended' },
                ] as const
              ).map((st) => (
                <TouchableOpacity
                  key={st.key}
                  style={[styles.chip, statusFilter === st.key && styles.chipActive]}
                  onPress={() => setStatusFilter(st.key)}
                >
                  <Text style={[styles.chipText, statusFilter === st.key && styles.chipTextActive]}>
                    {isVi ? st.labelVi : st.labelEn}
                  </Text>
                </TouchableOpacity>
              ))}
            </View>

            <View style={styles.filterRow}>
              {(['ALL', 'SOLO', 'RELAY', 'ROLEPLAY', 'DEBATE'] as const).map((m) => (
                <TouchableOpacity
                  key={m}
                  style={[styles.chipSmall, modeFilter === m && styles.chipActiveSky]}
                  onPress={() => setModeFilter(m)}
                >
                  <Text style={[styles.chipText, modeFilter === m && styles.chipTextActive]}>{m}</Text>
                </TouchableOpacity>
              ))}
            </View>
          </View>

          <Text style={styles.sectionHeading}>
            {isVi
              ? `🏆 CÁC SỰ KIỆN & GIẢI ĐẤU ĐANG MỞ (${filteredTournaments.length})`
              : `🏆 ACTIVE TOURNAMENTS & EVENTS (${filteredTournaments.length})`}
          </Text>

          {loading ? (
            <ActivityIndicator size="large" color="#10B981" style={{ marginVertical: 20 }} />
          ) : (
            <View style={styles.tourGrid}>
              {filteredTournaments.map((tourney) => {
                const st = String(tourney.status || 'LIVE').toUpperCase();
                const fallbackPoster = DEFAULT_POSTERS[tourney.mode] || DEFAULT_POSTERS.SOLO;
                const posterUri = customPosterMap[tourney.id] || fallbackPoster;
                const titleText = getBilingualText(tourney.title, lang);

                return (
                  <View key={tourney.id} style={styles.tourCard}>
                    <View style={styles.posterWrap}>
                      {Platform.OS === 'web' && (
                        // @ts-ignore
                        <img
                          src={posterUri}
                          alt={titleText}
                          onError={(e: any) => {
                            e.currentTarget.src = fallbackPoster;
                          }}
                          style={{ width: '100%', height: 150, objectFit: 'cover' }}
                        />
                      )}
                      <View
                        style={[
                          styles.statusBadge,
                          st === 'LIVE'
                            ? { backgroundColor: '#10B981' }
                            : st === 'ENDED'
                            ? { backgroundColor: '#475569' }
                            : { backgroundColor: '#F43F5E' },
                        ]}
                      >
                        <Text style={styles.statusBadgeText}>
                          {st === 'LIVE'
                            ? isVi
                              ? '🔴 ĐANG DIỄN RA'
                              : '🔴 LIVE'
                            : st === 'ENDED'
                            ? isVi
                              ? 'KẾT THÚC'
                              : 'ENDED'
                            : isVi
                            ? '📅 SẮP TỚI'
                            : '📅 UPCOMING'}
                        </Text>
                      </View>
                    </View>

                    <View style={styles.tourBody}>
                      <Text style={styles.tourTitle}>{titleText}</Text>

                      <View style={styles.divRow}>
                        <Text style={styles.divPill}>{tourney.mode}</Text>
                        <Text style={styles.divPill}>CEFR {tourney.cefr_level}</Text>
                        <Text style={styles.divPill}>
                          {tourney.venue_type === 'ONLINE' ? '🌐 Online' : '🏟️ Offline'}
                        </Text>
                      </View>

                      <Text style={styles.tourMeta}>🏛️ {tourney.organizer_name}</Text>

                      <TouchableOpacity
                        style={styles.joinTourBtn}
                        onPress={() => {
                          stopLiveCamera();
                          onEnterTournamentStage(tourney);
                        }}
                      >
                        <Text style={styles.joinTourBtnText}>
                          {isVi ? '⚔️ VÀO THI ĐẤU NGAY ➔' : '⚔️ ENTER STAGE NOW ➔'}
                        </Text>
                      </TouchableOpacity>
                    </View>
                  </View>
                );
              })}
            </View>
          )}

          <View style={styles.galleryContainer}>
            <View style={styles.galleryTopBar}>
              <View>
                <Text style={styles.galleryTitle}>
                  {isVi
                    ? `📷 THƯ VIỆN HÌNH ẢNH CHECK-IN & KHOẢNH KHẮC ĐẤU TRƯỜNG (${visibleGalleryPhotos.length})`
                    : `📷 CHECK-IN PHOTO GALLERY & ARENA MOMENTS (${visibleGalleryPhotos.length})`}
                </Text>
                <Text style={styles.gallerySub}>
                  {isVi
                    ? 'Ảnh công khai đã qua kiểm duyệt của BTC & Giáo viên • Bấm vào ảnh để phóng to'
                    : 'Moderator-approved public snapshots • Tap any photo to enlarge'}
                </Text>
              </View>
              <TouchableOpacity
                style={styles.quickCameraChip}
                onPress={() => setShowStudioPanel(true)}
              >
                <Text style={styles.quickCameraChipText}>
                  {isVi ? '📸 Gửi Ảnh Check-in' : '📸 Submit Check-in Photo'}
                </Text>
              </TouchableOpacity>
            </View>

            <View style={styles.photoGrid}>
              {visibleGalleryPhotos.map((p) => (
                <View key={p.id} style={styles.photoCard}>
                  <TouchableOpacity onPress={() => setLightboxPhoto(p)}>
                    <View style={{ position: 'relative' }}>
                      {Platform.OS === 'web' && (
                        // @ts-ignore
                        <img
                          src={p.imageUrl}
                          alt={p.caption}
                          style={{ width: '100%', height: 145, objectFit: 'cover' }}
                        />
                      )}
                      {p.status === 'PENDING' && (
                        <View style={styles.pendingOverlayTag}>
                          <Text style={styles.pendingOverlayText}>
                            {isVi ? '⏳ CHỜ BTC DUYỆT' : '⏳ PENDING APPROVAL'}
                          </Text>
                        </View>
                      )}
                    </View>
                    <View style={styles.photoMetaBox}>
                      <Text style={styles.photoUploader} numberOfLines={1}>
                        🪪 {p.uploaderName} ({p.studentCode})
                      </Text>
                      <Text style={styles.photoCaption} numberOfLines={2}>
                        {p.caption}
                      </Text>
                    </View>
                  </TouchableOpacity>

                  {isModeratorUnlocked && p.storagePath && (
                    <TouchableOpacity
                      style={styles.modDeleteStrip}
                      onPress={() => handleRejectDeletePhoto(p)}
                    >
                      <Text style={styles.modDeleteStripText}>
                        {isVi ? '🗑️ Xóa ảnh này (BTC)' : '🗑️ Remove Photo (Moderator)'}
                      </Text>
                    </TouchableOpacity>
                  )}
                </View>
              ))}
            </View>
          </View>
        </ScrollView>

        {lightboxPhoto && Platform.OS === 'web' && (
          <View style={styles.lightboxOverlay}>
            <View style={styles.lightboxBox}>
              <View style={styles.lightboxHeader}>
                <Text style={styles.lightboxTitle}>
                  🪪 {lightboxPhoto.uploaderName} ({lightboxPhoto.studentCode})
                </Text>
                <TouchableOpacity onPress={() => setLightboxPhoto(null)}>
                  <Text style={styles.lightboxClose}>{isVi ? '✕ Đóng' : '✕ Close'}</Text>
                </TouchableOpacity>
              </View>
              {/* @ts-ignore */}
              <img
                src={lightboxPhoto.imageUrl}
                alt={lightboxPhoto.caption}
                style={{
                  maxWidth: '100%',
                  maxHeight: '68vh',
                  borderRadius: 12,
                  objectFit: 'contain',
                  backgroundColor: '#020617',
                }}
              />
              <Text style={styles.lightboxCaption}>{lightboxPhoto.caption}</Text>
            </View>
          </View>
        )}
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: '#0B1120', padding: 16 },
  innerMax: { maxWidth: 1180, width: '100%', alignSelf: 'center', flex: 1 },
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
  uploadToggleBtn: {
    backgroundColor: '#10B981',
    paddingHorizontal: 12,
    paddingVertical: 8,
    borderRadius: 8,
  },
  uploadToggleText: { color: '#020617', fontSize: 11.5, fontWeight: '900' },

  modAuthBar: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    justifyContent: 'space-between',
    alignItems: 'center',
    gap: 10,
    backgroundColor: '#111827',
    borderWidth: 1,
    borderColor: 'rgba(245,158,11,0.45)',
    borderRadius: 14,
    padding: 14,
  },
  modAuthTitle: { color: '#FCD34D', fontSize: 12.5, fontWeight: '900' },
  modAuthSub: { color: '#94A3B8', fontSize: 11.5, marginTop: 2 },
  modPinInput: {
    minWidth: 185,
    backgroundColor: '#0B1120',
    borderWidth: 1,
    borderColor: 'rgba(245,158,11,0.5)',
    borderRadius: 9,
    paddingHorizontal: 12,
    paddingVertical: 8,
    color: '#FFFFFF',
    fontSize: 12.5,
  },
  modVerifyBtn: {
    backgroundColor: '#F59E0B',
    paddingHorizontal: 13,
    paddingVertical: 9,
    borderRadius: 9,
  },
  modVerifyBtnText: { color: '#020617', fontSize: 12, fontWeight: '900' },
  modLockBtn: {
    backgroundColor: 'rgba(244,63,94,0.18)',
    borderWidth: 1,
    borderColor: '#F43F5E',
    paddingHorizontal: 12,
    paddingVertical: 8,
    borderRadius: 9,
  },
  modLockBtnText: { color: '#FDA4AF', fontSize: 11.5, fontWeight: '800' },

  studioGrid: { flexDirection: 'row', flexWrap: 'wrap', gap: 14 },
  studioCard: {
    flexGrow: 1,
    flexBasis: 360,
    backgroundColor: '#111827',
    borderWidth: 1.5,
    borderColor: 'rgba(16,185,129,0.45)',
    borderRadius: 16,
    padding: 16,
    gap: 10,
  },
  studioTitle: { color: '#6EE7B7', fontSize: 14, fontWeight: '900' },
  twoColRow: { flexDirection: 'row', flexWrap: 'wrap', gap: 8 },
  input: {
    backgroundColor: '#0B1120',
    borderWidth: 1,
    borderColor: 'rgba(255,255,255,0.15)',
    borderRadius: 10,
    paddingHorizontal: 12,
    paddingVertical: 9,
    color: '#FFFFFF',
    fontSize: 12.5,
  },
  posterPickBox: {
    borderWidth: 1.5,
    borderStyle: 'dashed',
    borderColor: 'rgba(56,189,248,0.5)',
    backgroundColor: '#0B1120',
    borderRadius: 10,
    paddingVertical: 11,
    paddingHorizontal: 12,
    alignItems: 'center',
  },
  posterPickText: { color: '#7DD3FC', fontSize: 12, fontWeight: '700' },
  publishEventBtn: {
    backgroundColor: '#10B981',
    paddingVertical: 11,
    borderRadius: 10,
    alignItems: 'center',
  },
  publishEventBtnText: { color: '#020617', fontSize: 12, fontWeight: '900' },

  liveCamBox: {
    backgroundColor: '#020617',
    borderWidth: 1.5,
    borderColor: '#38BDF8',
    borderRadius: 12,
    padding: 10,
    gap: 8,
  },
  cameraActionsRow: { flexDirection: 'row', flexWrap: 'wrap', gap: 8, marginTop: 2 },
  cameraBtn: {
    flex: 1,
    minWidth: 140,
    backgroundColor: '#38BDF8',
    paddingVertical: 11,
    borderRadius: 10,
    alignItems: 'center',
  },
  cameraBtnText: { color: '#020617', fontSize: 11.5, fontWeight: '900' },
  galleryPickBtn: {
    flex: 1,
    minWidth: 140,
    backgroundColor: '#10B981',
    paddingVertical: 11,
    borderRadius: 10,
    alignItems: 'center',
  },
  galleryPickText: { color: '#020617', fontSize: 11.5, fontWeight: '900' },

  pendingQueueBox: {
    backgroundColor: '#111827',
    borderWidth: 1.5,
    borderColor: 'rgba(245,158,11,0.5)',
    borderRadius: 16,
    padding: 16,
    gap: 12,
  },
  pendingQueueTitle: { color: '#FCD34D', fontSize: 14, fontWeight: '900' },
  pendingEmpty: { color: '#94A3B8', fontSize: 12 },
  pendingCard: {
    flexGrow: 1,
    flexBasis: 210,
    backgroundColor: '#0B1120',
    borderWidth: 1,
    borderColor: 'rgba(245,158,11,0.4)',
    borderRadius: 12,
    overflow: 'hidden',
  },
  approveBtn: {
    flex: 1,
    backgroundColor: '#10B981',
    paddingVertical: 7,
    borderRadius: 7,
    alignItems: 'center',
  },
  approveBtnText: { color: '#020617', fontSize: 11, fontWeight: '900' },
  rejectBtn: {
    flex: 1,
    backgroundColor: 'rgba(244,63,94,0.2)',
    borderWidth: 1,
    borderColor: '#F43F5E',
    paddingVertical: 7,
    borderRadius: 7,
    alignItems: 'center',
  },
  rejectBtnText: { color: '#FDA4AF', fontSize: 11, fontWeight: '800' },

  noticeBanner: {
    backgroundColor: 'rgba(16,185,129,0.15)',
    borderWidth: 1,
    borderColor: 'rgba(16,185,129,0.45)',
    borderRadius: 10,
    padding: 10,
    marginBottom: 14,
  },
  noticeText: { color: '#6EE7B7', fontSize: 12, fontWeight: '700', textAlign: 'center' },

  filterCard: {
    backgroundColor: '#111827',
    borderWidth: 1,
    borderColor: 'rgba(255,255,255,0.08)',
    borderRadius: 14,
    padding: 12,
    gap: 8,
    marginBottom: 16,
  },
  filterRow: { flexDirection: 'row', flexWrap: 'wrap', gap: 6 },
  chip: {
    backgroundColor: '#0B1120',
    paddingHorizontal: 12,
    paddingVertical: 7,
    borderRadius: 10,
    borderWidth: 1,
    borderColor: 'rgba(255,255,255,0.1)',
  },
  chipSmall: {
    backgroundColor: '#0B1120',
    paddingHorizontal: 10,
    paddingVertical: 6,
    borderRadius: 8,
    borderWidth: 1,
    borderColor: 'rgba(255,255,255,0.1)',
  },
  chipActive: { backgroundColor: '#10B981', borderColor: '#10B981' },
  chipActiveSky: { backgroundColor: '#38BDF8', borderColor: '#38BDF8' },
  chipText: { color: '#94A3B8', fontSize: 11, fontWeight: '700' },
  chipTextActive: { color: '#020617', fontWeight: '900' },

  sectionHeading: { color: '#FFFFFF', fontSize: 15, fontWeight: '900', marginBottom: 12 },
  tourGrid: { flexDirection: 'row', flexWrap: 'wrap', gap: 14, marginBottom: 24 },
  tourCard: {
    flexGrow: 1,
    flexBasis: 270,
    backgroundColor: '#111827',
    borderWidth: 1,
    borderColor: 'rgba(255,255,255,0.1)',
    borderRadius: 16,
    overflow: 'hidden',
  },
  posterWrap: { position: 'relative', width: '100%', height: 150, backgroundColor: '#020617' },
  statusBadge: {
    position: 'absolute',
    top: 10,
    right: 10,
    paddingHorizontal: 9,
    paddingVertical: 4,
    borderRadius: 8,
  },
  statusBadgeText: { color: '#FFFFFF', fontSize: 10, fontWeight: '900' },
  tourBody: { padding: 14, gap: 8 },
  tourTitle: { color: '#FFFFFF', fontSize: 14.5, fontWeight: '900', lineHeight: 20 },
  divRow: { flexDirection: 'row', flexWrap: 'wrap', gap: 6 },
  divPill: {
    backgroundColor: '#0B1120',
    borderWidth: 1,
    borderColor: 'rgba(56,189,248,0.35)',
    color: '#7DD3FC',
    fontSize: 10.5,
    fontWeight: '800',
    paddingHorizontal: 8,
    paddingVertical: 3,
    borderRadius: 6,
  },
  tourMeta: { color: '#94A3B8', fontSize: 11.5 },
  joinTourBtn: {
    backgroundColor: '#10B981',
    paddingVertical: 10,
    borderRadius: 10,
    alignItems: 'center',
    marginTop: 4,
  },
  joinTourBtnText: { color: '#020617', fontSize: 12, fontWeight: '900' },

  galleryContainer: {
    backgroundColor: '#111827',
    borderWidth: 1,
    borderColor: 'rgba(255,255,255,0.1)',
    borderRadius: 18,
    padding: 18,
  },
  galleryTopBar: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    justifyContent: 'space-between',
    alignItems: 'center',
    gap: 10,
    marginBottom: 14,
  },
  galleryTitle: { color: '#FFFFFF', fontSize: 15, fontWeight: '900' },
  gallerySub: { color: '#94A3B8', fontSize: 12, marginTop: 2 },
  quickCameraChip: {
    backgroundColor: 'rgba(56,189,248,0.15)',
    borderWidth: 1,
    borderColor: 'rgba(56,189,248,0.45)',
    paddingHorizontal: 12,
    paddingVertical: 8,
    borderRadius: 10,
  },
  quickCameraChipText: { color: '#7DD3FC', fontSize: 12, fontWeight: '800' },

  photoGrid: { flexDirection: 'row', flexWrap: 'wrap', gap: 12 },
  photoCard: {
    flexGrow: 1,
    flexBasis: 220,
    backgroundColor: '#0B1120',
    borderWidth: 1,
    borderColor: 'rgba(255,255,255,0.1)',
    borderRadius: 12,
    overflow: 'hidden',
  },
  pendingOverlayTag: {
    position: 'absolute',
    top: 8,
    left: 8,
    backgroundColor: 'rgba(245,158,11,0.92)',
    paddingHorizontal: 8,
    paddingVertical: 3,
    borderRadius: 6,
  },
  pendingOverlayText: { color: '#020617', fontSize: 10, fontWeight: '900' },
  photoMetaBox: { padding: 10, gap: 3 },
  photoUploader: { color: '#6EE7B7', fontSize: 11, fontWeight: '800' },
  photoCaption: { color: '#E2E8F0', fontSize: 11.5, lineHeight: 16 },
  modDeleteStrip: {
    backgroundColor: 'rgba(244,63,94,0.18)',
    borderTopWidth: 1,
    borderTopColor: 'rgba(244,63,94,0.35)',
    paddingVertical: 6,
    alignItems: 'center',
  },
  modDeleteStripText: { color: '#FDA4AF', fontSize: 10.5, fontWeight: '800' },

  lightboxOverlay: {
    position: 'fixed' as any,
    top: 0,
    left: 0,
    right: 0,
    bottom: 0,
    backgroundColor: 'rgba(2, 6, 23, 0.92)',
    zIndex: 9999,
    alignItems: 'center',
    justifyContent: 'center',
    padding: 16,
  },
  lightboxBox: {
    backgroundColor: '#111827',
    borderWidth: 1.5,
    borderColor: '#38BDF8',
    borderRadius: 16,
    padding: 16,
    maxWidth: 820,
    width: '100%',
    gap: 10,
    alignItems: 'center',
  },
  lightboxHeader: {
    width: '100%',
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  lightboxTitle: { color: '#7DD3FC', fontSize: 13, fontWeight: '900' },
  lightboxClose: {
    backgroundColor: '#F43F5E',
    color: '#FFFFFF',
    fontSize: 12,
    fontWeight: '800',
    paddingHorizontal: 10,
    paddingVertical: 5,
    borderRadius: 8,
  },
  lightboxCaption: { color: '#F8FAFC', fontSize: 13, fontWeight: '700', textAlign: 'center' },
});
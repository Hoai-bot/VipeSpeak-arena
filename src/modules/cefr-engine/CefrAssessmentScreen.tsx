// E:\DuAnAI\VipeSpeak-arena\src\modules\cefr-engine\CefrAssessmentScreen.tsx
import React, { useState, useRef, useEffect } from 'react';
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

interface Props {
  onBack: () => void;
  onCompletedNavigateProfile?: (studentCode: string) => void;
}

export type AgeCohort = 'MIDDLE_SCHOOL' | 'HIGH_SCHOOL' | 'UNIVERSITY_ADULT';

interface AssessmentPart {
  partNumber: 1 | 2 | 3 | 4 | 5;
  title: string;
  subtitle: string;
  stationType: 'STATION_1' | 'STATION_2' | 'STATION_4';
  targetLevel: string;
  promptEn: string;
  guideVi: string;
}

interface PhonemeErrorItem {
  word: string;
  expectedIpa: string;
  actualSound?: string;
  issueType?: string;
  reasonVi: string;
}

interface PhonemeAuditData {
  phonemeAccuracyScore?: number;
  ipaFeedbackSummary?: string;
  phonemeErrors?: PhonemeErrorItem[];
}

const AGE_COHORT_CONFIG: Record<
  AgeCohort,
  {
    id: AgeCohort;
    badge: string;
    label: string;
    cefrRange: string;
    desc: string;
    previewParts: { title: string; subtitle: string }[];
  }
> = {
  MIDDLE_SCHOOL: {
    id: 'MIDDLE_SCHOOL',
    badge: '🎒 THCS (11–15 tuổi)',
    label: 'Học sinh Cấp 2',
    cefrRange: 'Pre-A1 – B1',
    desc: 'Lộ trình 5 bước nhẹ nhàng gắn với trường lớp, gia đình, kể chuyện cuối tuần và giao tiếp quen thuộc.',
    previewParts: [
      { title: 'STAGE 1: PHONETIC READ-ALOUD (A1)', subtitle: 'Đọc câu ngắn 10–14 từ kiểm tra độ rõ âm tiết & âm cuối' },
      { title: 'STAGE 2: RAPID-FIRE Q&A (A1)', subtitle: 'Phản xạ nhanh câu hỏi quen thuộc về bản thân & trường lớp' },
      { title: 'STAGE 3: STORYTELLING & PAST TENSES (A1–A2)', subtitle: 'Kể lại một kỷ niệm vui hoặc hoạt động cuối tuần đã qua' },
      { title: 'STAGE 4: EVERYDAY SITUATION (A1–A2)', subtitle: 'Giao tiếp thực tế đơn giản (rủ bạn đi chơi, hỏi đường, mượn đồ)' },
      { title: 'STAGE 5: PERSONAL OPINION (A2–B1)', subtitle: 'Nêu ý kiến và lý do đơn giản gắn với lứa tuổi học sinh' },
    ],
  },
  HIGH_SCHOOL: {
    id: 'HIGH_SCHOOL',
    badge: '🏫 THPT (15–18 tuổi)',
    label: 'Học sinh Cấp 3',
    cefrRange: 'A1 – C1',
    desc: 'Lộ trình 5 bước toàn diện đo phát âm IPA, phản xạ Q&A, thì kể chuyện, tình huống và lập luận mở trần tới C1.',
    previewParts: [
      { title: 'STAGE 1: PHONETIC READ-ALOUD (A1–B1)', subtitle: 'Kiểm tra ngữ âm chuẩn IPA, nối âm & trọng âm từ' },
      { title: 'STAGE 2: RAPID-FIRE Q&A (A2–B1)', subtitle: 'Phản xạ hỏi đáp nhanh về thói quen & đời sống học đường' },
      { title: 'STAGE 3: NARRATIVE STORYTELLING (B1–B2)', subtitle: 'Kể lại trải nghiệm đáng nhớ kiểm tra các thì quá khứ' },
      { title: 'STAGE 4: SITUATIONAL ROLEPLAY (B1–B2)', subtitle: 'Xử lý tình huống giao tiếp & thuyết phục thực tế' },
      { title: 'STAGE 5: ADAPTIVE REASONING (B1–C1)', subtitle: 'Tự động nâng trần lập luận học thuật C1 cho thí sinh xuất sắc' },
    ],
  },
  UNIVERSITY_ADULT: {
    id: 'UNIVERSITY_ADULT',
    badge: '🎓 ĐẠI HỌC / CAO ĐẲNG & NGƯỜI ĐI LÀM (18+)',
    label: 'Sinh viên / Người đi làm',
    cefrRange: 'A1 – C2 (Thích ứng tự động)',
    desc: 'Đo 5 chiều năng lực ngôn ngữ thực tế: tự động hỗ trợ câu hỏi nền tảng (A1–A2) cho sinh viên không chuyên và mở trần C1–C2.',
    previewParts: [
      { title: 'STAGE 1: IPA PHONETIC READ-ALOUD', subtitle: 'Đo độ chuẩn âm vị IPA, nối âm và nhịp điệu tự nhiên' },
      { title: 'STAGE 2: RAPID-FIRE Q&A', subtitle: 'Phản xạ trả lời tự nhiên không học tủ' },
      { title: 'STAGE 3: NARRATIVE TENSES & STORYTELLING', subtitle: 'Kể lại chuỗi sự kiện quá khứ (Past Simple / Continuous / Perfect)' },
      { title: 'STAGE 4: PRACTICAL SITUATIONAL ROLEPLAY', subtitle: 'Xử lý tình huống giao tiếp đời sống & công việc' },
      { title: 'STAGE 5: ADAPTIVE OPINION & CRITICAL REASONING', subtitle: 'Tự động điều chỉnh độ sâu từ A2 đến C2 theo kết quả 4 bước đầu' },
    ],
  },
};

const DYNAMIC_FALLBACK_POOLS: Record<
  AgeCohort,
  {
    stage1: { sentence: string }[];
    stage2: { promptEn: string; guideVi: string }[];
    stage3: { promptEn: string; guideVi: string }[];
    stage4: { promptEn: string; guideVi: string }[];
    stage5: { promptEn: string; guideVi: string }[];
  }
> = {
  MIDDLE_SCHOOL: {
    stage1: [
      { sentence: 'My friends and I usually play football after school on sunny afternoons.' },
      { sentence: 'Reading English storybooks helps me learn many new words every week.' },
      { sentence: 'My family always has dinner together and talks about our school day.' },
    ],
    stage2: [
      {
        promptEn: 'What is your favorite subject at school, and what do you usually do after class?',
        guideVi: 'Trả lời nhanh và tự nhiên trong 15–25 giây về môn học yêu thích và hoạt động sau giờ học.',
      },
      {
        promptEn: 'Who do you live with, and what kind of food do you like eating for breakfast?',
        guideVi: 'Nói ngắn gọn 15–25 giây về gia đình và món ăn sáng quen thuộc của em.',
      },
    ],
    stage3: [
      {
        promptEn: 'Tell a short story about a fun weekend or a school trip you had in the past.',
        guideVi: 'Kể lại kỷ niệm đã xảy ra (dùng thì quá khứ: went, saw, played, was...): em đi đâu, cùng ai và có gì vui.',
      },
      {
        promptEn: 'Describe a time when you helped your parents or a friend do something.',
        guideVi: 'Kể lại sự việc đã qua trong 20–35 giây: chuyện gì đã xảy ra và kết quả ra sao.',
      },
    ],
    stage4: [
      {
        promptEn: 'Your friend invites you to play games, but you have to finish your homework first. What do you say to your friend?',
        guideVi: 'Đóng vai nói trực tiếp với bạn của em trong 15–25 giây để từ chối khéo và hẹn lúc khác.',
      },
      {
        promptEn: 'You are in a bookstore and want to buy an English dictionary. Ask the shop assistant for help.',
        guideVi: 'Nói trực tiếp với nhân viên cửa hàng sách để hỏi tìm mua từ điển tiếng Anh.',
      },
    ],
    stage5: [
      {
        promptEn: 'Do you think studying in a group with friends is better than studying alone? Why?',
        guideVi: 'Nêu lựa chọn của em và đưa ra 1–2 lý do đơn giản.',
      },
      {
        promptEn: 'Is it better to spend free time reading books or playing outdoor sports? Why?',
        guideVi: 'So sánh nhẹ nhàng hai hoạt động và nêu lý do em thích hơn.',
      },
    ],
  },
  HIGH_SCHOOL: {
    stage1: [
      { sentence: 'Joining school clubs builds teamwork skills and creates unforgettable high school memories.' },
      { sentence: 'Balancing homework and enough sleep keeps teenagers healthy and focused in class.' },
      { sentence: 'Learning a foreign language opens doors to international scholarships and cultural exchange.' },
    ],
    stage2: [
      {
        promptEn: 'How do you usually spend your evenings after school, and how do you relax on weekends?',
        guideVi: 'Trả lời tự nhiên trong 15–25 giây về thói quen buổi tối và cuối tuần.',
      },
      {
        promptEn: 'What app or website do you use most often for learning English, and why is it helpful?',
        guideVi: 'Nêu tên ứng dụng/trang web và 1–2 lợi ích thực tế trong 15–25 giây.',
      },
    ],
    stage3: [
      {
        promptEn: 'Tell a story about an unexpected problem or memorable moment you experienced during a school event or trip.',
        guideVi: 'Kể lại câu chuyện theo trình tự thời gian (sử dụng các thì quá khứ: was doing, happened, had prepared...).',
      },
      {
        promptEn: 'Describe a time when you had to prepare for a difficult test or competition. What happened?',
        guideVi: 'Kể lại quá trình chuẩn bị và kết quả thực tế trong 25–40 giây.',
      },
    ],
    stage4: [
      {
        promptEn: 'Your group project deadline is tomorrow, and one teammate has not finished their part. Call and talk to them politely to solve the issue.',
        guideVi: 'Đóng vai gọi điện trao đổi trực tiếp với bạn cùng nhóm để tìm giải pháp kịp tiến độ.',
      },
      {
        promptEn: 'You ordered a pair of shoes online, but the seller sent the wrong size. Explain the problem and ask for an exchange.',
        guideVi: 'Trình bày rõ sự cố và đề nghị đổi đúng kích cỡ trong 20–35 giây.',
      },
    ],
    stage5: [
      {
        promptEn: 'How is Artificial Intelligence changing the way high school students study, and which skills remain irreplaceable?',
        guideVi: 'Phân tích hai mặt (cơ hội & rủi ro phụ thuộc AI), sử dụng từ nối tự nhiên hoặc học thuật.',
      },
      {
        promptEn: 'Do you think high school students should have part-time jobs during summer vacation? Why or why not?',
        guideVi: 'Nêu quan điểm rõ ràng kèm 1 lợi ích và 1 hạn chế.',
      },
    ],
  },
  UNIVERSITY_ADULT: {
    stage1: [
      { sentence: 'Effective communication and critical thinking are essential skills in modern international workplaces.' },
      { sentence: 'Continuous self-learning allows professionals to adapt quickly to rapid digital transformation.' },
      { sentence: 'Sustainable tourism protects local heritage while supporting long-term community economic growth.' },
    ],
    stage2: [
      {
        promptEn: 'What does a typical weekday look like for you, and what part of your day do you enjoy most?',
        guideVi: 'Trả lời tự nhiên, trôi chảy trong 15–25 giây về lịch trình hằng ngày của bạn.',
      },
      {
        promptEn: 'What kind of skills or hobbies are you currently trying to improve in your free time?',
        guideVi: 'Nói trực tiếp về kỹ năng/sở thích hiện tại trong 15–25 giây.',
      },
    ],
    stage3: [
      {
        promptEn: 'Tell a story about a time when something went wrong during a trip, a project, or a daily task, and how you handled it.',
        guideVi: 'Kể lại chuỗi sự kiện quá khứ (dùng linh hoạt Past Simple, Past Continuous, Past Perfect) trong 25–45 giây.',
      },
      {
        promptEn: 'Describe a memorable decision you made in the past that changed your study or career path.',
        guideVi: 'Kể lại bối cảnh lúc đó, lý do quyết định và điều gì đã xảy ra sau đó.',
      },
    ],
    stage4: [
      {
        promptEn: 'You booked a hotel room for a business trip, but when you arrive, the receptionist says your reservation is missing. Resolve this situation calmly.',
        guideVi: 'Đóng vai trao đổi trực tiếp với lễ tân khách sạn để xử lý sự cố đặt phòng (20–35 giây).',
      },
      {
        promptEn: 'A colleague suggests rushing a project without testing it properly. Persuade them why quality checking is necessary first.',
        guideVi: 'Đóng vai thuyết phục đồng nghiệp một cách chuyên nghiệp và lịch sự.',
      },
    ],
    stage5: [
      {
        promptEn: 'Does remote work genuinely improve productivity and work-life balance, or does it weaken team collaboration in the long run?',
        guideVi: 'Lập luận đa chiều, nêu rõ quan điểm cá nhân và ví dụ thực tế (35–55 giây).',
      },
      {
        promptEn: 'Should universities integrate AI speaking examiners into official graduation assessments? Discuss the benefits and potential risks.',
        guideVi: 'Phân tích cả lợi ích lẫn rủi ro với cấu trúc mạch lạc.',
      },
    ],
  },
};

// Gói câu hỏi nền tảng A1–A2 tự động kích hoạt cho sinh viên 18+ mất gốc (Adaptive Downscaling)
const ADULT_FOUNDATION_OVERRIDES = {
  stage3: {
    promptEn: 'Tell a short story about what you did last weekend or during your last holiday.',
    guideVi: 'Kể đơn giản trong 20–30 giây: bạn đã đi đâu, làm gì và cảm thấy thế nào.',
  },
  stage4: {
    promptEn: 'You are at a coffee shop and want to order a drink and ask for the Wi-Fi password. What do you say?',
    guideVi: 'Nói trực tiếp với nhân viên quán cà phê để gọi đồ uống và hỏi mật khẩu Wi-Fi.',
  },
  stage5: {
    promptEn: 'Do you prefer studying at home or in a coffee shop/library? Why?',
    guideVi: 'Nêu lựa chọn của bạn và 1–2 lý do ngắn gọn bằng câu đơn giản.',
  },
};

function buildFallbackExamParts(cohort: AgeCohort): AssessmentPart[] {
  const pool = DYNAMIC_FALLBACK_POOLS[cohort];
  const s1 = pool.stage1[Math.floor(Math.random() * pool.stage1.length)];
  const s2 = pool.stage2[Math.floor(Math.random() * pool.stage2.length)];
  const s3 = pool.stage3[Math.floor(Math.random() * pool.stage3.length)];
  const s4 = pool.stage4[Math.floor(Math.random() * pool.stage4.length)];
  const s5 = pool.stage5[Math.floor(Math.random() * pool.stage5.length)];

  const baseLevel1 = cohort === 'MIDDLE_SCHOOL' ? 'A1' : 'B1';
  const baseLevel2 = cohort === 'MIDDLE_SCHOOL' ? 'A1' : 'B1';
  const baseLevel3 = cohort === 'MIDDLE_SCHOOL' ? 'A2' : 'B2';
  const baseLevel4 = cohort === 'MIDDLE_SCHOOL' ? 'A2' : 'B2';
  const baseLevel5 = cohort === 'MIDDLE_SCHOOL' ? 'B1' : 'C1';

  return [
    {
      partNumber: 1,
      title: 'STAGE 1: PHONETIC READ-ALOUD (IPA & RHYTHM)',
      subtitle: 'Kiểm tra ngữ âm chuẩn IPA, nối âm & độ rõ âm cuối',
      stationType: 'STATION_1',
      targetLevel: baseLevel1,
      promptEn: `Please read aloud clearly: "${s1.sentence}"`,
      guideVi: 'Đọc to, tròn vành rõ chữ câu tiếng Anh phía trên với ngữ điệu tự nhiên.',
    },
    {
      partNumber: 2,
      title: 'STAGE 2: RAPID-FIRE Q&A (SPONTANEOUS RESPONSE)',
      subtitle: 'Phản xạ hỏi đáp nhanh về đời sống hằng ngày (chống học tủ)',
      stationType: 'STATION_2',
      targetLevel: baseLevel2,
      promptEn: s2.promptEn,
      guideVi: s2.guideVi,
    },
    {
      partNumber: 3,
      title: 'STAGE 3: NARRATIVE STORYTELLING (PAST TENSES)',
      subtitle: 'Kể chuyện kiểm tra khả năng sử dụng thì quá khứ & mạch liên kết',
      stationType: 'STATION_2',
      targetLevel: baseLevel3,
      promptEn: s3.promptEn,
      guideVi: s3.guideVi,
    },
    {
      partNumber: 4,
      title: 'STAGE 4: SITUATIONAL ROLEPLAY (COMMUNICATION)',
      subtitle: 'Xử lý tình huống giao tiếp thực tế',
      stationType: 'STATION_2',
      targetLevel: baseLevel4,
      promptEn: s4.promptEn,
      guideVi: s4.guideVi,
    },
    {
      partNumber: 5,
      title: 'STAGE 5: ADAPTIVE OPINION & REASONING',
      subtitle: 'Nêu quan điểm & lập luận phù hợp đúng dải năng lực thực tế',
      stationType: 'STATION_4',
      targetLevel: baseLevel5,
      promptEn: s5.promptEn,
      guideVi: s5.guideVi,
    },
  ];
}

function mapScoreToCefr(avgScore: number): { level: string; title: string; color: string } {
  if (avgScore >= 92) return { level: 'C2', title: 'Mastery / Native-Like Speaker', color: '#38BDF8' };
  if (avgScore >= 82) return { level: 'C1', title: 'Advanced Academic & Fluent Speaker', color: '#10B981' };
  if (avgScore >= 70) return { level: 'B2', title: 'Upper-Intermediate Confident Speaker', color: '#34D399' };
  if (avgScore >= 56) return { level: 'B1', title: 'Intermediate Communicator', color: '#F59E0B' };
  if (avgScore >= 40) return { level: 'A2', title: 'Elementary Everyday Speaker', color: '#A78BFA' };
  return { level: 'A1', title: 'Beginner Foundation Speaker', color: '#F87171' };
}

export default function CefrAssessmentScreen({ onBack, onCompletedNavigateProfile }: Props) {
  const [ageCohort, setAgeCohort] = useState<AgeCohort>('UNIVERSITY_ADULT');
  const [studentName, setStudentName] = useState<string>('');
  const [studentCode, setStudentCode] = useState<string>('');
  const [step, setStep] = useState<'INTRO' | 'GENERATING' | 'TESTING' | 'RESULT'>('INTRO');
  const [examParts, setExamParts] = useState<AssessmentPart[]>(() => buildFallbackExamParts('UNIVERSITY_ADULT'));
  const [examSeed, setExamSeed] = useState<string>('');
  const [partIdx, setPartIdx] = useState<number>(0);

  const [isRecording, setIsRecording] = useState<boolean>(false);
  const [isGrading, setIsGrading] = useState<boolean>(false);
  const [timerSec, setTimerSec] = useState<number>(0);
  const [liveMicLevel, setLiveMicLevel] = useState<number>(0);
  const [errorMsg, setErrorMsg] = useState<string>('');

  const [partResults, setPartResults] = useState<
    {
      part: number;
      score: number;
      transcript: string;
      feedback: string;
      criteria: any;
      wpm?: number;
      phonemeAnalysis?: PhonemeAuditData | null;
    }[]
  >([]);

  const mediaRecorderRef = useRef<any>(null);
  const chunksRef = useRef<any[]>([]);
  const streamRef = useRef<MediaStream | null>(null);
  const peakVolumeRef = useRef<number>(0);
  const audioCtxRef = useRef<AudioContext | null>(null);
  const activeMimeTypeRef = useRef<string>('audio/webm');

  useEffect(() => {
    if (!isRecording) return;
    const interval = setInterval(() => setTimerSec((t) => t + 1), 1000);
    return () => clearInterval(interval);
  }, [isRecording]);

  useEffect(() => {
    return () => {
      if (streamRef.current) {
        streamRef.current.getTracks().forEach((tr) => tr.stop());
      }
      if (audioCtxRef.current) {
        audioCtxRef.current.close().catch(() => {});
      }
    };
  }, []);

  const handleStartExam = async () => {
    if (!studentName.trim() || !studentCode.trim()) {
      setErrorMsg('⚠️ Vui lòng nhập đầy đủ Họ tên và Mã số học sinh / sinh viên để tạo báo cáo xếp hạng CEFR!');
      return;
    }

    setErrorMsg('');
    setPartIdx(0);
    setPartResults([]);
    setStep('GENERATING');

    const fallbackParts = buildFallbackExamParts(ageCohort);
    const localSeed = `${Date.now().toString(36).toUpperCase()}-${Math.random().toString(36).substring(2, 6).toUpperCase()}`;

    try {
      const isLocalhost =
        typeof window !== 'undefined' &&
        (window.location.hostname === 'localhost' || window.location.hostname === '127.0.0.1');
      const apiBaseUrl = isLocalhost ? 'https://vipespeak-arena.vercel.app' : '';

      const controller = new AbortController();
      const timeoutId = setTimeout(() => controller.abort(), 8000);

      const res = await fetch(`${apiBaseUrl}/api/generate-cefr-exam`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          ageGroup: ageCohort,
          studentCode: studentCode.trim().toUpperCase(),
        }),
        signal: controller.signal,
      });
      clearTimeout(timeoutId);

      if (!res.ok) throw new Error('API fallback');
      const data = await res.json();

      if (
        data?.stage1_readAloud?.sentence &&
        data?.stage2_rapidQa?.questionEn &&
        data?.stage3_storytelling?.promptEn &&
        data?.stage4_roleplay?.scenarioEn &&
        data?.stage5_reasoning?.motionEn
      ) {
        const dynamicParts: AssessmentPart[] = [
          {
            ...fallbackParts[0],
            promptEn: `Please read aloud clearly: "${String(data.stage1_readAloud.sentence).trim()}"`,
            guideVi: data.stage1_readAloud.instructionVi || fallbackParts[0].guideVi,
          },
          {
            ...fallbackParts[1],
            promptEn: String(data.stage2_rapidQa.questionEn).trim(),
            guideVi: data.stage2_rapidQa.hintVi || fallbackParts[1].guideVi,
          },
          {
            ...fallbackParts[2],
            promptEn: String(data.stage3_storytelling.promptEn).trim(),
            guideVi: data.stage3_storytelling.hintVi || fallbackParts[2].guideVi,
          },
          {
            ...fallbackParts[3],
            promptEn: String(data.stage4_roleplay.scenarioEn).trim(),
            guideVi: data.stage4_roleplay.hintVi || fallbackParts[3].guideVi,
          },
          {
            ...fallbackParts[4],
            promptEn: String(data.stage5_reasoning.motionEn).trim(),
            guideVi: data.stage5_reasoning.hintVi || fallbackParts[4].guideVi,
          },
        ];
        setExamParts(dynamicParts);
        setExamSeed(data.examSeed || localSeed);
      } else {
        setExamParts(fallbackParts);
        setExamSeed(localSeed);
      }
    } catch {
      setExamParts(fallbackParts);
      setExamSeed(localSeed);
    } finally {
      setStep('TESTING');
    }
  };

  const startRecordingPart = async () => {
    setErrorMsg('');
    try {
      chunksRef.current = [];
      peakVolumeRef.current = 0;
      setLiveMicLevel(0);
      setTimerSec(0);

      const stream = await navigator.mediaDevices.getUserMedia({
        audio: { echoCancellation: true, noiseSuppression: true, autoGainControl: true },
      });
      streamRef.current = stream;

      const AudioCtx = (window as any).AudioContext || (window as any).webkitAudioContext;
      if (AudioCtx) {
        const ctx = new AudioCtx();
        if (ctx.state === 'suspended') {
          await ctx.resume().catch(() => {});
        }
        audioCtxRef.current = ctx;
        const source = ctx.createMediaStreamSource(stream);
        const analyser = ctx.createAnalyser();
        analyser.fftSize = 256;
        source.connect(analyser);
        const dataArr = new Uint8Array(analyser.frequencyBinCount);

        const monitorMic = () => {
          if (!streamRef.current) return;
          analyser.getByteTimeDomainData(dataArr);
          let currentPeak = 0;
          for (let i = 0; i < dataArr.length; i++) {
            const dev = Math.abs(dataArr[i] - 128);
            if (dev > currentPeak) currentPeak = dev;
            if (dev > peakVolumeRef.current) peakVolumeRef.current = dev;
          }
          setLiveMicLevel(Math.min(100, Math.round((currentPeak / 64) * 100)));
          requestAnimationFrame(monitorMic);
        };
        monitorMic();
      }

      const MR = (window as any).MediaRecorder;
      let chosenMime = '';
      if (MR?.isTypeSupported?.('audio/webm;codecs=opus')) {
        chosenMime = 'audio/webm;codecs=opus';
      } else if (MR?.isTypeSupported?.('audio/webm')) {
        chosenMime = 'audio/webm';
      } else if (MR?.isTypeSupported?.('audio/mp4')) {
        chosenMime = 'audio/mp4';
      }

      const recorder = chosenMime ? new MR(stream, { mimeType: chosenMime }) : new MR(stream);
      activeMimeTypeRef.current = recorder.mimeType || chosenMime || 'audio/webm';
      mediaRecorderRef.current = recorder;

      recorder.ondataavailable = (e: any) => {
        if (e.data && e.data.size > 0) chunksRef.current.push(e.data);
      };
      recorder.start(200);
      setIsRecording(true);
    } catch {
      setErrorMsg('❌ Không thể bật micro. Vui lòng cấp quyền truy cập micro trên trình duyệt.');
    }
  };

  const stopAndGradePart = () => {
    const recorder = mediaRecorderRef.current;
    if (!recorder) return;

    setIsRecording(false);
    setIsGrading(true);

    let isProcessed = false;
    const processRecordedAudio = async () => {
      if (isProcessed) return;
      isProcessed = true;

      if (streamRef.current) {
        streamRef.current.getTracks().forEach((tr) => tr.stop());
        streamRef.current = null;
      }
      if (audioCtxRef.current) {
        audioCtxRef.current.close().catch(() => {});
        audioCtxRef.current = null;
      }
      setLiveMicLevel(0);

      const mimeUsed = activeMimeTypeRef.current || 'audio/webm';
      const audioBlob = new Blob(chunksRef.current, { type: mimeUsed });

      if (peakVolumeRef.current < 1.5 && audioBlob.size < 1500) {
        setIsGrading(false);
        setErrorMsg(
          '⚠️ Micro không thu được tiếng nói (tín hiệu âm thanh quá nhỏ). Hãy kiểm tra quyền Micro trên thanh địa chỉ trình duyệt rồi thu lại!'
        );
        return;
      }

      const currentPart = examParts[partIdx];
      const recordedDuration = Math.max(1, timerSec);
      const fileExt = mimeUsed.includes('mp4') ? 'm4a' : 'webm';

      try {
        const fd = new FormData();
        fd.append('audio', audioBlob, `cefr_stage_${currentPart.partNumber}.${fileExt}`);
        fd.append(
          'prompt',
          currentPart.partNumber === 1
            ? currentPart.promptEn
            : `Mode: FREE_SPEECH | Cohort: ${ageCohort} | CEFR Assessment Stage ${currentPart.partNumber}: ${currentPart.promptEn}`
        );
        fd.append('stationType', currentPart.stationType);
        fd.append('level', currentPart.targetLevel);

        const isLocalhost =
          typeof window !== 'undefined' &&
          (window.location.hostname === 'localhost' || window.location.hostname === '127.0.0.1');
        const apiBaseUrl = isLocalhost ? 'https://vipespeak-arena.vercel.app' : '';

        const controller = new AbortController();
        const timeoutId = setTimeout(() => controller.abort(), 25000);

        let data: any = null;
        try {
          const res = await fetch(`${apiBaseUrl}/api/grade-audio`, {
            method: 'POST',
            body: fd,
            signal: controller.signal,
          });
          const rawText = await res.text();
          data = JSON.parse(rawText);
        } catch (fetchErr: any) {
          if (fetchErr?.name === 'AbortError') {
            throw new Error('Máy chủ AI phản hồi chậm (quá 25 giây). Vui lòng nộp lại phần này!');
          }
          if (isLocalhost) {
            const simScore = Math.min(94, Math.max(68, 72 + Math.min(18, recordedDuration * 2)));
            data = {
              score: simScore,
              transcript: `[Local Preview Audio • ${recordedDuration}s] ${currentPart.promptEn}`,
              feedback: `Đánh giá thử nghiệm cục bộ (${recordedDuration}s): Phát âm rõ ràng, ngữ điệu ổn định.`,
              criteria: {
                pronunciation: simScore,
                fluency: simScore - 2,
                vocabulary: simScore + 1,
                grammar: simScore - 1,
              },
              speechMetrics: { wpm: 118 },
            };
          } else {
            throw fetchErr;
          }
        } finally {
          clearTimeout(timeoutId);
        }

        const newRecord = {
          part: currentPart.partNumber,
          score: Math.round(Number(data?.score || 0)),
          transcript: data?.transcript || '',
          feedback: data?.feedback || '',
          criteria: data?.criteria || { pronunciation: 70, fluency: 70, vocabulary: 70, grammar: 70 },
          wpm: data?.speechMetrics?.wpm || 115,
          phonemeAnalysis: data?.phonemeAnalysis || null,
        };

        const updatedList = [...partResults, newRecord];
        setPartResults(updatedList);

        if (partIdx < examParts.length - 1) {
          // Adaptive Branching sau Stage 2 (khi đã có dữ liệu cả Đọc thành tiếng + Hỏi đáp nhanh)
          if (partIdx === 1) {
            const s12Avg = (updatedList[0].score + newRecord.score) / 2;

            // 1. Sinh viên CĐ/ĐH (18+) không chuyên / mất gốc (< 52đ ở Stage 1+2) -> Hạ Stage 3, 4, 5 xuống mức A1-A2 thân thiện
            if (ageCohort === 'UNIVERSITY_ADULT' && s12Avg < 52) {
              setExamParts((prev) =>
                prev.map((item, idx) => {
                  if (idx === 2) {
                    return {
                      ...item,
                      title: 'STAGE 3: EVERYDAY STORYTELLING (A1–A2)',
                      targetLevel: 'A2',
                      promptEn: ADULT_FOUNDATION_OVERRIDES.stage3.promptEn,
                      guideVi: ADULT_FOUNDATION_OVERRIDES.stage3.guideVi,
                    };
                  }
                  if (idx === 3) {
                    return {
                      ...item,
                      title: 'STAGE 4: BASIC DAILY SITUATION (A1–A2)',
                      targetLevel: 'A2',
                      promptEn: ADULT_FOUNDATION_OVERRIDES.stage4.promptEn,
                      guideVi: ADULT_FOUNDATION_OVERRIDES.stage4.guideVi,
                    };
                  }
                  if (idx === 4) {
                    return {
                      ...item,
                      title: 'STAGE 5: PERSONAL PREFERENCE (A2–B1)',
                      targetLevel: 'B1',
                      promptEn: ADULT_FOUNDATION_OVERRIDES.stage5.promptEn,
                      guideVi: ADULT_FOUNDATION_OVERRIDES.stage5.guideVi,
                    };
                  }
                  return item;
                })
              );
            }

            // 2. Học sinh Cấp 2 điểm thấp (< 45đ) -> Hạ nhẹ Stage 5 xuống câu hỏi sở thích A1-A2
            if (ageCohort === 'MIDDLE_SCHOOL' && s12Avg < 45) {
              setExamParts((prev) =>
                prev.map((item, idx) =>
                  idx === 4
                    ? {
                        ...item,
                        title: 'STAGE 5: CHIA SẺ SỞ THÍCH CÁ NHÂN (A1–A2)',
                        targetLevel: 'A2',
                        promptEn: 'What do you like doing after school, and who do you usually do it with?',
                        guideVi: 'Kể 2 hoạt động em thích làm sau giờ học trong 15–25 giây.',
                      }
                    : item
                )
              );
            }
          }

          // Adaptive Upscaling sau Stage 4: Học sinh THPT xuất sắc (>= 80đ ở 4 bước đầu) -> mở câu hỏi lập luận chuẩn C1
          if (partIdx === 3 && ageCohort === 'HIGH_SCHOOL') {
            const s1to4Avg = updatedList.reduce((sum, r) => sum + r.score, 0) / updatedList.length;
            if (s1to4Avg >= 80) {
              setExamParts((prev) =>
                prev.map((item, idx) =>
                  idx === 4
                    ? {
                        ...item,
                        title: 'STAGE 5: ADVANCED CRITICAL REASONING (C1)',
                        targetLevel: 'C1',
                        promptEn:
                          'How is Artificial Intelligence reshaping the way high school students learn, and which human skills remain irreplaceable?',
                        guideVi:
                          'Lập luận phản biện đa chiều chuẩn C1 (40–60 giây), sử dụng từ nối tự nhiên hoặc học thuật.',
                      }
                    : item
                )
              );
            }
          }

          setPartIdx((idx) => idx + 1);
        } else {
          await finalizeCefrCertificate(updatedList);
          setStep('RESULT');
        }
      } catch (err: any) {
        setErrorMsg(`❌ Lỗi chấm điểm phần thi: ${err.message || 'Vui lòng thử lại'}`);
      } finally {
        setIsGrading(false);
      }
    };

    if (recorder.state !== 'inactive') {
      recorder.onstop = processRecordedAudio;
      try {
        recorder.stop();
      } catch {
        processRecordedAudio();
      }
      setTimeout(processRecordedAudio, 900);
    } else {
      processRecordedAudio();
    }
  };

  const finalizeCefrCertificate = async (results: typeof partResults) => {
    if (!supabase || results.length === 0) return;

    const rawAvg = Math.round(results.reduce((sum, r) => sum + r.score, 0) / results.length);
    const cohortCap = ageCohort === 'MIDDLE_SCHOOL' ? 82 : ageCohort === 'HIGH_SCHOOL' ? 96 : 100;
    const avgScore = Math.min(cohortCap, rawAvg);

    const avgWpm = Math.round(results.reduce((sum, r) => sum + (r.wpm || 115), 0) / results.length);
    const stageSummary = results.map((r) => `S${r.part}: ${r.score}đ`).join(', ');

    const cleanCode = studentCode.trim().toUpperCase().replace(/^SPEAK-/, '');
    const cleanName = studentName.trim();

    const { data: existingProf } = await supabase
      .from('profiles')
      .select('*')
      .or(`student_code.eq.${cleanCode},student_id.eq.${cleanCode}`)
      .maybeSingle();

    const prevPeak = Number(existingProf?.peak_score || 0);
    const lockedPeakScore = Math.max(prevPeak, avgScore);
    const lockedCefr = mapScoreToCefr(lockedPeakScore);

    const profilePayload: Record<string, any> = {
      student_code: cleanCode,
      student_id: cleanCode,
      speak_id: `SPEAK-${cleanCode}`,
      full_name: cleanName,
      cefr_level: lockedCefr.level,
      current_cefr: lockedCefr.level,
      peak_score: lockedPeakScore,
      avg_wpm: avgWpm,
      elo_rating: Number(existingProf?.elo_rating || 1200) + Math.max(0, avgScore - 65),
      badge_title: `${lockedCefr.level} Benchmarked Speaker`,
    };

    if (existingProf?.id) {
      await supabase.from('profiles').update(profilePayload).eq('id', existingProf.id);
    } else {
      await supabase.from('profiles').insert([profilePayload]);
    }

    await supabase.from('matches').insert([
      {
        round_name: `CEFR 5-Stage Benchmark (${lockedCefr.level})`,
        mode: 'SOLO',
        cefr_level: lockedCefr.level,
        player1_code: cleanCode,
        player1_name: `${cleanName} (${cleanCode})`,
        player1_score: avgScore,
        player1_cefr: lockedCefr.level,
        final_score: avgScore,
        winner_code: cleanCode,
        prompt_data: {
          motion_en: `5-Stage Multi-Dimensional CEFR Speaking Benchmark [${ageCohort}] • Seed: ${examSeed}`,
          age_cohort: ageCohort,
          exam_seed: examSeed,
          parts: results,
          avg_wpm: avgWpm,
        },
        ai_feedback: {
          vi: `Báo cáo xếp hạng năng lực nói CEFR ${lockedCefr.level} (${avgScore}/100đ • ${AGE_COHORT_CONFIG[ageCohort].label}) • ${stageSummary}.`,
          en: `CEFR Speaking Benchmark ${lockedCefr.level} (${avgScore}/100) • ${stageSummary}.`,
        },
        live_status: 'FINISHED',
      },
    ]);
  };

  const activeCohortMeta = AGE_COHORT_CONFIG[ageCohort];
  const currentPart = examParts[partIdx];
  const rawOverallAvg =
    partResults.length > 0
      ? Math.round(partResults.reduce((sum, r) => sum + r.score, 0) / partResults.length)
      : 0;
  const cohortCap = ageCohort === 'MIDDLE_SCHOOL' ? 82 : ageCohort === 'HIGH_SCHOOL' ? 96 : 100;
  const overallAvg = Math.min(cohortCap, rawOverallAvg);
  const finalCefr = mapScoreToCefr(overallAvg);

  const currentOrigin =
    typeof window !== 'undefined' && window.location?.origin
      ? window.location.origin
      : 'https://vipespeak-arena.vercel.app';
  const cleanCodeDisplay = studentCode.trim().toUpperCase().replace(/^SPEAK-/, '');
  const certVerifyUrl = `${currentOrigin}/?verify_cefr=${encodeURIComponent(
    cleanCodeDisplay
  )}&level=${finalCefr.level}`;
  const qrImageUrl = `https://api.qrserver.com/v1/create-qr-code/?size=130x130&data=${encodeURIComponent(certVerifyUrl)}`;

  return (
    <View style={styles.container}>
      <View style={styles.innerMax}>
        <View style={styles.header}>
          <TouchableOpacity style={styles.backBtn} onPress={onBack}>
            <Text style={styles.backText}>← TRANG CHỦ</Text>
          </TouchableOpacity>
          <Text style={styles.headerTitle}>🎓 ĐÁNH GIÁ & XẾP HẠNG NĂNG LỰC NÓI CEFR</Text>
          <View style={styles.badgeTag}>
            <Text style={styles.badgeTagText}>5-STAGE • ANTI-LEAK</Text>
          </View>
        </View>

        {errorMsg ? (
          <View style={styles.errorBanner}>
            <Text style={styles.errorText}>{errorMsg}</Text>
          </View>
        ) : null}

        <ScrollView contentContainerStyle={{ paddingBottom: 50 }}>
          {step === 'INTRO' && (
            <View style={styles.card}>
              <Text style={styles.eyebrow}>🔬 5-STAGE MULTI-DIMENSIONAL SPEAKING BENCHMARK</Text>
              <Text style={styles.cardTitle}>Bài Kiểm Tra Xếp Hạng Năng Lực Nói (A1 – C2)</Text>
              <Text style={styles.cardSub}>
                Đánh giá toàn diện 5 chiều năng lực ngôn ngữ (Âm vị IPA, Phản xạ Q&A, Thì kể chuyện, Tình huống giao tiếp & Lập luận thích ứng) với bộ đề độc bản sinh tức thì:
              </Text>

              <Text style={styles.sectionLabel}>1. Chọn Nhóm Lứa Tuổi / Đối Tượng Thí Sinh:</Text>
              <View style={styles.cohortGrid}>
                {(Object.keys(AGE_COHORT_CONFIG) as AgeCohort[]).map((key) => {
                  const item = AGE_COHORT_CONFIG[key];
                  const isSelected = ageCohort === key;
                  return (
                    <TouchableOpacity
                      key={key}
                      style={[styles.cohortCard, isSelected && styles.cohortCardActive]}
                      onPress={() => setAgeCohort(key)}
                    >
                      <Text style={[styles.cohortBadge, isSelected && { color: '#020617' }]}>
                        {item.badge}
                      </Text>
                      <Text style={[styles.cohortCefr, isSelected && { color: '#064E3B' }]}>
                        Thang đo: {item.cefrRange}
                      </Text>
                      <Text style={[styles.cohortDesc, isSelected && { color: '#0F172A' }]}>
                        {item.desc}
                      </Text>
                    </TouchableOpacity>
                  );
                })}
              </View>

              <View style={styles.partPreviewList}>
                {activeCohortMeta.previewParts.map((p, idx) => (
                  <View key={idx} style={styles.partPreviewItem}>
                    <Text style={styles.partPreviewTitle}>{p.title}</Text>
                    <Text style={styles.partPreviewSub}>{p.subtitle}</Text>
                  </View>
                ))}
              </View>

              <Text style={styles.sectionLabel}>2. Thông Tin Thí Sinh Lưu Hồ Sơ SPEAK-ID:</Text>
              <TextInput
                style={styles.input}
                placeholder="Họ và tên thí sinh (*)"
                placeholderTextColor="#64748B"
                value={studentName}
                onChangeText={setStudentName}
              />
              <TextInput
                style={styles.input}
                placeholder="Mã số học sinh / sinh viên (VD: 2685014) (*)"
                placeholderTextColor="#64748B"
                autoCapitalize="characters"
                value={studentCode}
                onChangeText={setStudentCode}
              />

              <TouchableOpacity style={styles.primaryBtn} onPress={handleStartExam}>
                <Text style={styles.primaryBtnText}>
                  🚀 SINH ĐỀ ĐỘC BẢN & BẮT ĐẦU ĐÁNH GIÁ 5 BƯỚC ({activeCohortMeta.label.toUpperCase()})
                </Text>
              </TouchableOpacity>
            </View>
          )}

          {step === 'GENERATING' && (
            <View style={[styles.card, { alignItems: 'center', paddingVertical: 40 }]}>
              <ActivityIndicator size="large" color="#10B981" />
              <Text style={styles.gradingText}>
                ⚡ ĐANG KHỞI TẠO BỘ ĐỀ 5 BƯỚC ĐỘC BẢN CHO {activeCohortMeta.label.toUpperCase()}...
              </Text>
              <Text style={styles.cardSub}>
                Đang sinh ngẫu nhiên 5 tình huống kiểm tra âm vị, phản xạ và thì kể chuyện theo chuẩn {activeCohortMeta.cefrRange}.
              </Text>
            </View>
          )}

          {step === 'TESTING' && currentPart && (
            <View style={styles.card}>
              <View style={styles.progressRow}>
                <Text style={styles.stepPill}>
                  BƯỚC {currentPart.partNumber} / {examParts.length}
                </Text>
                <View style={{ flexDirection: 'row', gap: 6, alignItems: 'center' }}>
                  {examSeed ? <Text style={styles.seedPill}>MÃ ĐỀ: #{examSeed}</Text> : null}
                  <Text style={styles.levelTargetPill}>Mức chuẩn: {currentPart.targetLevel}</Text>
                </View>
              </View>

              <Text style={styles.partHeading}>{currentPart.title}</Text>
              <Text style={styles.partGuide}>{currentPart.guideVi}</Text>

              <View style={styles.promptBox}>
                <Text style={styles.promptText}>{currentPart.promptEn}</Text>
              </View>

              {isGrading ? (
                <View style={styles.gradingBox}>
                  <ActivityIndicator size="large" color="#10B981" />
                  <Text style={styles.gradingText}>
                    🤖 AI ĐANG PHÂN TÍCH ÂM VỊ IPA & CHẤM BƯỚC {currentPart.partNumber}/5...
                  </Text>
                </View>
              ) : !isRecording ? (
                <TouchableOpacity style={styles.recordBtn} onPress={startRecordingPart}>
                  <Text style={styles.recordBtnText}>
                    🎙️ BẮT ĐẦU GHI ÂM BƯỚC {currentPart.partNumber}
                  </Text>
                </TouchableOpacity>
              ) : (
                <View style={{ alignItems: 'center', gap: 12, paddingVertical: 8 }}>
                  <Text style={styles.timerLive}>🔴 ĐANG THU ÂM: {timerSec}s</Text>
                  <View style={styles.micMeterTrack}>
                    <View
                      style={[
                        styles.micMeterFill,
                        {
                          width: `${Math.max(4, liveMicLevel)}%`,
                          backgroundColor: liveMicLevel > 6 ? '#10B981' : '#F43F5E',
                        },
                      ]}
                    />
                  </View>
                  <Text style={styles.micMeterHint}>
                    {liveMicLevel > 6
                      ? '🎙️ Đang nhận tín hiệu giọng nói rõ nét'
                      : '⚠️ Chưa thấy tín hiệu micro — hãy nói gần mic hơn'}
                  </Text>
                  <TouchableOpacity style={styles.stopBtn} onPress={stopAndGradePart}>
                    <Text style={styles.stopBtnText}>
                      ⏹ HOÀN THÀNH & NỘP BƯỚC {currentPart.partNumber}
                    </Text>
                  </TouchableOpacity>
                </View>
              )}
            </View>
          )}

          {step === 'RESULT' && (
            <View style={[styles.certCard, { borderColor: finalCefr.color }]}>
              <Text style={styles.certBadge}>
                🏅 VIPESPEAK ARENA • BÁO CÁO ĐÁNH GIÁ & XẾP HẠNG NĂNG LỰC NÓI CEFR
              </Text>
              <Text style={styles.certStudentName}>{studentName.toUpperCase()}</Text>
              <Text style={styles.certStudentCode}>
                SPEAK-{cleanCodeDisplay} • {activeCohortMeta.label} • Mã đề #{examSeed}
              </Text>

              <View style={[styles.cefrLevelBox, { borderColor: `${finalCefr.color}66` }]}>
                <Text style={[styles.cefrLevelBig, { color: finalCefr.color }]}>
                  CEFR {finalCefr.level}
                </Text>
                <Text style={styles.cefrLevelTitle}>{finalCefr.title}</Text>
                <Text style={styles.cefrScoreSub}>Điểm tổng hợp 5 bước: {overallAvg} / 100 điểm</Text>
              </View>

              {Platform.OS === 'web' && (
                <View style={styles.qrRow}>
                  {React.createElement('img', {
                    src: qrImageUrl,
                    alt: 'CEFR Verification QR',
                    style: { width: 100, height: 100, borderRadius: 10, backgroundColor: '#FFF', padding: 4 },
                  })}
                  <View style={{ flex: 1, justifyContent: 'center' }}>
                    <Text style={styles.qrTitle}>🔍 MÃ QR XÁC THỰC HỒ SƠ SPEAK-ID</Text>
                    <Text style={styles.qrDesc}>
                      Quét mã QR để tra cứu bảng xếp hạng CEFR {finalCefr.level} và điểm thành phần 5 bước trên VipeSpeak Arena.
                    </Text>
                  </View>
                </View>
              )}

              {partResults.map((r) => (
                <View key={r.part} style={styles.partResultRow}>
                  <View style={styles.partResultTop}>
                    <Text style={styles.partResultHeader}>Stage {r.part}</Text>
                    <Text style={styles.partResultScore}>{r.score} / 100đ</Text>
                  </View>
                  <Text style={styles.partResultTranscript}>🗣️ "{r.transcript}"</Text>

                  {r.phonemeAnalysis && (
                    <View style={styles.ipaInlineBox}>
                      <Text style={styles.ipaInlineTitle}>
                        🔬 Âm vị IPA: {Math.round(Number(r.phonemeAnalysis.phonemeAccuracyScore || r.score))}/100
                      </Text>
                      {Array.isArray(r.phonemeAnalysis.phonemeErrors) &&
                        r.phonemeAnalysis.phonemeErrors.length > 0 && (
                          <Text style={styles.ipaInlineWords}>
                            Từ cần luyện:{' '}
                            {r.phonemeAnalysis.phonemeErrors
                              .map((e) => `${e.word} ${e.expectedIpa}`)
                              .join('  •  ')}
                          </Text>
                        )}
                      {r.phonemeAnalysis.ipaFeedbackSummary ? (
                        <Text style={styles.ipaInlineNote}>{r.phonemeAnalysis.ipaFeedbackSummary}</Text>
                      ) : null}
                    </View>
                  )}

                  <Text style={styles.partResultFeedback}>{r.feedback}</Text>
                </View>
              ))}

              <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 10, marginTop: 8 }}>
                <TouchableOpacity style={[styles.primaryBtn, { flex: 1, minWidth: 180 }]} onPress={onBack}>
                  <Text style={styles.primaryBtnText}>🏠 VỀ TRANG CHỦ HỆ SINH THÁI</Text>
                </TouchableOpacity>
                {onCompletedNavigateProfile && (
                  <TouchableOpacity
                    style={[styles.secondaryBtn, { flex: 1, minWidth: 180 }]}
                    onPress={() => onCompletedNavigateProfile(cleanCodeDisplay)}
                  >
                    <Text style={styles.secondaryBtnText}>🪪 MỞ HỘ CHIẾU SPEAK-ID</Text>
                  </TouchableOpacity>
                )}
              </View>
            </View>
          )}
        </ScrollView>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: '#0B1120', padding: 16 },
  innerMax: { maxWidth: 920, width: '100%', alignSelf: 'center', flex: 1 },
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
  headerTitle: { color: '#FFFFFF', fontSize: 13.5, fontWeight: '900', textAlign: 'center', flex: 1 },
  badgeTag: {
    backgroundColor: 'rgba(16,185,129,0.15)',
    borderWidth: 1,
    borderColor: 'rgba(16,185,129,0.4)',
    paddingHorizontal: 9,
    paddingVertical: 5,
    borderRadius: 8,
  },
  badgeTagText: { color: '#6EE7B7', fontSize: 10, fontWeight: '800' },

  errorBanner: {
    backgroundColor: 'rgba(244,63,94,0.15)',
    borderWidth: 1,
    borderColor: 'rgba(244,63,94,0.45)',
    padding: 12,
    borderRadius: 10,
    marginBottom: 14,
  },
  errorText: { color: '#FECDD3', fontSize: 12, fontWeight: '700', textAlign: 'center' },

  card: {
    backgroundColor: '#111827',
    borderRadius: 18,
    borderWidth: 1,
    borderColor: 'rgba(255,255,255,0.1)',
    padding: 20,
    gap: 12,
  },
  eyebrow: { color: '#10B981', fontSize: 11, fontWeight: '800', textAlign: 'center' },
  cardTitle: { color: '#FFFFFF', fontSize: 20, fontWeight: '900', textAlign: 'center' },
  cardSub: { color: '#94A3B8', fontSize: 12.5, textAlign: 'center', lineHeight: 19 },
  sectionLabel: { color: '#7DD3FC', fontSize: 12, fontWeight: '800', marginTop: 4 },

  cohortGrid: { flexDirection: 'row', flexWrap: 'wrap', gap: 10 },
  cohortCard: {
    flexGrow: 1,
    flexBasis: 240,
    backgroundColor: '#0B1120',
    borderWidth: 1.5,
    borderColor: 'rgba(255,255,255,0.12)',
    borderRadius: 12,
    padding: 12,
    gap: 4,
  },
  cohortCardActive: {
    backgroundColor: '#10B981',
    borderColor: '#10B981',
  },
  cohortBadge: { color: '#FFFFFF', fontSize: 12.5, fontWeight: '900' },
  cohortCefr: { color: '#6EE7B7', fontSize: 11, fontWeight: '800' },
  cohortDesc: { color: '#94A3B8', fontSize: 11, lineHeight: 16 },

  partPreviewList: { gap: 7, marginVertical: 2 },
  partPreviewItem: {
    backgroundColor: '#0B1120',
    padding: 10,
    borderRadius: 10,
    borderLeftWidth: 3,
    borderLeftColor: '#10B981',
  },
  partPreviewTitle: { color: '#7DD3FC', fontSize: 11, fontWeight: '900' },
  partPreviewSub: { color: '#CBD5E1', fontSize: 10.5, marginTop: 2 },

  input: {
    backgroundColor: '#0B1120',
    borderWidth: 1,
    borderColor: 'rgba(255,255,255,0.15)',
    borderRadius: 10,
    paddingHorizontal: 14,
    paddingVertical: 11,
    color: '#FFFFFF',
    fontSize: 13,
  },
  primaryBtn: { backgroundColor: '#10B981', paddingVertical: 14, borderRadius: 12, alignItems: 'center' },
  primaryBtnText: { color: '#020617', fontSize: 12, fontWeight: '900' },
  secondaryBtn: {
    backgroundColor: 'rgba(56,189,248,0.12)',
    paddingVertical: 14,
    borderRadius: 12,
    borderWidth: 1,
    borderColor: 'rgba(56,189,248,0.4)',
    alignItems: 'center',
  },
  secondaryBtnText: { color: '#7DD3FC', fontSize: 12, fontWeight: '900' },

  progressRow: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: 6 },
  stepPill: {
    backgroundColor: 'rgba(56,189,248,0.16)',
    color: '#7DD3FC',
    fontSize: 11,
    fontWeight: '900',
    paddingHorizontal: 10,
    paddingVertical: 4,
    borderRadius: 6,
  },
  seedPill: {
    backgroundColor: 'rgba(245,158,11,0.15)',
    color: '#FCD34D',
    fontSize: 10.5,
    fontWeight: '800',
    paddingHorizontal: 8,
    paddingVertical: 3,
    borderRadius: 6,
  },
  levelTargetPill: { color: '#6EE7B7', fontSize: 12, fontWeight: '800' },
  partHeading: { color: '#FFFFFF', fontSize: 16.5, fontWeight: '900' },
  partGuide: { color: '#94A3B8', fontSize: 12.5, lineHeight: 18 },
  promptBox: {
    backgroundColor: '#0B1120',
    padding: 16,
    borderRadius: 14,
    borderWidth: 1,
    borderColor: 'rgba(255,255,255,0.12)',
  },
  promptText: { color: '#FFFFFF', fontSize: 15.5, fontWeight: '800', lineHeight: 24 },

  gradingBox: { alignItems: 'center', paddingVertical: 20, gap: 10 },
  gradingText: { color: '#7DD3FC', fontSize: 13, fontWeight: '800', textAlign: 'center' },
  recordBtn: { backgroundColor: '#F43F5E', paddingVertical: 14, borderRadius: 12, alignItems: 'center' },
  recordBtnText: { color: '#FFFFFF', fontSize: 13, fontWeight: '900' },
  timerLive: { color: '#FDA4AF', fontSize: 20, fontWeight: '900' },
  micMeterTrack: {
    width: 240,
    height: 8,
    backgroundColor: '#0B1120',
    borderRadius: 99,
    overflow: 'hidden',
    borderWidth: 1,
    borderColor: 'rgba(255,255,255,0.1)',
  },
  micMeterFill: { height: '100%', borderRadius: 99 },
  micMeterHint: { color: '#CBD5E1', fontSize: 11.5, fontWeight: '700' },
  stopBtn: { backgroundColor: '#10B981', paddingVertical: 14, paddingHorizontal: 24, borderRadius: 12 },
  stopBtnText: { color: '#020617', fontSize: 13, fontWeight: '900' },

  certCard: {
    backgroundColor: '#111827',
    borderRadius: 18,
    borderWidth: 1.5,
    padding: 20,
    gap: 12,
  },
  certBadge: { color: '#10B981', fontSize: 11, fontWeight: '900', textAlign: 'center' },
  certStudentName: { color: '#FFFFFF', fontSize: 20, fontWeight: '900', textAlign: 'center' },
  certStudentCode: { color: '#94A3B8', fontSize: 12, textAlign: 'center', fontWeight: '700' },
  cefrLevelBox: {
    backgroundColor: '#0B1120',
    borderRadius: 14,
    borderWidth: 1.5,
    padding: 16,
    alignItems: 'center',
  },
  cefrLevelBig: { fontSize: 34, fontWeight: '900' },
  cefrLevelTitle: { color: '#FFFFFF', fontSize: 14, fontWeight: '800', marginTop: 4 },
  cefrScoreSub: { color: '#94A3B8', fontSize: 12, marginTop: 4 },

  qrRow: {
    flexDirection: 'row',
    gap: 14,
    backgroundColor: '#0B1120',
    borderWidth: 1,
    borderColor: 'rgba(255,255,255,0.08)',
    padding: 12,
    borderRadius: 14,
    alignItems: 'center',
  },
  qrTitle: { color: '#7DD3FC', fontSize: 12, fontWeight: '900', marginBottom: 4 },
  qrDesc: { color: '#CBD5E1', fontSize: 11.5, lineHeight: 17 },

  partResultRow: {
    backgroundColor: '#0B1120',
    padding: 14,
    borderRadius: 12,
    borderWidth: 1,
    borderColor: 'rgba(255,255,255,0.08)',
    gap: 6,
  },
  partResultTop: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' },
  partResultHeader: { color: '#FFFFFF', fontSize: 13, fontWeight: '900' },
  partResultScore: { color: '#10B981', fontSize: 13, fontWeight: '900' },
  partResultTranscript: { color: '#E2E8F0', fontSize: 12, fontStyle: 'italic' },
  ipaInlineBox: {
    backgroundColor: 'rgba(56,189,248,0.08)',
    borderWidth: 1,
    borderColor: 'rgba(56,189,248,0.3)',
    borderRadius: 8,
    padding: 9,
    gap: 3,
  },
  ipaInlineTitle: { color: '#7DD3FC', fontSize: 11, fontWeight: '900' },
  ipaInlineWords: { color: '#FDE68A', fontSize: 11, fontWeight: '700' },
  ipaInlineNote: { color: '#CBD5E1', fontSize: 11 },
  partResultFeedback: { color: '#6EE7B7', fontSize: 11.5, lineHeight: 17 },
});
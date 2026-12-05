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
  partNumber: 1 | 2 | 3;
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
    desc: 'Chủ đề quen thuộc (gia đình, trường học, sở thích, bạn bè), không đòi hỏi kiến thức xã hội vĩ mô.',
    previewParts: [
      {
        title: 'PART 1: KHỞI ĐỘNG & PHÁT ÂM CƠ BẢN (A1)',
        subtitle: 'Đọc câu ngắn 10–14 từ quen thuộc kiểm tra độ rõ âm tiết & âm cuối',
      },
      {
        title: 'PART 2: KỂ CHUYỆN & TÌNH HUỐNG QUEN THUỘC (A1–A2)',
        subtitle: 'Miêu tả sở thích, môn học, thú cưng hoặc hoạt động cuối tuần',
      },
      {
        title: 'PART 3: CHIA SẺ GÓC NHÌN CỦA EM (A2+–B1)',
        subtitle: 'Nêu ý kiến đơn giản gắn với đời sống học đường (học nhóm, thể thao, đọc sách...)',
      },
    ],
  },
  HIGH_SCHOOL: {
    id: 'HIGH_SCHOOL',
    badge: '🏫 THPT (15–18 tuổi)',
    label: 'Học sinh Cấp 3',
    cefrRange: 'A1 – C1',
    desc: 'Chủ đề đời sống học đường, công nghệ, định hướng tương lai & vấn đề xã hội vừa tầm tuổi teen (mở trần tới C1).',
    previewParts: [
      {
        title: 'PART 1: WARM-UP & PHONETICS (A1–B1)',
        subtitle: 'Đọc câu 14–20 từ kiểm tra âm vị IPA, nối âm và ngữ điệu tự nhiên',
      },
      {
        title: 'PART 2: SITUATIONAL CUE CARD (A2–B2)',
        subtitle: 'Xử lý tình huống học tập, hoạt động ngoại khóa & trải nghiệm cá nhân',
      },
      {
        title: 'PART 3: CRITICAL THINKING & REASONING (B1–C1)',
        subtitle: 'Lập luận đa chiều về các vấn đề gần gũi với thanh thiếu niên & tương lai',
      },
    ],
  },
  UNIVERSITY_ADULT: {
    id: 'UNIVERSITY_ADULT',
    badge: '🎓 ĐẠI HỌC / CAO ĐẲNG & NGƯỜI ĐI LÀM (18+)',
    label: 'Sinh viên / Người đi làm',
    cefrRange: 'A1 – C2 (Thích ứng tự động)',
    desc: 'Tự động điều chỉnh độ khó theo thực lực: hỗ trợ câu hỏi cơ bản (A1–A2) cho sinh viên không chuyên và mở trần C1–C2 cho sinh viên khá giỏi.',
    previewParts: [
      {
        title: 'PART 1: WARM-UP & IPA PHONETICS (A1–B1)',
        subtitle: 'Kiểm tra ngữ âm chuẩn IPA, nối âm & độ rõ âm cuối',
      },
      {
        title: 'PART 2: SITUATIONAL / EVERYDAY SPEAKING (A1–B2)',
        subtitle: 'Tự động điều chỉnh chủ đề từ giao tiếp đời sống (A1–A2) đến tình huống nghề nghiệp (B1–B2)',
      },
      {
        title: 'PART 3: OPINION & CRITICAL REASONING (A2–C2)',
        subtitle: 'Nêu quan điểm & lập luận phù hợp đúng dải năng lực thực tế của thí sinh',
      },
    ],
  },
};

// Ngân hàng biến thể dự phòng theo từng lứa tuổi (dùng khi mất mạng hoặc API sinh đề quá 7.5 giây)
const DYNAMIC_FALLBACK_POOLS: Record<
  AgeCohort,
  {
    part1: { sentence: string }[];
    part2: { promptEn: string; guideVi: string }[];
    part3: { promptEn: string; guideVi: string }[];
  }
> = {
  MIDDLE_SCHOOL: {
    part1: [
      { sentence: 'My friends and I usually play football after school on sunny afternoons.' },
      { sentence: 'Reading English storybooks helps me learn many new words every week.' },
      { sentence: 'My family always has dinner together and talks about our school day.' },
      { sentence: 'I love visiting the zoo on weekends to see elephants and colorful birds.' },
    ],
    part2: [
      {
        promptEn: 'Talk about your favorite subject at school and explain why you like it.',
        guideVi: 'Nói trong 20–35 giây: tên môn học yêu thích, thầy/cô dạy môn đó và điều làm em thấy vui khi học.',
      },
      {
        promptEn: 'Describe what you usually do on Sundays with your family or friends.',
        guideVi: 'Nói trong 20–35 giây: kể 2–3 hoạt động vào sáng/chiều Chủ nhật và cảm xúc của em.',
      },
      {
        promptEn: 'Talk about your favorite food or drink and when you usually have it.',
        guideVi: 'Nói trong 20–35 giây: tên món ăn/thức uống, hương vị của nó và người nấu hoặc mua cho em.',
      },
    ],
    part3: [
      {
        promptEn: 'Do you think studying in a group with friends is better than studying alone? Why?',
        guideVi: 'Nêu lựa chọn của em (học nhóm hay học một mình) và đưa ra 1–2 lý do đơn giản.',
      },
      {
        promptEn: 'Should students have more sports and music classes at school? Share your opinion.',
        guideVi: 'Nói rõ em đồng ý hay không và giải thích vì sao môn thể thao/âm nhạc giúp ích cho học sinh.',
      },
      {
        promptEn: 'Is it better to spend free time reading books or playing outdoor games? Why?',
        guideVi: 'So sánh nhẹ nhàng hai hoạt động và cho biết em thích hoạt động nào hơn.',
      },
    ],
  },
  HIGH_SCHOOL: {
    part1: [
      { sentence: 'Joining school clubs builds teamwork skills and creates unforgettable high school memories.' },
      { sentence: 'Balancing homework and enough sleep keeps teenagers healthy and focused in class.' },
      { sentence: 'Learning a foreign language opens doors to international scholarships and cultural exchange.' },
    ],
    part2: [
      {
        promptEn: 'Describe an extracurricular activity or school club you enjoy and explain what you learn from it.',
        guideVi: 'Trình bày 25–40 giây: tên hoạt động/CLB, tần suất tham gia và kỹ năng em học được.',
      },
      {
        promptEn: 'Talk about a memorable trip or school event you attended recently.',
        guideVi: 'Trình bày 25–40 giây: sự kiện diễn ra ở đâu, cùng với ai và điều đáng nhớ nhất.',
      },
    ],
    part3: [
      {
        promptEn:
          'How is Artificial Intelligence changing the way high school students study, and what skills remain irreplaceable by machines?',
        guideVi:
          'Phân tích hai mặt (cơ hội & rủi ro phụ thuộc AI), sử dụng từ nối học thuật (moreover, nevertheless, consequently...).',
      },
      {
        promptEn: 'Do you think high school students should use smartphones during break time at school? Why or why not?',
        guideVi: 'Nêu quan điểm rõ ràng, đưa ra 1 lợi ích và 1 hạn chế đối với học sinh THPT.',
      },
      {
        promptEn: 'How can teenagers manage stress before important exams effectively?',
        guideVi: 'Đề xuất 2 cách giảm căng thẳng mùa thi và giải thích tác dụng của chúng.',
      },
    ],
  },
  UNIVERSITY_ADULT: {
    part1: [
      { sentence: 'Technology connects students across the world and creates better career opportunities.' },
      { sentence: 'Effective communication and critical thinking are essential skills in modern workplaces.' },
      { sentence: 'Sustainable tourism protects local heritage while supporting community economic growth.' },
      { sentence: 'Continuous self-learning allows professionals to adapt quickly to rapid digital transformation.' },
    ],
    part2: [
      {
        promptEn:
          'Describe a useful digital tool or website you frequently use for studying or working, and explain why it is effective.',
        guideVi: 'Trình bày câu trả lời từ 25–45 giây, nêu rõ tên công cụ, lợi ích và ví dụ thực tế.',
      },
      {
        promptEn:
          'Describe a challenging task or team project you completed recently and how you solved problems during it.',
        guideVi: 'Trình bày 25–45 giây: bối cảnh dự án, khó khăn gặp phải và cách bạn phối hợp giải quyết.',
      },
      {
        promptEn:
          'Talk about a skill you plan to improve over the next year to support your future career.',
        guideVi: 'Trình bày 25–45 giây: tên kỹ năng, lý do cần thiết và kế hoạch rèn luyện cụ thể.',
      },
    ],
    part3: [
      {
        promptEn:
          'Should universities integrate AI speaking examiners into official graduation exams? Discuss both benefits and ethical risks.',
        guideVi: 'Nêu quan điểm phản biện đa chiều, sử dụng từ nối học thuật (furthermore, however, consequently...).',
      },
      {
        promptEn:
          'Does remote work improve employee productivity and work-life balance, or does it weaken company culture?',
        guideVi: 'Phân tích cả hai mặt tích cực và hạn chế, kèm ví dụ thực tế trong 40–60 giây.',
      },
      {
        promptEn:
          'Should governments invest more heavily in free public transport to reduce urban traffic and emissions?',
        guideVi: 'Lập luận có cấu trúc: quan điểm chính, tác động kinh tế - môi trường và giải pháp khả thi.',
      },
    ],
  },
};

// Kho câu hỏi cơ bản A1–A2 tự động kích hoạt khi sinh viên CĐ/ĐH (18+) làm Part 1 < 50 điểm
const ADULT_FOUNDATION_PART2_POOL = [
  {
    promptEn: 'Talk about your daily routine or what you usually do on weekends.',
    guideVi:
      'Nói đơn giản trong 20–30 giây: kể 2–3 hoạt động quen thuộc của bạn vào cuối tuần (ngủ dậy, đi cà phê, gặp bạn bè...).',
  },
  {
    promptEn: 'Describe your hometown or the city where you are studying right now.',
    guideVi: 'Nói đơn giản trong 20–30 giây: tên thành phố, thời tiết, đồ ăn hoặc điều bạn thích nhất ở đó.',
  },
  {
    promptEn: 'Talk about your favorite hobby or sport and how often you do it.',
    guideVi: 'Nói đơn giản trong 20–30 giây: tên sở thích, bạn thường làm cùng ai và vì sao bạn thích nó.',
  },
];

// Kho câu hỏi nêu ý kiến đơn giản A2–B1 tự động kích hoạt khi sinh viên CĐ/ĐH (18+) có điểm TB Part 1+2 < 55 điểm
const ADULT_FOUNDATION_PART3_POOL = [
  {
    promptEn: 'Do you prefer studying at home or in a library/coffee shop? Why?',
    guideVi: 'Nêu lựa chọn của bạn và giải thích 1–2 lý do ngắn gọn bằng câu đơn giản (20–35 giây).',
  },
  {
    promptEn: 'Is learning English important for your future job? Share your simple thoughts.',
    guideVi: 'Trả lời ngắn gọn (20–35 giây): tiếng Anh giúp ích gì cho công việc sau khi ra trường của bạn.',
  },
  {
    promptEn: 'Do you prefer traveling alone or traveling with friends and family? Why?',
    guideVi: 'Nêu sở thích của bạn và 1–2 lý do đơn giản (20–35 giây).',
  },
];

function buildFallbackExamParts(cohort: AgeCohort): AssessmentPart[] {
  const pool = DYNAMIC_FALLBACK_POOLS[cohort];
  const p1 = pool.part1[Math.floor(Math.random() * pool.part1.length)];
  const p2 = pool.part2[Math.floor(Math.random() * pool.part2.length)];
  const p3 = pool.part3[Math.floor(Math.random() * pool.part3.length)];

  if (cohort === 'MIDDLE_SCHOOL') {
    return [
      {
        partNumber: 1,
        title: 'PART 1: KHỞI ĐỘNG & PHÁT ÂM (A1)',
        subtitle: 'Kiểm tra độ rõ âm tiết & phát âm từ vựng quen thuộc',
        stationType: 'STATION_1',
        targetLevel: 'A1',
        promptEn: `Please read aloud clearly: "${p1.sentence}"`,
        guideVi: 'Đọc to, rõ ràng từng từ trong câu tiếng Anh phía trên.',
      },
      {
        partNumber: 2,
        title: 'PART 2: KỂ CHUYỆN & TÌNH HUỐNG QUEN THUỘC (A1–A2)',
        subtitle: 'Diễn đạt về cuộc sống, trường lớp & sở thích',
        stationType: 'STATION_2',
        targetLevel: 'A2',
        promptEn: p2.promptEn,
        guideVi: p2.guideVi,
      },
      {
        partNumber: 3,
        title: 'PART 3: CHIA SẺ GÓC NHÌN CỦA EM (A2+–B1)',
        subtitle: 'Nêu ý kiến & lý do đơn giản gắn với lứa tuổi học sinh',
        stationType: 'STATION_4',
        targetLevel: 'B1',
        promptEn: p3.promptEn,
        guideVi: p3.guideVi,
      },
    ];
  }

  if (cohort === 'HIGH_SCHOOL') {
    return [
      {
        partNumber: 1,
        title: 'PART 1: WARM-UP & PHONETICS (A1–B1)',
        subtitle: 'Kiểm tra ngữ âm chuẩn IPA & độ rõ âm tiết',
        stationType: 'STATION_1',
        targetLevel: 'B1',
        promptEn: `Please read aloud clearly: "${p1.sentence}"`,
        guideVi: 'Đọc to, tròn vành rõ chữ câu tiếng Anh phía trên với ngữ điệu tự nhiên.',
      },
      {
        partNumber: 2,
        title: 'PART 2: SITUATIONAL CUE CARD (A2–B2)',
        subtitle: 'Kể chuyện & xử lý tình huống học đường',
        stationType: 'STATION_2',
        targetLevel: 'B2',
        promptEn: p2.promptEn,
        guideVi: p2.guideVi,
      },
      {
        partNumber: 3,
        title: 'PART 3: CRITICAL THINKING & REASONING (B1–C1)',
        subtitle: 'Trình bày quan điểm & lập luận đa chiều phù hợp lứa tuổi THPT',
        stationType: 'STATION_4',
        targetLevel: 'C1',
        promptEn: p3.promptEn,
        guideVi: p3.guideVi,
      },
    ];
  }

  return [
    {
      partNumber: 1,
      title: 'PART 1: WARM-UP & IPA PHONETICS (A1–B1)',
      subtitle: 'Kiểm tra ngữ âm cơ bản & độ rõ âm vị IPA',
      stationType: 'STATION_1',
      targetLevel: 'A2',
      promptEn: `Please read aloud clearly: "${p1.sentence}"`,
      guideVi: 'Đọc to, tròn vành rõ chữ câu tiếng Anh phía trên với ngữ điệu tự nhiên.',
    },
    {
      partNumber: 2,
      title: 'PART 2: SITUATIONAL CUE CARD (B1–B2)',
      subtitle: 'Xử lý tình huống & Diễn đạt mạch lạc',
      stationType: 'STATION_2',
      targetLevel: 'B2',
      promptEn: p2.promptEn,
      guideVi: p2.guideVi,
    },
    {
      partNumber: 3,
      title: 'PART 3: CRITICAL REASONING & FLUENCY (B2–C2)',
      subtitle: 'Tư duy phản biện & Lập luận nâng cao',
      stationType: 'STATION_4',
      targetLevel: 'C1',
      promptEn: p3.promptEn,
      guideVi: p3.guideVi,
    },
  ];
}

function mapScoreToCefr(avgScore: number): { level: string; title: string; color: string } {
  if (avgScore >= 92) return { level: 'C2', title: 'Mastery / Native-Like Speaker', color: '#38BDF8' };
  if (avgScore >= 82) return { level: 'C1', title: 'Advanced Academic & Debate Speaker', color: '#10B981' };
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

  // Sinh bộ đề độc bản tức thì theo lứa tuổi (chống lộ đề)
  const handleStartExam = async () => {
    if (!studentName.trim() || !studentCode.trim()) {
      setErrorMsg('⚠️ Vui lòng nhập đầy đủ Họ tên và Mã số học sinh / sinh viên để cấp chứng nhận CEFR!');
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
      const timeoutId = setTimeout(() => controller.abort(), 7500);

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

      if (data?.part1_readAloud?.sentence && data?.part2_situational?.questionEn && data?.part3_critical?.motionEn) {
        const dynamicParts: AssessmentPart[] = [
          {
            ...fallbackParts[0],
            promptEn: `Please read aloud clearly: "${String(data.part1_readAloud.sentence).trim()}"`,
            guideVi: data.part1_readAloud.instructionVi || fallbackParts[0].guideVi,
          },
          {
            ...fallbackParts[1],
            promptEn: String(data.part2_situational.questionEn).trim(),
            guideVi: data.part2_situational.hintVi || fallbackParts[1].guideVi,
          },
          {
            ...fallbackParts[2],
            promptEn: String(data.part3_critical.motionEn).trim(),
            guideVi: data.part3_critical.hintVi || fallbackParts[2].guideVi,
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
        fd.append('audio', audioBlob, `cefr_part_${currentPart.partNumber}.${fileExt}`);
        fd.append(
          'prompt',
          currentPart.partNumber === 1
            ? currentPart.promptEn
            : `Mode: FREE_SPEECH | Cohort: ${ageCohort} | CEFR Assessment Part ${currentPart.partNumber}: ${currentPart.promptEn}`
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
          // 1. Vừa xong Part 1 (partIdx === 0): Nếu sinh viên CĐ/ĐH (18+) đạt < 50đ -> Hạ Part 2 xuống mức A1–A2 thân thiện
          if (partIdx === 0 && ageCohort === 'UNIVERSITY_ADULT' && newRecord.score < 50) {
            const chosenBasicP2 =
              ADULT_FOUNDATION_PART2_POOL[Math.floor(Math.random() * ADULT_FOUNDATION_PART2_POOL.length)];
            setExamParts((prev) =>
              prev.map((item, idx) =>
                idx === 1
                  ? {
                      ...item,
                      title: 'PART 2: EVERYDAY CONVERSATION (A1–A2)',
                      targetLevel: 'A2',
                      promptEn: chosenBasicP2.promptEn,
                      guideVi: chosenBasicP2.guideVi,
                    }
                  : item
              )
            );
          }

          // 2. Vừa xong Part 2 (partIdx === 1): Điều chỉnh Part 3 theo điểm trung bình Part 1 + Part 2
          if (partIdx === 1) {
            const p12Avg = (updatedList[0].score + newRecord.score) / 2;

            // Học sinh Cấp 2 điểm thấp (< 45đ) -> hạ nhẹ câu hỏi Part 3 cho vừa sức
            if (ageCohort === 'MIDDLE_SCHOOL' && p12Avg < 45) {
              setExamParts((prev) =>
                prev.map((item, idx) =>
                  idx === 2
                    ? {
                        ...item,
                        title: 'PART 3: CHIA SẺ SỞ THÍCH CÁ NHÂN (A1–A2)',
                        targetLevel: 'A2',
                        promptEn: 'What do you like doing after school, and who do you usually do it with?',
                        guideVi:
                          'Kể 2 hoạt động em thích làm sau giờ học (chơi thể thao, nghe nhạc, vẽ tranh...) trong 15–25 giây.',
                      }
                    : item
                )
              );
            }

            // Học sinh THPT xuất sắc (>= 80đ ở Part 1+2) -> mở câu hỏi lập luận học thuật chuẩn C1
            if (ageCohort === 'HIGH_SCHOOL' && p12Avg >= 80) {
              setExamParts((prev) =>
                prev.map((item, idx) =>
                  idx === 2
                    ? {
                        ...item,
                        title: 'PART 3: ADVANCED CRITICAL REASONING (C1)',
                        targetLevel: 'C1',
                        promptEn:
                          'How is Artificial Intelligence reshaping the way high school students learn, and which human skills remain irreplaceable?',
                        guideVi:
                          'Lập luận phản biện đa chiều chuẩn C1 (40–60 giây), sử dụng từ nối học thuật (moreover, nevertheless, consequently...).',
                      }
                    : item
                )
              );
            }

            // Sinh viên CĐ/ĐH không chuyên / mất gốc (< 55đ ở Part 1+2) -> Hạ Part 3 xuống mức A2–B1 gần gũi
            if (ageCohort === 'UNIVERSITY_ADULT' && p12Avg < 55) {
              const chosenBasicP3 =
                ADULT_FOUNDATION_PART3_POOL[Math.floor(Math.random() * ADULT_FOUNDATION_PART3_POOL.length)];
              setExamParts((prev) =>
                prev.map((item, idx) =>
                  idx === 2
                    ? {
                        ...item,
                        title: 'PART 3: PERSONAL OPINION & PREFERENCE (A2–B1)',
                        targetLevel: 'B1',
                        promptEn: chosenBasicP3.promptEn,
                        guideVi: chosenBasicP3.guideVi,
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
    const p1Score = Math.round(Number(results.find((r) => r.part === 1)?.score ?? results[0]?.score ?? avgScore));
    const p2Score = Math.round(Number(results.find((r) => r.part === 2)?.score ?? results[1]?.score ?? avgScore));
    const p3Score = Math.round(Number(results.find((r) => r.part === 3)?.score ?? results[2]?.score ?? avgScore));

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
      badge_title: `${lockedCefr.level} Certified Speaker`,
    };

    if (existingProf?.id) {
      await supabase.from('profiles').update(profilePayload).eq('id', existingProf.id);
    } else {
      await supabase.from('profiles').insert([profilePayload]);
    }

    await supabase.from('matches').insert([
      {
        round_name: `CEFR Official Assessment (${lockedCefr.level})`,
        mode: 'SOLO',
        cefr_level: lockedCefr.level,
        player1_code: cleanCode,
        player1_name: `${cleanName} (${cleanCode})`,
        player1_score: avgScore,
        player1_cefr: lockedCefr.level,
        final_score: avgScore,
        winner_code: cleanCode,
        prompt_data: {
          motion_en: `Dynamic 3-Part CEFR Placement Test [${ageCohort}] • Seed: ${examSeed}`,
          age_cohort: ageCohort,
          exam_seed: examSeed,
          parts: results,
          avg_wpm: avgWpm,
        },
        ai_feedback: {
          vi: `Chứng nhận đạt chuẩn CEFR ${lockedCefr.level} (${avgScore}/100đ • Nhóm ${AGE_COHORT_CONFIG[ageCohort].label}) • Part 1: ${p1Score}đ, Part 2: ${p2Score}đ, Part 3: ${p3Score}đ.`,
          en: `Certified CEFR Level ${lockedCefr.level} (${avgScore}/100) • Part 1: ${p1Score}, Part 2: ${p2Score}, Part 3: ${p3Score}.`,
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
          <Text style={styles.headerTitle}>🎓 KIỂM ĐỊNH NĂNG LỰC NÓI CHUẨN CEFR</Text>
          <View style={styles.badgeTag}>
            <Text style={styles.badgeTagText}>DYNAMIC • ANTI-LEAK</Text>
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
              <Text style={styles.eyebrow}>🔬 CAMBRIDGE CEFR & GEMINI IPA PLACEMENT</Text>
              <Text style={styles.cardTitle}>Bài Kiểm Tra Xếp Hạng Năng Lực Nói (A1 – C2)</Text>
              <Text style={styles.cardSub}>
                Hệ thống tự động sinh bộ đề độc bản ngay khi bắt đầu (không lặp đề) và điều chỉnh độ khó phù hợp từng lứa tuổi:
              </Text>

              {/* BỘ CHỌN LỨA TUỔI / ĐỐI TƯỢNG */}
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

              {/* XEM TRƯỚC CẤU TRÚC 3 PHẦN TƯƠNG ỨNG LỨA TUỔI */}
              <View style={styles.partPreviewList}>
                {activeCohortMeta.previewParts.map((p, idx) => (
                  <View key={idx} style={styles.partPreviewItem}>
                    <Text style={styles.partPreviewTitle}>{p.title}</Text>
                    <Text style={styles.partPreviewSub}>{p.subtitle}</Text>
                  </View>
                ))}
              </View>

              <Text style={styles.sectionLabel}>2. Thông Tin Thí Sinh Cấp Chứng Nhận:</Text>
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
                  🚀 SINH ĐỀ ĐỘC BẢN & BẮT ĐẦU KIỂM ĐỊNH ({activeCohortMeta.label.toUpperCase()})
                </Text>
              </TouchableOpacity>
            </View>
          )}

          {step === 'GENERATING' && (
            <View style={[styles.card, { alignItems: 'center', paddingVertical: 40 }]}>
              <ActivityIndicator size="large" color="#10B981" />
              <Text style={styles.gradingText}>
                ⚡ ĐANG SINH BỘ ĐỀ ĐỘC BẢN CHO {activeCohortMeta.label.toUpperCase()}...
              </Text>
              <Text style={styles.cardSub}>
                Đang khởi tạo 3 câu hỏi mới theo chuẩn {activeCohortMeta.cefrRange} để đảm bảo công bằng tuyệt đối.
              </Text>
            </View>
          )}

          {step === 'TESTING' && currentPart && (
            <View style={styles.card}>
              <View style={styles.progressRow}>
                <Text style={styles.stepPill}>
                  PHẦN {currentPart.partNumber} / {examParts.length}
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
                    🤖 AI ĐANG PHÂN TÍCH ÂM VỊ IPA & CHẤM PHẦN {currentPart.partNumber}...
                  </Text>
                </View>
              ) : !isRecording ? (
                <TouchableOpacity style={styles.recordBtn} onPress={startRecordingPart}>
                  <Text style={styles.recordBtnText}>
                    🎙️ BẮT ĐẦU GHI ÂM PHẦN {currentPart.partNumber}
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
                      ⏹ HOÀN THÀNH & NỘP PHẦN {currentPart.partNumber}
                    </Text>
                  </TouchableOpacity>
                </View>
              )}
            </View>
          )}

          {step === 'RESULT' && (
            <View style={[styles.certCard, { borderColor: finalCefr.color }]}>
              <Text style={styles.certBadge}>
                🏅 VIPESPEAK ARENA • CHỨNG NHẬN NĂNG LỰC NÓI CHUẨN CEFR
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
                <Text style={styles.cefrScoreSub}>Điểm tổng hợp: {overallAvg} / 100 điểm</Text>
              </View>

              {Platform.OS === 'web' && (
                <View style={styles.qrRow}>
                  {React.createElement('img', {
                    src: qrImageUrl,
                    alt: 'CEFR Verification QR',
                    style: { width: 100, height: 100, borderRadius: 10, backgroundColor: '#FFF', padding: 4 },
                  })}
                  <View style={{ flex: 1, justifyContent: 'center' }}>
                    <Text style={styles.qrTitle}>🔍 MÃ QR XÁC THỰC HỘ CHIẾU SPEAK-ID</Text>
                    <Text style={styles.qrDesc}>
                      Quét mã QR để kiểm tra tính hợp lệ của chứng nhận CEFR {finalCefr.level} trên hệ sinh thái VipeSpeak Arena.
                    </Text>
                  </View>
                </View>
              )}

              {partResults.map((r) => (
                <View key={r.part} style={styles.partResultRow}>
                  <View style={styles.partResultTop}>
                    <Text style={styles.partResultHeader}>Part {r.part}</Text>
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
  headerTitle: { color: '#FFFFFF', fontSize: 14, fontWeight: '900', textAlign: 'center', flex: 1 },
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

  partPreviewList: { gap: 8, marginVertical: 2 },
  partPreviewItem: {
    backgroundColor: '#0B1120',
    padding: 11,
    borderRadius: 10,
    borderLeftWidth: 3,
    borderLeftColor: '#10B981',
  },
  partPreviewTitle: { color: '#7DD3FC', fontSize: 11.5, fontWeight: '900' },
  partPreviewSub: { color: '#CBD5E1', fontSize: 11, marginTop: 2 },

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
  primaryBtnText: { color: '#020617', fontSize: 12.5, fontWeight: '900' },
  secondaryBtn: {
    backgroundColor: 'rgba(56,189,248,0.12)',
    paddingVertical: 14,
    borderRadius: 12,
    borderWidth: 1,
    borderColor: 'rgba(56,189,248,0.4)',
    alignItems: 'center',
  },
  secondaryBtnText: { color: '#7DD3FC', fontSize: 12.5, fontWeight: '900' },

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
  partHeading: { color: '#FFFFFF', fontSize: 17, fontWeight: '900' },
  partGuide: { color: '#94A3B8', fontSize: 12.5, lineHeight: 18 },
  promptBox: {
    backgroundColor: '#0B1120',
    padding: 16,
    borderRadius: 14,
    borderWidth: 1,
    borderColor: 'rgba(255,255,255,0.12)',
  },
  promptText: { color: '#FFFFFF', fontSize: 16, fontWeight: '800', lineHeight: 24 },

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
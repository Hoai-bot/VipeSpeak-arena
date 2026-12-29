// api/grade-audio.ts (VipeSpeak-Arena - Balanced Synced Criteria + Bilingual vi/en + TelemetryV2)
export const config = {
  runtime: 'edge',
};

// =========================================================================
// 🎯 MODULE TỪ ĐIỂN BẪY NGỮ ÂM (SELF-CONTAINED FOR VERCEL EDGE RUNTIME)
// =========================================================================
export interface PhoneticTrapRule {
  id: string;
  pair: [string, string];
  trapKeywords: string[];
  scoreCap: number;
  feedbackVi: string;
  feedbackEn: string;
}

export const PHONETIC_TRAPS: PhoneticTrapRule[] = [
  {
    id: 'leave_live_laiv',
    pair: ['leave', 'live'],
    trapKeywords: ['alive', 'life', 'line', 'live stream', 'live music'],
    scoreCap: 65,
    feedbackVi: '⚠️ Chú ý: Từ "live" trong bài tập này là động từ, phát âm âm ngắn là /lɪv/ (như "lip"), không phát âm là /laɪv/ (như trong "livestream"). Hãy thử lại!',
    feedbackEn: '⚠️ Note: "live" here is a verb pronounced with a short /ɪ/ sound (/lɪv/, like "lip"), not /laɪv/ (as in "livestream"). Please try again!',
  },
  {
    id: 'vine_fine_short_vowel',
    pair: ['vine', 'fine'],
    trapKeywords: ['vin', 'fin', 'thin', 'pin', 'been', 'win'],
    scoreCap: 65,
    feedbackVi: '⚠️ Chú ý: Cặp từ "vine - fine" có nguyên âm đôi /aɪ/ (đọc là /vaɪn/ và /faɪn/). Bạn vừa phát âm thành âm ngắn /vɪn/ - /fɪn/. Hãy mở rộng khẩu hình và kéo dài âm /aɪ/ nhé!',
    feedbackEn: '⚠️ Note: "vine" and "fine" use the diphthong /aɪ/ (/vaɪn/ and /faɪn/), not the short vowel /ɪ/ (/vɪn/ - /fɪn/). Open your mouth wider and glide into /aɪ/.',
  },
  {
    id: 'vine_fine_french_suffix',
    pair: ['vine', 'fine'],
    trapKeywords: [
      'vina', 'fina', 'vinay', 'finay', 'vienna',
      'venice', 'finer', 'vener', 'vi ne', 'phi ne'
    ],
    scoreCap: 60,
    feedbackVi: '⚠️ Chú ý: Đuôi "-e" trong "vine" và "fine" là âm câm! Từ này chỉ có 1 âm tiết, phát âm là /vaɪn/ và /faɪn/ (không đọc tách thành 2 âm tiết). Hãy ngắt dứt khoát ở âm cuối /n/ nhé!',
    feedbackEn: '⚠️ Note: The final "-e" in "vine" and "fine" is silent! Pronounce each as a single syllable (/vaɪn/ and /faɪn/), ending crisply on /n/.',
  },
  {
    id: 'sheep_ship_confusion',
    pair: ['sheep', 'ship'],
    trapKeywords: ['shit', 'cheap', 'chip'],
    scoreCap: 65,
    feedbackVi: '⚠️ Chú ý: Phân biệt rõ âm /iː/ kéo dài môi dẹt trong "sheep" và âm /ɪ/ ngắn dứt khoát trong "ship".',
    feedbackEn: '⚠️ Note: Clearly contrast the long tense vowel /iː/ in "sheep" with the short lax vowel /ɪ/ in "ship".',
  },
  {
    id: 'bed_bad_confusion',
    pair: ['bed', 'bad'],
    trapKeywords: ['bat', 'bet', 'back'],
    scoreCap: 65,
    feedbackVi: '⚠️ Chú ý: "bed" có nguyên âm /e/ mở vừa phải, còn "bad" có nguyên âm bẹt /æ/ hạ cằm sâu.',
    feedbackEn: '⚠️ Note: "bed" uses the mid-front vowel /e/, whereas "bad" uses the open-front vowel /æ/ with a lower jaw drop.',
  },
  {
    id: 'think_sink_dental',
    pair: ['think', 'sink'],
    trapKeywords: ['thing', 'sing', 'tin', 'sin'],
    scoreCap: 65,
    feedbackVi: '⚠️ Chú ý: Âm /θ/ trong "think" cần đặt đầu lưỡi giữa hai hàm răng và thổi hơi, tránh phát âm thành /s/ ("sink") hoặc /t/ ("tin").',
    feedbackEn: '⚠️ Note: For /θ/ in "think", place your tongue tip lightly between your teeth and blow air rather than substituting /s/ ("sink") or /t/ ("tin").',
  },
  {
    id: 'lead_read_confusion',
    pair: ['lead', 'read'],
    trapKeywords: [
      'led', 'rid', 'red', 'lid', 'lit',
      'led rid', 'red rid', 'let read', 'let rid'
    ],
    scoreCap: 65,
    feedbackVi: '⚠️ Chú ý: Cả "lead" và "read" ở thì hiện tại đều có nguyên âm dài /iː/ (đọc là /liːd/ và /riːd/). Bạn vừa phát âm thành âm ngắn /led/ hoặc /rɪd/. Hãy kéo dài âm /iː/ nhé!',
    feedbackEn: '⚠️ Note: Both "lead" (/liːd/) and "read" (/riːd/) in the present tense require the long /iː/ vowel rather than short /e/ or /ɪ/.',
  },
  {
    id: 'men_man_confusion',
    pair: ['men', 'man'],
    trapKeywords: [
      'man man', 'men men', 'two man', 'a men'
    ],
    scoreCap: 65,
    feedbackVi: '⚠️ Chú ý: Phân biệt rõ âm /e/ (trong "men") và âm /æ/ (trong "man" - hạ quai hàm sâu). AI hiện đang nghe cả hai từ thành cùng một âm!',
    feedbackEn: '⚠️ Note: Contrast /e/ in "men" with /æ/ in "man" (drop your jaw lower for /æ/). Both words currently sound identical.',
  },
  {
    id: 'cat_cut_confusion',
    pair: ['cat', 'cut'],
    trapKeywords: [
      'cat cat', 'cut cut', 'cot', 'caught'
    ],
    scoreCap: 65,
    feedbackVi: '⚠️ Chú ý: Phân biệt rõ âm /æ/ (trong "cat") và âm /ʌ/ (trong "cut"). AI hiện đang nghe cả hai từ thành cùng một âm!',
    feedbackEn: '⚠️ Note: Distinguish the front vowel /æ/ in "cat" from the central vowel /ʌ/ in "cut". Both currently sound like the same vowel.',
  },
  {
    id: 'zoo_sue_voicing',
    pair: ['zoo', 'sue'],
    trapKeywords: [
      'sue sue', 'zoo zoo', 'so sue', 'sue zoo', 'zou', 'su'
    ],
    scoreCap: 65,
    feedbackVi: '⚠️ Chú ý: Phân biệt rõ âm /z/ trong "zoo" (rung dây thanh quản) và âm /s/ trong "sue" (âm gió không rung), kết hợp nguyên âm dài /uː/.',
    feedbackEn: '⚠️ Note: Contrast the voiced /z/ in "zoo" (vocal cord vibration) with the voiceless /s/ in "sue", keeping the long /uː/ vowel in both.',
  }
];

export function detectPhoneticTrap(
  wordA: string,
  wordB: string,
  spokenWords: string[],
  rawTranscript: string
): PhoneticTrapRule | null {
  const wA = wordA.toLowerCase().trim();
  const wB = wordB.toLowerCase().trim();
  const lowerTranscript = rawTranscript.toLowerCase();

  for (const trap of PHONETIC_TRAPS) {
    const isTargetMatch =
      (trap.pair[0] === wA && trap.pair[1] === wB) ||
      (trap.pair[0] === wB && trap.pair[1] === wA);

    if (isTargetMatch) {
      const isTrapped = trap.trapKeywords.some((keyword) => {
        if (keyword.includes(' ')) {
          return lowerTranscript.includes(keyword);
        }
        return spokenWords.includes(keyword);
      });

      if (isTrapped) {
        return trap;
      }
    }
  }

  return null;
}

// =========================================================================
// 🎓 ĐỒNG BỘ ĐIỂM TỔNG THEO ĐÚNG 6 TIÊU CHÍ RUBRICS (KHÔNG CẮT NGANG TRẦN)
// =========================================================================
function finalizeCalibratedScore(rawScore: number): number {
  return Math.max(15, Math.min(100, Math.round(rawScore)));
}

export interface SyncedCriteriaInput {
  pronunciation: number;
  intonation: number;
  fluency: number;
  vocab: number;
  grammar: number;
  content: number;
  wordCount: number;
  targetMinWords: number;
  hasMainVerb: boolean;
  isFreeSpeechMode: boolean;
  isOffTopic: boolean;
  isParroting: boolean;
  isEn: boolean;
  weights?: {
    pronunciation: number;
    intonation: number;
    fluency: number;
    vocab: number;
    grammar: number;
    content: number;
  };
}

export interface SyncedCriteriaOutput {
  score: number;
  criteria: {
    pronunciation: number;
    intonation: number;
    vocabulary: number;
    grammar: number;
    fluency: number;
    content: number;
  };
  penaltyNote: string;
}

export function applySyncedCriteriaAndScore(input: SyncedCriteriaInput): SyncedCriteriaOutput {
  let finalContent = input.content;
  let finalFluency = input.fluency;
  let finalVocab = input.vocab;
  let penaltyNote = '';
  const isEn = input.isEn;

  if (input.isOffTopic) {
    finalContent = Math.min(25, finalContent);
    finalVocab = Math.min(35, finalVocab);
    penaltyNote = isEn
      ? '⚠️ Off-topic response: Content and Vocabulary scores have been adjusted accordingly.'
      : '⚠️ Bài nói lệch chủ đề nên điểm Nội dung & Từ vựng đã được trừ tương ứng.';
  } else if (input.isParroting) {
    finalContent = Math.min(30, finalContent);
    finalVocab = Math.min(35, finalVocab);
    penaltyNote = isEn
      ? '⚠️ You mostly repeated the prompt question: Content and Vocabulary scores have been reduced.'
      : '⚠️ Bạn mới chỉ lặp lại đề bài nên điểm Nội dung & Từ vựng đã bị trừ.';
  } else if (input.isFreeSpeechMode) {
    if (input.wordCount < 8 || !input.hasMainVerb) {
      finalContent = Math.min(40, finalContent);
      finalFluency = Math.min(42, finalFluency);
      penaltyNote = isEn
        ? `⚠️ Response is too short (${input.wordCount} words) or missing a main verb: Content and Fluency scores were deducted.`
        : `⚠️ Câu quá ngắn (${input.wordCount} từ) hoặc thiếu động từ chính nên Nội dung & Trôi chảy bị trừ.`;
    } else if (input.wordCount < 14) {
      finalContent = Math.min(58, finalContent);
      finalFluency = Math.min(60, finalFluency);
      penaltyNote = isEn
        ? `⚠️ Very short response (${input.wordCount} words). Add 1–2 more sentences to raise Content and Fluency.`
        : `⚠️ Bài nói còn rất ngắn (${input.wordCount} từ). Hãy mở rộng thêm 1–2 câu để nâng điểm Nội dung & Trôi chảy.`;
    } else if (input.wordCount < input.targetMinWords) {
      const shortPenalty = Math.round(((input.targetMinWords - input.wordCount) / input.targetMinWords) * 18);
      finalContent = Math.max(58, finalContent - shortPenalty);
      finalFluency = Math.max(62, finalFluency - Math.round(shortPenalty * 0.6));
      penaltyNote = isEn
        ? `Response is slightly brief (${input.wordCount}/${input.targetMinWords} recommended words); minor adjustment applied to Content & Fluency.`
        : `Bài nói hơi ngắn (${input.wordCount}/${input.targetMinWords} từ khuyến nghị) nên đã trừ nhẹ điểm Nội dung & Trôi chảy.`;
    }
  }

  const w = input.weights || {
    pronunciation: 0.24,
    intonation: 0.18,
    fluency: 0.16,
    vocab: 0.14,
    grammar: 0.14,
    content: 0.14,
  };

  const score = finalizeCalibratedScore(
    input.pronunciation * w.pronunciation +
    input.intonation * w.intonation +
    finalFluency * w.fluency +
    finalVocab * w.vocab +
    input.grammar * w.grammar +
    finalContent * w.content
  );

  return {
    score,
    criteria: {
      pronunciation: input.pronunciation,
      intonation: input.intonation,
      vocabulary: finalVocab,
      grammar: input.grammar,
      fluency: finalFluency,
      content: finalContent,
    },
    penaltyNote,
  };
}

// =========================================================================
// 📊 MODULE GHI LOG TELEMETRY V2 (CHẠY CHUẨN TRÊN VERCEL EDGE RUNTIME)
// =========================================================================
export interface GradingTelemetryPayload {
  appSource?: 'ACADEMY' | 'ARENA';
  studentCode?: string;
  stationType?: string;
  cefrLevel?: string;
  providerUsed?: string;
  audioSizeBytes?: number;
  durationSec?: number;
  wordCount?: number;
  wpm?: number | null;
  avgLogprob?: number;
  score?: number;
  isOffTopic?: boolean;
  isParroting?: boolean;
  errorCount?: number;
  transcript?: string;
  errorWords?: any[];
  feedback?: string;
  status?: 'OK' | 'EMPTY_STT' | 'STT_ERROR' | 'TOO_SHORT';
  errorMessage?: string;
}

export async function logGradingTelemetryV2(payload: GradingTelemetryPayload): Promise<void> {
  const supabaseUrl = (process.env.SUPABASE_URL || process.env.EXPO_PUBLIC_SUPABASE_URL || '').trim();
  const supabaseKey = (process.env.SUPABASE_SERVICE_ROLE_KEY || '').trim();

  if (!supabaseUrl || !supabaseKey) {
    console.error('[TelemetryV2-Arena] Thiếu SUPABASE_URL hoặc SUPABASE_SERVICE_ROLE_KEY');
    return;
  }

  try {
    const res = await fetch(`${supabaseUrl}/rest/v1/grading_telemetry_logs`, {
      method: 'POST',
      headers: {
        apikey: supabaseKey,
        Authorization: `Bearer ${supabaseKey}`,
        'Content-Type': 'application/json',
        Prefer: 'return=minimal',
      },
      body: JSON.stringify({
        app_source: payload.appSource || 'ARENA',
        student_code: payload.studentCode || null,
        station_type: payload.stationType || null,
        cefr_level: payload.cefrLevel || null,
        provider_used: payload.providerUsed || null,
        audio_size_bytes: payload.audioSizeBytes ?? null,
        duration_sec: payload.durationSec ?? null,
        word_count: payload.wordCount ?? null,
        wpm: payload.wpm ?? null,
        avg_logprob: payload.avgLogprob ?? null,
        score: payload.score ?? null,
        is_off_topic: Boolean(payload.isOffTopic),
        is_parroting: Boolean(payload.isParroting),
        error_count: payload.errorCount ?? 0,
        transcript: payload.transcript || null,
        error_words: payload.errorWords || [],
        feedback: payload.feedback || null,
        status: payload.status || 'OK',
        error_message: payload.errorMessage || null,
      }),
    });

    if (!res.ok) {
      const errText = await res.text();
      console.error(`[TelemetryV2-Arena] Supabase HTTP ${res.status}:`, errText);
    }
  } catch (err: any) {
    console.error('[TelemetryV2-Arena] Fetch error:', err?.message || err);
  }
}

// =========================================================================
// 🛡️ BỘ ĐỆM RATE-LIMIT PHÒNG THI TẬP TRUNG (150 YÊU CẦU / 60 GIÂY / IP NAT)
// =========================================================================
interface RateLimitBucket {
  count: number;
  resetTime: number;
}
const rateLimitMap = new Map<string, RateLimitBucket>();
const RATE_LIMIT_WINDOW_MS = 60 * 1000;
const MAX_REQUESTS_PER_WINDOW = 150;

function checkRateLimit(clientIp: string): { allowed: boolean; remaining: number } {
  const now = Date.now();
  const bucket = rateLimitMap.get(clientIp);

  if (!bucket || now > bucket.resetTime) {
    rateLimitMap.set(clientIp, { count: 1, resetTime: now + RATE_LIMIT_WINDOW_MS });
    return { allowed: true, remaining: MAX_REQUESTS_PER_WINDOW - 1 };
  }

  if (bucket.count >= MAX_REQUESTS_PER_WINDOW) {
    return { allowed: false, remaining: 0 };
  }

  bucket.count += 1;
  return { allowed: true, remaining: MAX_REQUESTS_PER_WINDOW - bucket.count };
}

// =========================================================================
// ⏱️ FETCH CÓ TIMEOUT CHỐNG TREO KHI NỘP BÀI RELAY / MẠNG CHẬM
// =========================================================================
async function fetchWithTimeout(url: string, options: RequestInit, timeoutMs: number): Promise<Response> {
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), timeoutMs);
  try {
    return await fetch(url, { ...options, signal: controller.signal });
  } finally {
    clearTimeout(timer);
  }
}

// =========================================================================
// 🔄 BỘ QUẢN LÝ XOAY VÒNG MULTI-KEY GROQ + FALLBACK GEMINI API
// =========================================================================
function getGroqKeyPool(): string[] {
  const multiKeys = (process.env.GROQ_API_KEYS || '')
    .split(',')
    .map((k) => k.trim())
    .filter(Boolean);
  const singleKeys = [process.env.GROQ_API_KEY, process.env.GROQ_API_KEY_NEW]
    .map((k) => (k || '').trim())
    .filter(Boolean);

  const uniqueKeys = Array.from(new Set([...multiKeys, ...singleKeys]));
  for (let i = uniqueKeys.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [uniqueKeys[i], uniqueKeys[j]] = [uniqueKeys[j], uniqueKeys[i]];
  }
  return uniqueKeys;
}

function arrayBufferToBase64(buffer: ArrayBuffer): string {
  const bytes = new Uint8Array(buffer);
  let binary = '';
  for (let i = 0; i < bytes.byteLength; i++) {
    binary += String.fromCharCode(bytes[i]);
  }
  return btoa(binary);
}

interface TranscriptionMetadata {
  transcript: string;
  avgLogprob: number;
  durationSec: number;
  maxPauseSec: number;
  noSpeechProb: number;
  compressionRatio: number;
  providerUsed: string;
}

// =========================================================================
// 🔬 TẦNG ÂM VỊ HỌC & PHÁP Y ĐỌC VĂN BẢN (GEMINI MULTIMODAL AUDIO AUDIT)
// =========================================================================
export interface PhonemeErrorItem {
  word: string;
  expectedIpa: string;
  actualSound: string;
  issueType: 'FINAL_CONSONANT' | 'VOWEL_QUALITY' | 'CONSONANT_CLUSTER' | 'WORD_STRESS';
  reasonVi: string;
}

export interface ScriptedReadingAudit {
  isScriptedReadingSuspected: boolean;
  scriptedConfidence: number;
  detectedCues: string[];
  scriptedReadingReason: string;
}

export interface PhonemeAssessmentResult {
  phonemeAccuracyScore: number;
  ipaFeedbackSummary: string;
  phonemeErrors: PhonemeErrorItem[];
  scriptedReadingAudit?: ScriptedReadingAudit;
}

async function analyzePhonemeLevelFromAudio(
  audioBase64: string,
  mimeType: string,
  transcript: string,
  targetPrompt: string,
  cefrLevel: string,
  geminiApiKey: string,
  lang: 'vi' | 'en' = 'vi',
  checkScriptedReading: boolean = false
): Promise<PhonemeAssessmentResult | null> {
  if (!geminiApiKey || !audioBase64 || !transcript) return null;

  const isEn = lang === 'en';
  try {
    const cleanTarget = targetPrompt
      .replace(/Mode\s*:\s*FREE_SPEECH/gi, '')
      .replace(/Level\s*:\s*[A-C][1-2]/gi, '')
      .trim();

    const languageDirective = isEn
      ? 'LANGUAGE RULE: Write "ipa_feedback_summary", every "reason", and "scripted_reading_reason" strictly in clear, natural English (DO NOT use any Vietnamese).'
      : 'LANGUAGE RULE: Write "ipa_feedback_summary", every "reason", and "scripted_reading_reason" in concise, natural Vietnamese.';

    const scriptedAuditInstruction = checkScriptedReading
      ? `
ANTI-CHEAT SCRIPTED-READING FORENSICS (SPONTANEOUS SPEECH MODE):
This task requires SPONTANEOUS, UNSCRIPTED speech. Listen carefully to prosody and lexical style to detect if the speaker is reading a pre-written ChatGPT/AI script off a screen or paper:
1. Acoustic Prosody: Flat F0 pitch contour ("newsreader/teleprompter cadence"), uniform pacing with zero natural cognitive hesitation pauses at clause boundaries, or mechanical pitch drops strictly at punctuation.
2. LLM Lexical Fingerprint: Unnatural stacks of written-essay transitions typical of AI scripts (e.g., "Furthermore, it is undeniable that", "Moreover, in today's rapidly evolving landscape", "In conclusion, striking a balance") delivered with zero self-corrections.
3. Environmental Cues: Audible mouse scrolling or paper rustling while speaking.
- Set "scripted_confidence" (0–100; >= 75 means high confidence of reading a pre-written script). Set "is_scripted_reading_suspected": true if scripted_confidence >= 75.`
      : `
NOTE: This is a scripted Read-Aloud task. Do NOT flag for reading text; set "is_scripted_reading_suspected": false and "scripted_confidence": 0.`;

    const promptText = `You are a calibrated Cambridge English Phonetics Examiner & Acoustic Forensics Auditor assessing a speaker (baseline CEFR ${cefrLevel}).
Listen carefully to the actual audio recording and evaluate the acoustic pronunciation, connected speech, stress, and intonation for the spoken words: "${transcript}"${cleanTarget ? ` (Target reference: "${cleanTarget}")` : ''}.

CALIBRATION RULES:
- If the speaker sounds like a native or near-native fluent speaker (natural connected speech, accurate stress, clear vowels/consonants, natural rhythm), award 92-99 and return an empty "phoneme_errors" array! Do NOT invent nitpicky errors for natural native reductions (like weak forms of "to", "and", "of", or flap-t in American English).
- Only flag genuine non-native pronunciation errors:
  1. FINAL_CONSONANT: Dropped final consonants (/t/, /d/, /k/, /s/, /z/, /v/, /-ed/, /-s/).
  2. VOWEL_QUALITY: Clear short/long vowel confusion (/ɪ/ vs /iː/, /æ/ vs /e/).
  3. CONSONANT_CLUSTER: Broken consonant clusters (/tr/, /st/, /θ/, /ð/, /ʃ/, /tʃ/).
  4. WORD_STRESS: Misplaced primary stress on multi-syllable words.
${scriptedAuditInstruction}
- ${languageDirective}

Return ONLY valid JSON:
{
  "phoneme_accuracy_score": number_40_to_100,
  "ipa_feedback_summary": "1-sentence phonetic summary in the requested language",
  "phoneme_errors": [
    {
      "word": "exact_word_from_transcript",
      "expected_ipa": "/ipa/",
      "actual_sound": "how_speaker_pronounced_it",
      "issue_type": "FINAL_CONSONANT | VOWEL_QUALITY | CONSONANT_CLUSTER | WORD_STRESS",
      "reason": "Clear explanation with IPA in the requested language"
    }
  ],
  "is_scripted_reading_suspected": boolean,
  "scripted_confidence": number_0_to_100,
  "detected_cues": ["short_cue_tag"],
  "scripted_reading_reason": "Short explanation if suspected, otherwise empty string"
}`;

    const res = await fetchWithTimeout(
      `https://generativelanguage.googleapis.com/v1beta/models/gemini-2.5-flash:generateContent?key=${geminiApiKey}`,
      {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          contents: [
            {
              parts: [
                { text: promptText },
                { inline_data: { mime_type: mimeType, data: audioBase64 } }
              ]
            }
          ],
          generationConfig: {
            temperature: 0.15,
            maxOutputTokens: 550,
            responseMimeType: 'application/json'
          }
        })
      },
      10500
    );

    if (!res.ok) return null;
    const data = await res.json();
    const raw = data.candidates?.[0]?.content?.parts?.[0]?.text || '{}';
    const parsed = JSON.parse(raw);

    const mappedErrors: PhonemeErrorItem[] = Array.isArray(parsed.phoneme_errors)
      ? parsed.phoneme_errors.slice(0, 5).map((item: any) => ({
          word: String(item.word || '').trim(),
          expectedIpa: String(item.expected_ipa || '').trim(),
          actualSound: String(item.actual_sound || '').trim(),
          issueType: item.issue_type || 'VOWEL_QUALITY',
          reasonVi: String(item.reason || item.reason_vi || '').trim(),
        })).filter((e: PhonemeErrorItem) => e.word.length > 0)
      : [];

    const rawScriptConf = typeof parsed.scripted_confidence === 'number'
      ? Math.max(0, Math.min(100, Math.round(parsed.scripted_confidence)))
      : 0;
    const suspected = checkScriptedReading && (Boolean(parsed.is_scripted_reading_suspected) || rawScriptConf >= 75);

    return {
      phonemeAccuracyScore: typeof parsed.phoneme_accuracy_score === 'number'
        ? Math.max(30, Math.min(100, Math.round(parsed.phoneme_accuracy_score)))
        : 78,
      ipaFeedbackSummary: String(parsed.ipa_feedback_summary || parsed.ipa_feedback_summary_vi || '').trim(),
      phonemeErrors: mappedErrors,
      scriptedReadingAudit: {
        isScriptedReadingSuspected: suspected,
        scriptedConfidence: checkScriptedReading ? rawScriptConf : 0,
        detectedCues: Array.isArray(parsed.detected_cues) ? parsed.detected_cues.map(String) : [],
        scriptedReadingReason: suspected ? String(parsed.scripted_reading_reason || '').trim() : '',
      },
    };
  } catch {
    return null;
  }
}

// 🎙️ TẦNG 1: GỠ BĂNG ÂM THANH ĐA NHÀ CUNG CẤP + TRÍCH XUẤT CHỈ SỐ ÂM HỌC & THỜI GIAN
async function transcribeAudioWithFallback(
  audioFile: any,
  audioBase64: string,
  mimeType: string,
  groqKeys: string[],
  geminiApiKey: string,
  isEn: boolean = false
): Promise<TranscriptionMetadata> {
  const verbatimPrompt =
    'Transcribe strictly verbatim as spoken including filler words (uh, um, er, ah) and stutters. Do NOT auto-correct grammar, sentence fragments, wrong tenses, uncountable plurals, missing third-person singular -s/-es, missing past tense -ed, wrong past participles, missing prepositions/articles, or mispronounced words.';

  let lastGroqError = '';

  for (let idx = 0; idx < groqKeys.length; idx++) {
    const apiKey = groqKeys[idx];
    try {
      const whisperFormData: any = new FormData();
      whisperFormData.append('file', audioFile);
      whisperFormData.append('model', 'whisper-large-v3');
      whisperFormData.append('language', 'en');
      whisperFormData.append('response_format', 'verbose_json');
      whisperFormData.append('prompt', verbatimPrompt);

      const whisperResponse = await fetchWithTimeout(
        'https://api.groq.com/openai/v1/audio/transcriptions',
        {
          method: 'POST',
          headers: { Authorization: `Bearer ${apiKey}` },
          body: whisperFormData,
        },
        11000
      );

      if (whisperResponse.ok) {
        const whisperData = await whisperResponse.json();
        const transcript = (whisperData.text || '').trim();
        const segments = Array.isArray(whisperData.segments) ? whisperData.segments : [];

        let avgLogprob = -0.35;
        let maxNoSpeechProb = 0;
        let maxCompressionRatio = 1.2;
        let maxPauseSec = 0;

        if (segments.length > 0) {
          const sumLogprob = segments.reduce((acc: number, s: any) => acc + (s.avg_logprob || 0), 0);
          avgLogprob = sumLogprob / segments.length;

          for (let i = 0; i < segments.length; i++) {
            const seg = segments[i];
            if (typeof seg.no_speech_prob === 'number' && seg.no_speech_prob > maxNoSpeechProb) {
              maxNoSpeechProb = seg.no_speech_prob;
            }
            if (typeof seg.compression_ratio === 'number' && seg.compression_ratio > maxCompressionRatio) {
              maxCompressionRatio = seg.compression_ratio;
            }
            if (i > 0 && typeof seg.start === 'number' && typeof segments[i - 1].end === 'number') {
              const gap = seg.start - segments[i - 1].end;
              if (gap > maxPauseSec) maxPauseSec = gap;
            }
          }
        }

        const lastSegEnd = segments.length > 0 && typeof segments[segments.length - 1].end === 'number'
          ? segments[segments.length - 1].end
          : 0;
        const durationSec = typeof whisperData.duration === 'number' && whisperData.duration > 0
          ? whisperData.duration
          : lastSegEnd;

        return {
          transcript,
          avgLogprob,
          durationSec,
          maxPauseSec,
          noSpeechProb: maxNoSpeechProb,
          compressionRatio: maxCompressionRatio,
          providerUsed: `groq-whisper-key-${idx + 1}`,
        };
      }

      const status = whisperResponse.status;
      lastGroqError = await whisperResponse.text();
      if (status === 429 || status >= 500) {
        continue;
      }
    } catch (err: any) {
      lastGroqError = err?.message || 'Network/Timeout error on Groq Whisper';
    }
  }

  if (geminiApiKey && audioBase64) {
    try {
      const geminiModels = ['gemini-2.5-flash', 'gemini-2.0-flash'];
      for (const gModel of geminiModels) {
        const geminiRes = await fetchWithTimeout(
          `https://generativelanguage.googleapis.com/v1beta/models/${gModel}:generateContent?key=${geminiApiKey}`,
          {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({
              contents: [
                {
                  parts: [
                    {
                      text: `Listen to this English speech recording and transcribe it STRICTLY VERBATIM word-for-word (including filler words like uh, um, er, and stutters). Do NOT fix grammar errors or mispronounced words. Estimate total spoken duration in seconds and longest mid-speech pause in seconds. Return JSON ONLY: {"transcript": "exact verbatim text", "clarity_confidence": 0.0_to_1.0, "duration_sec": number, "max_pause_sec": number}`
                    },
                    {
                      inline_data: {
                        mime_type: mimeType,
                        data: audioBase64
                      }
                    }
                  ]
                }
              ],
              generationConfig: {
                temperature: 0.0,
                responseMimeType: 'application/json'
              }
            })
          },
          12000
        );

        if (geminiRes.ok) {
          const gData = await geminiRes.json();
          const rawText = gData.candidates?.[0]?.content?.parts?.[0]?.text || '{}';
          const parsedG = JSON.parse(rawText);
          const transcript = String(parsedG.transcript || '').trim();
          const conf = typeof parsedG.clarity_confidence === 'number' ? parsedG.clarity_confidence : 0.85;
          const mappedLogprob = -1.0 + Math.max(0, Math.min(1, conf)) * 0.9;
          return {
            transcript,
            avgLogprob: mappedLogprob,
            durationSec: typeof parsedG.duration_sec === 'number' ? parsedG.duration_sec : 0,
            maxPauseSec: typeof parsedG.max_pause_sec === 'number' ? parsedG.max_pause_sec : 0,
            noSpeechProb: conf < 0.35 ? 0.7 : 0.05,
            compressionRatio: 1.2,
            providerUsed: `gemini-fallback-${gModel}`,
          };
        }
      }
    } catch (geminiErr: any) {
      console.error('Gemini Audio Fallback failed:', geminiErr);
    }
  }

  throw new Error(
    isEn
      ? `All speech recognition servers are currently busy (${lastGroqError || '429/503'}). Please try again in a few seconds.`
      : `Tất cả máy chủ nhận diện giọng nói đang quá tải (${lastGroqError || '429/503'}). Vui lòng thử lại sau vài giây.`
  );
}

// =========================================================================
// 📊 BỘ PHÂN TÍCH 5 CHỈ SỐ NÂNG CAO + HEURISTIC PHÁT HIỆN ĐỌC VĂN BẢN AI
// =========================================================================
interface CefrWpmBenchmark {
  minAcceptable: number;
  idealLow: number;
  idealHigh: number;
  targetMinWords: number;
}

function getCefrWpmBenchmark(cefrLevel: string): CefrWpmBenchmark {
  if (cefrLevel === 'A1' || cefrLevel === 'A2') {
    return { minAcceptable: 55, idealLow: 75, idealHigh: 130, targetMinWords: 22 };
  }
  if (cefrLevel === 'C1' || cefrLevel === 'C2') {
    return { minAcceptable: 90, idealLow: 120, idealHigh: 185, targetMinWords: 45 };
  }
  if (cefrLevel === 'B2') {
    return { minAcceptable: 80, idealLow: 105, idealHigh: 170, targetMinWords: 38 };
  }
  return { minAcceptable: 72, idealLow: 95, idealHigh: 155, targetMinWords: 30 };
}

interface AdvancedSpeechDiagnostics {
  effectiveWords: string[];
  effectiveWordCount: number;
  netOriginalWordCount: number;
  fillerCount: number;
  stutterCount: number;
  disfluencyRatio: number;
  wpm: number | null;
  wpmBenchmark: CefrWpmBenchmark;
  isTooSlow: boolean;
  hasLongPause: boolean;
  isParroting: boolean;
  parrotingRatio: number;
  ttrScore: number;
  academicConnectorCount: number;
  isMumbledOrNoisy: boolean;
  lexicalScriptHeuristicScore: number;
  diagnosticNotes: string[];
}

function analyzeSpeechDiagnostics(
  spokenWords: string[],
  targetPrompt: string,
  meta: TranscriptionMetadata,
  cefrLevel: string,
  isEn: boolean = false
): AdvancedSpeechDiagnostics {
  const fillerSet = new Set(['uh', 'um', 'er', 'ah', 'erm', 'hmm', 'uhm']);
  let fillerCount = 0;
  let stutterCount = 0;
  const effectiveWords: string[] = [];

  for (let i = 0; i < spokenWords.length; i++) {
    const w = spokenWords[i];
    if (fillerSet.has(w)) {
      fillerCount++;
      continue;
    }
    if (i > 0 && w === spokenWords[i - 1] && w.length >= 2) {
      stutterCount++;
      continue;
    }
    effectiveWords.push(w);
  }

  const effectiveWordCount = effectiveWords.length;
  const totalRaw = Math.max(1, spokenWords.length);
  const disfluencyRatio = (fillerCount + stutterCount) / totalRaw;

  const wpmBenchmark = getCefrWpmBenchmark(cefrLevel);
  let wpm: number | null = null;
  if (meta.durationSec >= 2.0 && effectiveWordCount > 0) {
    wpm = Math.round((effectiveWordCount / meta.durationSec) * 60);
  }
  const isTooSlow = wpm !== null && wpm < wpmBenchmark.minAcceptable && effectiveWordCount >= 6;
  const hasLongPause = meta.maxPauseSec > 2.8;

  const cleanScenarioPrompt = targetPrompt
    .replace(/Reference\s+English\s+Sample\s*:[\s\S]*/gi, ' ')
    .replace(/Context\s*\(VI\)\s*:[^|]*/gi, ' ')
    .replace(/Mode\s*:\s*FREE_SPEECH/gi, ' ')
    .replace(/Level\s*:\s*[A-C][1-2]/gi, ' ')
    .toLowerCase()
    .replace(/[^a-z0-9\s]/g, ' ')
    .split(/\s+/)
    .filter(Boolean);

  const strippedAnswerText = meta.transcript
    .toLowerCase()
    .replace(/[^a-z0-9\s]/g, ' ')
    .trim();

  const netOriginalTokens = strippedAnswerText
    .split(/\s+/)
    .filter((w) => w && !fillerSet.has(w));
  const netOriginalWordCount = netOriginalTokens.length;

  let parrotingRatio = 0;
  if (cleanScenarioPrompt.length >= 4 && effectiveWords.length >= 5) {
    const promptTrigrams = new Set<string>();
    for (let i = 0; i <= cleanScenarioPrompt.length - 3; i++) {
      promptTrigrams.add(`${cleanScenarioPrompt[i]} ${cleanScenarioPrompt[i + 1]} ${cleanScenarioPrompt[i + 2]}`);
    }
    let matchedTrigrams = 0;
    const totalStudentTrigrams = Math.max(1, effectiveWords.length - 2);
    for (let i = 0; i <= effectiveWords.length - 3; i++) {
      const tri = `${effectiveWords[i]} ${effectiveWords[i + 1]} ${effectiveWords[i + 2]}`;
      if (promptTrigrams.has(tri)) {
        matchedTrigrams++;
      }
    }
    parrotingRatio = matchedTrigrams / totalStudentTrigrams;
  }
  const isParroting = parrotingRatio >= 0.65 || (effectiveWordCount >= 8 && netOriginalWordCount < 5);

  const stopWords = new Set(['the', 'a', 'an', 'is', 'are', 'was', 'were', 'to', 'of', 'in', 'on', 'at', 'for', 'and', 'it', 'i', 'we', 'my', 'our']);
  const contentTokens = effectiveWords.filter((w) => !stopWords.has(w) && w.length >= 3);
  const uniqueContentTokens = new Set(contentTokens);
  const ttrRatio = contentTokens.length > 0 ? uniqueContentTokens.size / contentTokens.length : 1;
  const ttrScore = Math.min(100, Math.max(45, Math.round(ttrRatio * 100)));

  const discourseMarkers = new Set([
    'furthermore', 'moreover', 'consequently', 'therefore', 'however', 'nevertheless',
    'although', 'whereas', 'despite', 'additionally', 'specifically', 'significantly',
    'contrast', 'overall', 'conclusion', 'because', 'while', 'even',
    'actually', 'honestly', 'basically', 'personally', 'especially', 'particularly',
    'definitely', 'obviously', 'eventually', 'meanwhile', 'otherwise', 'instead',
    'efficient', 'efficiency', 'accurate', 'accuracy', 'convenient', 'implement',
    'streamline', 'mitigate', 'enhance', 'substantial', 'recommend', 'solution'
  ]);
  let academicConnectorCount = 0;
  uniqueContentTokens.forEach((tok) => {
    if (discourseMarkers.has(tok)) academicConnectorCount++;
  });

  const lowerFull = meta.transcript.toLowerCase();
  const llmEssayPhrases = [
    'furthermore', 'moreover', 'it is undeniable', 'in conclusion', 'on the other hand',
    'in today\'s fast-paced', 'in todays fast paced', 'rapidly evolving', 'striking a balance',
    'plays a pivotal role', 'double-edged sword', 'double edged sword', 'nevertheless'
  ];
  const llmPhraseHits = llmEssayPhrases.filter((ph) => lowerFull.includes(ph)).length;
  let lexicalScriptHeuristicScore = 0;
  if (effectiveWordCount >= 32 && fillerCount === 0 && stutterCount === 0 && meta.maxPauseSec < 1.1) {
    lexicalScriptHeuristicScore += 35;
  }
  lexicalScriptHeuristicScore += Math.min(50, llmPhraseHits * 25);

  const isMumbledOrNoisy =
    (meta.noSpeechProb > 0.78 && effectiveWordCount < 6) ||
    meta.compressionRatio > 2.65 ||
    (meta.avgLogprob < -1.15 && effectiveWordCount < 8);

  const diagnosticNotes: string[] = [];
  if (isParroting) {
    diagnosticNotes.push(
      isEn
        ? '⚠️ You mostly repeated the prompt question instead of expressing your own ideas. Please state your original response clearly.'
        : '⚠️ Bạn mới chỉ lặp lại câu hỏi đề bài hoặc chưa triển khai nội dung trả lời thực chất; hãy nêu rõ ý tưởng của riêng mình.'
    );
  }
  if (disfluencyRatio > 0.14 && (fillerCount + stutterCount) >= 3) {
    diagnosticNotes.push(
      isEn
        ? `Detected ${fillerCount + stutterCount} filler words ("uh/um") or hesitations, slightly reducing fluency.`
        : `Có ${fillerCount + stutterCount} lần dùng từ đệm ("uh/um") hoặc lặp từ vấp, làm giảm độ trôi chảy.`
    );
  }
  if (isTooSlow && wpm !== null) {
    diagnosticNotes.push(
      isEn
        ? `Speaking pace is relatively slow (${wpm} WPM; target for ${cefrLevel} is ${wpmBenchmark.idealLow}–${wpmBenchmark.idealHigh} WPM).`
        : `Tốc độ nói còn chậm (${wpm} từ/phút, chuẩn ${cefrLevel} là ${wpmBenchmark.idealLow}–${wpmBenchmark.idealHigh} từ/phút).`
    );
  }
  if (hasLongPause) {
    diagnosticNotes.push(
      isEn
        ? `Noticeable mid-speech pause (${meta.maxPauseSec.toFixed(1)}s) detected.`
        : `Có khoảng ngập ngừng dài (${meta.maxPauseSec.toFixed(1)}s) giữa câu.`
    );
  }
  if (isMumbledOrNoisy) {
    diagnosticNotes.push(
      isEn
        ? 'Audio signal was faint or noisy; try speaking closer and clearer into the microphone.'
        : 'Âm thanh thu được hơi nhỏ/lầm bầm hoặc có tạp âm, cần phát âm tròn vành rõ chữ hơn.'
    );
  }

  return {
    effectiveWords,
    effectiveWordCount,
    netOriginalWordCount,
    fillerCount,
    stutterCount,
    disfluencyRatio,
    wpm,
    wpmBenchmark,
    isTooSlow,
    hasLongPause,
    isParroting,
    parrotingRatio,
    ttrScore,
    academicConnectorCount,
    isMumbledOrNoisy,
    lexicalScriptHeuristicScore,
    diagnosticNotes,
  };
}

function resolveCombinedAntiCheatAudit(
  phonemeAudit: PhonemeAssessmentResult | null,
  diagnostics: AdvancedSpeechDiagnostics,
  isEn: boolean
): ScriptedReadingAudit {
  const geminiAudit = phonemeAudit?.scriptedReadingAudit;
  const geminiConf = geminiAudit?.scriptedConfidence ?? 0;
  const combinedConf = Math.min(
    100,
    Math.max(geminiConf, Math.round(geminiConf * 0.7 + diagnostics.lexicalScriptHeuristicScore * 0.45))
  );
  const isSuspected = Boolean(geminiAudit?.isScriptedReadingSuspected) || combinedConf >= 75;

  const defaultReason = isEn
    ? 'Flat teleprompter cadence with unnatural absence of spontaneous hesitation pauses and essay-like transitions.'
    : 'Ngữ điệu phẳng như đọc văn bản trên màn hình, thiếu khoảng ngắt tự nhiên khi tìm ý và dùng cấu trúc văn viết máy móc.';

  return {
    isScriptedReadingSuspected: isSuspected,
    scriptedConfidence: combinedConf,
    detectedCues: geminiAudit?.detectedCues || [],
    scriptedReadingReason: isSuspected ? (geminiAudit?.scriptedReadingReason || defaultReason) : '',
  };
}

// =========================================================================
// 📈 THUẬT TOÁN ĐO NGỮ ĐIỆU ĐỘNG (DTW + FALLBACK ÂM HỌC & NHỊP ĐIỆU THỰC TẾ)
// =========================================================================
export function computeDTWDistance(seq1: number[], seq2: number[]): number {
  const n = seq1.length;
  const m = seq2.length;
  if (n === 0 || m === 0) return 100;

  const dtw: number[][] = Array.from({ length: n + 1 }, () => Array(m + 1).fill(Infinity));
  dtw[0][0] = 0;

  for (let i = 1; i <= n; i++) {
    for (let j = 1; j <= m; j++) {
      const cost = Math.abs(seq1[i - 1] - seq2[j - 1]);
      dtw[i][j] = cost + Math.min(dtw[i - 1][j], dtw[i][j - 1], dtw[i - 1][j - 1]);
    }
  }

  return dtw[n][m] / (n + m);
}

export function evaluateProsodyScore(
  studentPitch: number[],
  referencePitch: number[],
  diagnostics?: AdvancedSpeechDiagnostics,
  phonemeScore?: number | null,
  acousticBonus: number = 10,
  isEn: boolean = false
): { score: number; feedback: string } {
  if (studentPitch.length >= 5 && referencePitch.length >= 5) {
    const distance = computeDTWDistance(studentPitch, referencePitch);
    const prosodyScore = Math.max(35, Math.min(100, Math.round(100 - distance * 14)));
    let feedback = '';
    if (prosodyScore >= 85) {
      feedback = isEn
        ? '🌟 Very natural intonation and sentence stress, closely matching native prosody!'
        : '🌟 Ngữ điệu và trọng âm rất tự nhiên, bám sát ngữ điệu người bản xứ!';
    } else if (prosodyScore >= 70) {
      feedback = isEn
        ? '👍 Good intonation. Focus on stressing key content words and natural pitch contours at clause boundaries.'
        : '👍 Ngữ điệu khá tốt. Cần chú ý nhấn giọng ở các từ khóa (Content Words) và lên/xuống giọng ở cuối câu.';
    } else {
      feedback = isEn
        ? '⚠️ Pitch contour sounds somewhat flat (monotone). Vary your stress and pitch across key words.'
        : '⚠️ Giọng nói còn hơi đều đều (monotone). Hãy quan sát đường cong màu vàng và bắt chước độ lên xuống giọng của câu mẫu nhé!';
    }
    return { score: prosodyScore, feedback };
  }

  let dynamicProsody = 74 + Math.round(acousticBonus * 1.2);
  if (typeof phonemeScore === 'number') {
    dynamicProsody = Math.round(dynamicProsody * 0.4 + phonemeScore * 0.6);
  }
  if (diagnostics) {
    if (diagnostics.wpm !== null) {
      if (diagnostics.wpm >= diagnostics.wpmBenchmark.idealLow && diagnostics.wpm <= diagnostics.wpmBenchmark.idealHigh) {
        dynamicProsody += 6;
      } else if (diagnostics.isTooSlow) {
        dynamicProsody -= 10;
      }
    }
    if (diagnostics.hasLongPause) dynamicProsody -= 8;
    if (diagnostics.fillerCount >= 3) dynamicProsody -= Math.min(12, diagnostics.fillerCount * 3);
    if (diagnostics.academicConnectorCount >= 1) dynamicProsody += 3;
  }

  const clampedScore = Math.max(45, Math.min(98, dynamicProsody));
  return {
    score: clampedScore,
    feedback: clampedScore >= 85
      ? (isEn ? 'Natural rhythm, pacing, and phrasing.' : 'Nhịp điệu và ngắt nghỉ câu tự nhiên, truyền cảm.')
      : (isEn ? 'Fair prosody; emphasize primary content words more clearly.' : 'Ngữ điệu ở mức khá, cần nhấn trọng âm rõ hơn ở các từ khóa chính.'),
  };
}

// =========================================================================
// 🎯 BỘ KIỂM ĐỊNH ĐỘ KHỚP CHỦ ĐỀ CHẶT CHẼ (CHỐNG NÓI TẦM BẬY / LẠC ĐỀ)
// =========================================================================
export interface TopicRelevanceResult {
  isOffTopic: boolean;
  relevanceScore: number;
  matchedKeywords: string[];
  missingKeywords: string[];
  feedbackNote: string;
}

function evaluateTopicRelevance(transcript: string, targetPrompt: string, isEn: boolean = false): TopicRelevanceResult {
  const metadataStopWords = new Set([
    'the', 'and', 'for', 'are', 'but', 'not', 'you', 'all', 'can', 'her', 'was', 'one', 'our',
    'out', 'what', 'about', 'with', 'that', 'this', 'from', 'they', 'have', 'which', 'their',
    'talk', 'talking', 'speak', 'speaking', 'discuss', 'describe', 'explain', 'your', 'opinion',
    'solo', 'mode', 'free', 'speech', 'roleplay', 'relay', 'actions', 'action', 'events', 'event',
    'level', 'scenario', 'context', 'reference', 'english', 'sample', 'express', 'prompt', 'question',
    'challenge', 'reflex', 'custom', 'deliver', 'whether', 'merely', 'particularly', 'regarding',
    'please', 'answer', 'following', 'topic', 'based', 'classroom', 'point', 'view', 'give', 'tell',
    'how', 'why', 'when', 'where', 'who', 'does', 'did', 'will', 'would', 'should', 'could',
    'present', 'presentation', 'recommend', 'recommendations', 'suggest', 'suggestions',
    'solution', 'solutions', 'another', 'group', 'groups', 'partner', 'classmates', 'team',
    'share', 'propose', 'ideas', 'ways', 'improve', 'improvement', 'problem', 'problems',
    'habits', 'habit', 'experiences', 'experience', 'cefr', 'assessment', 'part', 'cohort', 'stage'
  ]);

  const englishPromptOnly = targetPrompt
    .replace(/Reference\s+English\s+Sample\s*:[\s\S]*/gi, ' ')
    .replace(/Context\s*\(VI\)\s*:[^|]*/gi, ' ')
    .replace(/Mode\s*:\s*FREE_SPEECH/gi, ' ')
    .replace(/Cohort\s*:\s*[A-Z_]+/gi, ' ')
    .replace(/Level\s*:\s*[A-C][1-2]/gi, ' ');

  const extractContentKeywords = (text: string): string[] => {
    const tokens = text
      .toLowerCase()
      .replace(/[^a-z0-9\s]/g, ' ')
      .split(/\s+/)
      .filter((w) => w.length >= 4 && !metadataStopWords.has(w));
    return Array.from(new Set(tokens));
  };

  const promptKeywords = extractContentKeywords(englishPromptOnly);
  const studentKeywords = extractContentKeywords(transcript);

  if (promptKeywords.length === 0) {
    return {
      isOffTopic: false,
      relevanceScore: 88,
      matchedKeywords: [],
      missingKeywords: [],
      feedbackNote: '',
    };
  }

  const matchedKeywords: string[] = [];
  const missingKeywords: string[] = [];

  promptKeywords.forEach((pKw) => {
    const pStem = pKw.slice(0, Math.min(4, pKw.length));
    const isMatched = studentKeywords.some((sKw) => {
      const sStem = sKw.slice(0, Math.min(4, sKw.length));
      return sKw === pKw || sKw.startsWith(pStem) || pKw.startsWith(sStem);
    });
    if (isMatched) {
      matchedKeywords.push(pKw);
    } else {
      missingKeywords.push(pKw);
    }
  });

  const matchRatio = matchedKeywords.length / promptKeywords.length;
  const lowerPromptOnly = englishPromptOnly.toLowerCase();
  const lowerTranscript = transcript.toLowerCase();

  const isSemanticDomainMatch =
    (lowerPromptOnly.includes('tool') || lowerPromptOnly.includes('website') || lowerPromptOnly.includes('digital') || lowerPromptOnly.includes('technology') || lowerPromptOnly.includes('ai')) &&
    /\b(youtube|google|chatgpt|dictionary|app|website|platform|software|online|video|learn|study|tool|ai|machine|human|skill)\b/.test(lowerTranscript);

  const isOffTopic =
    studentKeywords.length >= 8 && matchRatio < 0.15 && !isSemanticDomainMatch;

  if (isOffTopic) {
    const expectedList = promptKeywords.slice(0, 4).join(', ');
    return {
      isOffTopic: true,
      relevanceScore: 20,
      matchedKeywords,
      missingKeywords,
      feedbackNote: isEn
        ? `⚠️ OFF-TOPIC RESPONSE: Your answer did not directly address the prompt focus (missing key concepts: ${expectedList}).`
        : `⚠️ SAI LỆCH CHỦ ĐỀ: Nội dung bài nói chưa bám sát yêu cầu đề bài (thiếu trọng tâm: ${expectedList}).`,
    };
  }

  const effectiveRatio = isSemanticDomainMatch ? Math.max(matchRatio, 0.8) : Math.max(matchRatio, 0.55);
  const computedScore = Math.min(98, Math.max(72, Math.round(68 + effectiveRatio * 30)));
  return {
    isOffTopic: false,
    relevanceScore: computedScore,
    matchedKeywords,
    missingKeywords,
    feedbackNote: '',
  };
}

// =========================================================================
// 🔍 HÀM BỔ TRỢ: KIỂM TRA ĐỘNG TỪ CHÍNH, SENTENCE FRAGMENT & TÔ MÀU TỪNG TỪ
// =========================================================================
export interface DetectedGrammarError {
  word: string;
  correction: string;
  reason: string;
  wordIndex?: number;
}

function hasSentenceMainVerb(spokenWords: string[]): boolean {
  const finiteAuxiliaryOrCoreVerbs = new Set([
    'is', 'am', 'are', 'was', 'were', 'have', 'has', 'had', 'do', 'does', 'did',
    'can', 'could', 'will', 'would', 'should', 'may', 'might', 'must',
    'went', 'came', 'saw', 'took', 'made', 'got', 'gave', 'found', 'told', 'met',
    'bought', 'spent', 'ate', 'drank', 'wrote', 'spoke', 'chose', 'left', 'lost', 'forgot',
    'ran', 'sat', 'stood', 'slept', 'swam', 'won', 'began', 'drove', 'flew', 'rode',
    'felt', 'kept', 'heard', 'paid', 'said', 'sold', 'sent', 'knew', 'wore', 'understood',
    'played', 'worked', 'stayed', 'watched', 'visited', 'helped', 'learned', 'cleaned'
  ]);

  const commonVerbs = new Set([
    ...finiteAuxiliaryOrCoreVerbs,
    'make', 'makes', 'help', 'helps', 'helped', 'save', 'saves', 'saved',
    'allow', 'allows', 'allowed', 'cost', 'costs', 'need', 'needs', 'needed', 'want', 'wants', 'wanted',
    'think', 'thinks', 'thought', 'believe', 'believes', 'use', 'uses', 'used', 'work', 'works', 'worked',
    'improve', 'improves', 'improved', 'reduce', 'reduces', 'reduced', 'provide', 'provides',
    'manage', 'manages', 'find', 'finds', 'give', 'gives', 'take', 'takes', 'get', 'gets',
    'go', 'goes', 'come', 'comes', 'say', 'says', 'said', 'know', 'knows', 'knew', 'see', 'sees',
    'like', 'likes', 'liked', 'love', 'loves', 'loved', 'buy', 'buys', 'spend', 'spends',
    'order', 'orders', 'ordered', 'pay', 'pays', 'paid', 'pick', 'picks', 'picked',
    'compare', 'compares', 'compared', 'select', 'selects', 'selected', 'enter', 'enters',
    'download', 'downloads', 'book', 'books', 'booked', 'choose', 'chooses', 'visit', 'visits', 'visited',
    'learn', 'learns', 'learned', 'meet', 'meets', 'clean', 'cleans', 'cleaned',
    'travel', 'travels', 'traveled', 'cook', 'cooks', 'cooked', 'watch', 'watches', 'watched',
    'play', 'plays', 'played', 'read', 'ride', 'rode', 'enjoy', 'enjoys', 'enjoyed', 'prefer', 'prefers',
    'connects', 'creates', 'reshaping', 'remain', 'remains', 'change', 'changes', 'changing'
  ]);

  for (let idx = 0; idx < spokenWords.length; idx++) {
    const w = spokenWords[idx];
    if (finiteAuxiliaryOrCoreVerbs.has(w)) return true;
    if (commonVerbs.has(w)) return true;
    if ((w.endsWith('ed') || w.endsWith('s')) && w.length > 4) return true;
  }

  return false;
}

function isValidConversationalEllipsis(sentLower: string, sTokens: string[]): boolean {
  const firstTwo = `${sTokens[0] || ''} ${sTokens[1] || ''}`.trim();
  const firstThree = `${sTokens[0] || ''} ${sTokens[1] || ''} ${sTokens[2] || ''}`.trim();

  if (
    firstTwo === 'how about' ||
    firstTwo === 'what about' ||
    firstTwo === 'why not' ||
    firstTwo === 'maybe on' ||
    firstTwo === 'maybe this' ||
    firstTwo === 'maybe next' ||
    firstTwo === 'sounds good' ||
    firstTwo === 'sounds great' ||
    firstThree === 'that sounds great' ||
    firstThree === 'that sounds good'
  ) {
    return true;
  }

  const conversationalPhrases = [
    'nice to meet you',
    'glad to meet you',
    'good to see you',
    'no problem at all',
    'not at all',
    'of course not',
    'same to you',
    'see you later',
    'see you tomorrow',
    'see you soon',
    'have a nice day',
    'have a great weekend',
    'thank you so much',
    'thanks a lot',
    'good idea',
    'great idea',
    'fair enough',
  ];

  return conversationalPhrases.some((ph) => sentLower.includes(ph));
}

function detectSentenceFragments(
  rawTranscript: string,
  spokenWords: string[],
  isEn: boolean = false
): DetectedGrammarError[] {
  const fragmentErrors: DetectedGrammarError[] = [];
  const sentences = rawTranscript
    .split(/[.!?]+/)
    .map((s) => s.trim())
    .filter(Boolean);

  let tokenOffset = 0;
  for (const sent of sentences) {
    const sentLower = sent.toLowerCase().trim();
    const sTokens = sentLower
      .replace(/[^a-z0-9\s']/g, ' ')
      .split(/\s+/)
      .filter(Boolean);

    if (sTokens.length === 0) continue;

    const firstWord = sTokens[0];
    const lastTokenIdx = Math.min(spokenWords.length - 1, tokenOffset + sTokens.length - 1);
    const firstTokenIdx = Math.min(spokenWords.length - 1, tokenOffset);
    const hasMainVerb = hasSentenceMainVerb(sTokens);
    const isEllipsisValid = isValidConversationalEllipsis(sentLower, sTokens);

    if (!hasMainVerb && !isEllipsisValid && sTokens.length >= 3) {
      const targetIdx = firstWord.endsWith('ing') ? firstTokenIdx : lastTokenIdx;
      const targetWord = spokenWords[targetIdx] || sTokens[0];
      fragmentErrors.push({
        wordIndex: targetIdx,
        word: targetWord,
        correction: isEn
          ? `${sent} [add Subject + Main Verb]`
          : `${sent} [thêm Chủ ngữ + Động từ chính]`,
        reason: isEn
          ? `Sentence Fragment: "${sent}" lacks a main subject or finite verb to form a complete clause.`
          : `Lỗi câu thiếu thành phần (Sentence Fragment): Cụm "${sent}" thiếu Chủ ngữ hoặc Động từ chính chia thì.`
      });
    }

    tokenOffset += sTokens.length;
  }

  return fragmentErrors;
}

function getThirdPersonForm(verb: string): string {
  if (verb === 'have') return 'has';
  if (verb === 'do') return 'does';
  if (verb === 'go') return 'goes';
  if (/(s|sh|ch|x|z|o)$/.test(verb)) return `${verb}es`;
  if (/[^aeiou]y$/.test(verb)) return `${verb.slice(0, -1)}ies`;
  return `${verb}s`;
}

function buildWordAnalysisArray(
  rawTranscript: string,
  errorWordsList: DetectedGrammarError[]
) {
  const tokens = rawTranscript
    .replace(/[.,/#!$%^&*;:{}=\-_`~()?"]/g, '')
    .trim()
    .split(/\s+/)
    .filter(Boolean);

  const indexErrMap = new Map<number, DetectedGrammarError>();
  const tokenErrMap = new Map<string, DetectedGrammarError>();

  errorWordsList.forEach((err) => {
    if (typeof err.wordIndex === 'number' && err.wordIndex >= 0 && err.wordIndex < tokens.length) {
      indexErrMap.set(err.wordIndex, err);
    } else if (err?.word) {
      const errTokens = err.word.toLowerCase().replace(/[^a-z0-9'\s]/g, '').split(/\s+/).filter(Boolean);
      errTokens.forEach((tok) => {
        if (!tokenErrMap.has(tok)) {
          tokenErrMap.set(tok, err);
        }
      });
    }
  });

  return tokens.map((token, idx) => {
    const clean = token.toLowerCase().replace(/[^a-z0-9']/g, '');
    const matchedErr = indexErrMap.get(idx) || tokenErrMap.get(clean);
    if (matchedErr) {
      return {
        word: token,
        isConfident: false,
        hasGrammarError: true,
        hasPronunciationError: true,
        correction: matchedErr.correction || '',
        reason: matchedErr.reason || ''
      };
    }
    return {
      word: token,
      isConfident: true,
      hasGrammarError: false,
      hasPronunciationError: false
    };
  });
}

function scanComprehensiveGrammarErrors(
  spokenWords: string[],
  lowerTranscript: string,
  lowerPrompt: string,
  isFreeSpeechMode: boolean,
  targetCleanWords: string[],
  isEn: boolean = false
): DetectedGrammarError[] {
  const errors: DetectedGrammarError[] = [];

  const addError = (wordIndex: number, word: string, correction: string, reason: string) => {
    if (!errors.some((e) => e.wordIndex === wordIndex)) {
      errors.push({ wordIndex, word, correction, reason });
    }
  };

  const singularThirdPersons = ['he', 'she', 'it', 'everyone', 'everybody', 'someone', 'somebody', 'nobody', 'mother', 'father', 'friend', 'teacher', 'student', 'boss', 'manager', 'customer'];
  const adverbs = ['usually', 'always', 'often', 'never', 'sometimes', 'rarely', 'seldom', 'really', 'just', 'still', 'very', 'so', 'quite', 'extremely'];
  const commonBaseVerbs = [
    'get', 'go', 'do', 'have', 'play', 'like', 'want', 'come', 'eat', 'sleep', 'make', 'take',
    'drink', 'listen', 'see', 'watch', 'work', 'live', 'need', 'know', 'think', 'feel', 'try',
    'use', 'find', 'give', 'tell', 'call', 'ask', 'seem', 'leave', 'put', 'mean', 'keep', 'let',
    'begin', 'help', 'talk', 'turn', 'start', 'show', 'hear', 'run', 'move', 'believe', 'bring',
    'happen', 'write', 'provide', 'sit', 'stand', 'lose', 'pay', 'meet', 'include', 'continue',
    'set', 'learn', 'change', 'lead', 'understand', 'speak', 'read', 'spend', 'grow', 'open', 'walk', 'win', 'offer', 'remember', 'love', 'consider', 'appear', 'buy', 'wait', 'serve', 'die', 'send', 'expect', 'build', 'stay', 'fall', 'cut', 'reach', 'kill', 'remain', 'suggest', 'raise', 'pass', 'sell', 'require', 'report', 'decide', 'pull'
  ];

  const vowels = ['a', 'e', 'i', 'o', 'u'];
  const uncountablePluralsMap: Record<string, { fix: string; noteVi: string; noteEn: string }> = {
    'informations': {
      fix: 'information',
      noteVi: '"Information" là danh từ không đếm được, không thêm -s.',
      noteEn: '"Information" is an uncountable noun and does not take a plural -s.'
    },
    'equipments': {
      fix: 'equipment',
      noteVi: '"Equipment" là danh từ không đếm được, không thêm -s.',
      noteEn: '"Equipment" is an uncountable noun and does not take a plural -s.'
    },
    'advices': {
      fix: 'advice',
      noteVi: '"Advice" là danh từ không đếm được, không thêm -s.',
      noteEn: '"Advice" is an uncountable noun and does not take a plural -s.'
    },
    'homeworks': {
      fix: 'homework',
      noteVi: '"Homework" là danh từ không đếm được, không thêm -s.',
      noteEn: '"Homework" is an uncountable noun and does not take a plural -s.'
    },
    'softwares': {
      fix: 'software',
      noteVi: '"Software" là danh từ không đếm được, không thêm -s.',
      noteEn: '"Software" is an uncountable noun and does not take a plural -s.'
    },
    'furnitures': {
      fix: 'furniture',
      noteVi: '"Furniture" là danh từ không đếm được, không thêm -s.',
      noteEn: '"Furniture" is an uncountable noun and does not take a plural -s.'
    },
    'knowledges': {
      fix: 'knowledge',
      noteVi: '"Knowledge" là danh từ không đếm được, không thêm -s.',
      noteEn: '"Knowledge" is an uncountable noun and does not take a plural -s.'
    },
    'datas': {
      fix: 'data',
      noteVi: '"Data" đã ở dạng số nhiều / không đếm được, không thêm -s.',
      noteEn: '"Data" is already plural/uncountable and does not take -s.'
    },
  };

  for (let i = 0; i < spokenWords.length; i++) {
    const curr = spokenWords[i];
    const prev = i > 0 ? spokenWords[i - 1] : '';
    const prevTwo = i > 1 ? spokenWords[i - 2] : '';
    const next = i < spokenWords.length - 1 ? spokenWords[i + 1] : '';

    if (uncountablePluralsMap[curr]) {
      addError(
        i,
        curr,
        uncountablePluralsMap[curr].fix,
        isEn ? uncountablePluralsMap[curr].noteEn : `Lỗi danh từ không đếm được: ${uncountablePluralsMap[curr].noteVi}`
      );
    }

    if ((curr === "don't" || curr === 'dont') && singularThirdPersons.includes(prev)) {
      addError(
        i,
        curr,
        "doesn't",
        isEn
          ? `Third-person singular subject ("${prev}") requires "doesn't" instead of "don't".`
          : `Ngôi thứ 3 số ít ("${prev}") phải dùng trợ động từ "doesn't".`
      );
    }

    if (commonBaseVerbs.includes(curr)) {
      if (singularThirdPersons.includes(prev)) {
        const correctForm = getThirdPersonForm(curr);
        addError(
          i,
          curr,
          correctForm,
          isEn
            ? `Subject-verb agreement: After third-person singular "${prev}", conjugate "${curr}" as "${correctForm}".`
            : `Lỗi chia động từ ngôi thứ 3 số ít: Sau "${prev}", động từ "${curr}" phải thêm -s/-es thành "${correctForm}".`
        );
      } else if (singularThirdPersons.includes(prevTwo) && adverbs.includes(prev)) {
        const correctForm = getThirdPersonForm(curr);
        addError(
          i,
          curr,
          correctForm,
          isEn
            ? `Subject-verb agreement: After "${prevTwo} ${prev}", conjugate "${curr}" as "${correctForm}".`
            : `Lỗi chia động từ ngôi thứ 3 số ít: Sau "${prevTwo} ${prev}", động từ "${curr}" phải chia thành "${correctForm}".`
        );
      }
    }

    if (curr === 'a' && next && vowels.includes(next[0]) && !['university', 'uniform', 'useful', 'user', 'european', 'one', 'once'].includes(next)) {
      addError(
        i,
        curr,
        'an',
        isEn
          ? `Article agreement: Use "an" before vowel-initial word "${next}".`
          : `Trước từ bắt đầu bằng nguyên âm "${next}" phải dùng mạo từ "an".`
      );
    }
    if (curr === 'an' && next && !vowels.includes(next[0]) && !['hour', 'honest', 'honor', 'heir', 'mba', 'mp3'].includes(next)) {
      addError(
        i,
        curr,
        'a',
        isEn
          ? `Article agreement: Use "a" before consonant-initial word "${next}".`
          : `Trước từ bắt đầu bằng phụ âm "${next}" phải dùng mạo từ "a".`
      );
    }

    if (!isFreeSpeechMode && targetCleanWords.length > 0 && !['i', 'you', 'we', 'they'].includes(prev)) {
      const expected3rd = getThirdPersonForm(curr);
      const expectedPast = curr.endsWith('e') ? `${curr}d` : `${curr}ed`;
      if (targetCleanWords.includes(expected3rd) && !targetCleanWords.includes(curr)) {
        addError(
          i,
          curr,
          expected3rd,
          isEn
            ? `Dropped final -s/-es ending: Target word is "${expected3rd}".`
            : `Phát âm thiếu âm cuối -s/-es: Câu mẫu là "${expected3rd}".`
        );
      } else if (targetCleanWords.includes(expectedPast) && !targetCleanWords.includes(curr)) {
        addError(
          i,
          curr,
          expectedPast,
          isEn
            ? `Dropped past-tense -ed ending: Target word is "${expectedPast}".`
            : `Phát âm thiếu đuôi quá khứ -ed: Câu mẫu là "${expectedPast}".`
        );
      }
    }
  }

  return errors;
}

// =========================================================================
// 🎓 MA TRẬN TIÊU CHÍ NGỮ PHÁP THEO CẤP ĐỘ CEFR (A1 -> C2)
// =========================================================================
function getCefrGrammarRubricInstruction(cefrLevel: string): string {
  switch (cefrLevel) {
    case 'A1':
    case 'A2':
      return `CEFR ${cefrLevel} Baseline:
- Evaluate grammatical accuracy and naturalness honestly across the ENTIRE 40–99 spectrum.
- IMPORTANT: If the speaker speaks like a native or advanced C1/C2 speaker (even on an A1/A2 prompt), award 92–99! Do NOT cap advanced/native speakers just because the prompt is simple.`;
    case 'B1':
    case 'B2':
      return `CEFR ${cefrLevel} Baseline:
- Evaluate grammatical accuracy, tense control, and natural phrasing across the ENTIRE 40–99 spectrum.
- If the speaker demonstrates effortless C1/C2 fluency, idiomatic vocabulary, and error-free syntax, award 92–99!`;
    case 'C1':
    case 'C2':
    default:
      return `CEFR ${cefrLevel} Baseline:
- Evaluate syntactic flexibility, natural idiomatic phrasing, cohesion, and complex structures across the 40–99 spectrum.
- Reward both academic structures (Conditionals, Inversion, Passive, Relative Clauses) AND authentic native idiomatic fluency with 92–99.`;
  }
}

// =========================================================================
// 🤖 TẦNG 2: GỌI LLM ĐÁNH GIÁ ĐA NHÀ CUNG CẤP (XOAY VÒNG GROQ -> GEMINI FALLBACK)
// =========================================================================
async function callMultiProviderEvaluator(
  groqKeys: string[],
  geminiApiKey: string,
  systemPrompt: string,
  userPrompt: string,
  maxTokens: number = 650
): Promise<any | null> {
  const groqModels = ['llama-3.3-70b-versatile', 'llama-3.1-8b-instant'];
  for (const apiKey of groqKeys) {
    for (const modelName of groqModels) {
      try {
        const res = await fetchWithTimeout(
          'https://api.groq.com/openai/v1/chat/completions',
          {
            method: 'POST',
            headers: {
              'Authorization': `Bearer ${apiKey}`,
              'Content-Type': 'application/json'
            },
            body: JSON.stringify({
              model: modelName,
              temperature: 0.15,
              max_tokens: maxTokens,
              messages: [
                { role: 'system', content: systemPrompt },
                { role: 'user', content: userPrompt }
              ]
            })
          },
          9000
        );

        if (res.ok) {
          const data = await res.json();
          const rawContent = data.choices?.[0]?.message?.content || '{}';
          const jsonMatch = rawContent.match(/\{[\s\S]*\}/);
          if (jsonMatch) {
            return JSON.parse(jsonMatch[0]);
          }
        }

        if (res.status === 429 || res.status >= 500) {
          break;
        }
      } catch {
        break;
      }
    }
  }

  if (geminiApiKey) {
    const geminiModels = ['gemini-2.5-flash', 'gemini-2.0-flash'];
    for (const gModel of geminiModels) {
      try {
        const gRes = await fetchWithTimeout(
          `https://generativelanguage.googleapis.com/v1beta/models/${gModel}:generateContent?key=${geminiApiKey}`,
          {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({
              systemInstruction: {
                parts: [{ text: systemPrompt }]
              },
              contents: [
                {
                  parts: [{ text: userPrompt }]
                }
              ],
              generationConfig: {
                temperature: 0.15,
                maxOutputTokens: maxTokens,
                responseMimeType: 'application/json'
              }
            })
          },
          10000
        );

        if (gRes.ok) {
          const gData = await gRes.json();
          const rawContent = gData.candidates?.[0]?.content?.parts?.[0]?.text || '{}';
          const jsonMatch = rawContent.match(/\{[\s\S]*\}/);
          if (jsonMatch) {
            return JSON.parse(jsonMatch[0]);
          }
        }
      } catch (gErr) {
        console.warn(`Gemini LLM (${gModel}) fallback error:`, gErr);
      }
    }
  }

  return null;
}

export default async function handler(req: Request) {
  if (req.method !== 'POST') {
    return new Response(JSON.stringify({ error: 'Method not allowed' }), { status: 405 });
  }

  const clientIp = req.headers.get('x-forwarded-for')?.split(',')[0].trim() ||
                   req.headers.get('x-real-ip') ||
                   'anonymous-client';

  const { allowed, remaining } = checkRateLimit(clientIp);
  if (!allowed) {
    return new Response(
      JSON.stringify({
        error: 'Too many requests',
        message: '⚠️ Rate limit exceeded. Please wait a few seconds before submitting again.'
      }),
      {
        status: 429,
        headers: {
          'Content-Type': 'application/json',
          'Retry-After': '15',
          'X-RateLimit-Limit': String(MAX_REQUESTS_PER_WINDOW),
          'X-RateLimit-Remaining': '0',
        }
      }
    );
  }

  try {
    const groqKeys = getGroqKeyPool();
    const geminiApiKey = (process.env.GEMINI_API_KEY || '').trim();

    if (groqKeys.length === 0 && !geminiApiKey) {
      return new Response(
        JSON.stringify({ error: 'Missing GROQ_API_KEY / GROQ_API_KEYS or GEMINI_API_KEY on Vercel' }),
        { status: 500, headers: { 'Content-Type': 'application/json' } }
      );
    }

    const formData: any = await req.formData();
    const audioFile = formData.get('audio') || formData.get('file');
    const targetPrompt = formData.get('prompt') || formData.get('targetSentence') || '';
    const stationType = (formData.get('stationType') || 'STATION_1').toUpperCase();
    const cefrLevel = (formData.get('level') || 'B2').toUpperCase();
    const studentCode = String(formData.get('studentCode') || formData.get('student_code') || '').trim();
    const langParam = String(formData.get('lang') || 'vi').toLowerCase() === 'en' ? 'en' : 'vi';
    const isEn = langParam === 'en';

    let studentPitchData: number[] = [];
    let referencePitchData: number[] = [];
    try {
      const spRaw = formData.get('studentPitch');
      const rpRaw = formData.get('referencePitch');
      if (spRaw && typeof spRaw === 'string') studentPitchData = JSON.parse(spRaw);
      if (rpRaw && typeof rpRaw === 'string') referencePitchData = JSON.parse(rpRaw);
    } catch {
      // bypass
    }

    if (!audioFile) {
      return new Response(
        JSON.stringify({ error: isEn ? 'No audio file uploaded' : 'Không tìm thấy file âm thanh được gửi lên' }),
        { status: 400, headers: { 'Content-Type': 'application/json' } }
      );
    }

    const fileSize = typeof audioFile.size === 'number' ? audioFile.size : 0;
    if (fileSize > 0 && fileSize < 500) {
      await logGradingTelemetryV2({
        appSource: 'ARENA',
        studentCode,
        stationType,
        cefrLevel,
        audioSizeBytes: fileSize,
        score: 0,
        status: 'TOO_SHORT',
        errorMessage: 'Audio file < 500 bytes',
      });
      return new Response(
        JSON.stringify({
          score: 0,
          transcript: isEn ? '(Audio recording too short)' : '(Tệp âm thanh quá ngắn)',
          feedback: isEn
            ? '⚠️ Audio recording was too short or empty. Please hold the microphone and speak for at least 2–3 seconds!'
            : '⚠️ Tệp âm thanh thu được quá ngắn hoặc rỗng. Vui lòng giữ micro và nói ít nhất 2–3 giây!',
          isWin: false,
          errorWords: [],
          wordAnalysis: [],
          phonemeAnalysis: null,
          antiCheatAudit: null,
          criteria: null,
        }),
        { status: 200, headers: { 'Content-Type': 'application/json' } }
      );
    }
    if (fileSize > 8 * 1024 * 1024) {
      return new Response(
        JSON.stringify({ error: isEn ? 'Audio file exceeds 8MB limit.' : 'Dung lượng tệp âm thanh vượt quá giới hạn 8MB.' }),
        { status: 413, headers: { 'Content-Type': 'application/json' } }
      );
    }

    const mimeType = audioFile.type && audioFile.type.startsWith('audio/') ? audioFile.type : 'audio/webm';
    let audioBase64 = '';
    if (geminiApiKey && typeof audioFile.arrayBuffer === 'function') {
      try {
        const buf = await audioFile.arrayBuffer();
        audioBase64 = arrayBufferToBase64(buf);
      } catch {
        audioBase64 = '';
      }
    }

    const sttMeta = await transcribeAudioWithFallback(audioFile, audioBase64, mimeType, groqKeys, geminiApiKey, isEn);
    const { transcript, avgLogprob, providerUsed } = sttMeta;

    if (!transcript) {
      await logGradingTelemetryV2({
        appSource: 'ARENA',
        studentCode,
        stationType,
        cefrLevel,
        providerUsed,
        audioSizeBytes: fileSize,
        score: 0,
        status: 'EMPTY_STT',
        errorMessage: 'No speech detected',
      });
      return new Response(
        JSON.stringify({
          score: 0,
          transcript: isEn ? '(No speech detected)' : '(Không phát hiện giọng nói)',
          feedback: isEn
            ? '❌ No speech detected! Please retry and speak clearly into your microphone.'
            : '❌ Không nhận diện được âm thanh phát âm! Vui lòng bấm làm lại và nói to, rõ ràng hơn.',
          isWin: false,
          errorWords: [],
          wordAnalysis: [],
          phonemeAnalysis: null,
          antiCheatAudit: null,
          criteria: null,
          provider: providerUsed
        }),
        { status: 200, headers: { 'Content-Type': 'application/json' } }
      );
    }

    const normalizedLogprob = Math.max(-1.0, Math.min(0, avgLogprob));
    const acousticQualityBonus = Math.max(4, Math.min(18, Math.round((normalizedLogprob + 1.0) * 18)));

    let calculatedScore = 75;
    let feedback = '';

    const normalize = (str: string) => str.toLowerCase().replace(/[^a-z0-9\s/']/g, '').trim();
    const cleanPrompt = normalize(
      targetPrompt.replace(/Please\s+read\s+aloud\s+clearly\s*:/gi, '')
    );
    let rawTranscript = normalize(transcript);

    const compoundFixes: Record<string, string> = {
      'samsung': 'sum sung',
      'some sung': 'sum sung',
      'sunsung': 'sun sung',
      'barefoot': 'bare foot',
      'bedroom': 'bed room',
      'sunflower': 'sun flower',
      'seashore': 'sea shore',
      'seashells': 'sea shells',
      'railway': 'rail way',
      "i've": 'i have',
      "it's": 'it is',
      "what'd": 'what did',
      "can't": 'can not',
      "you're": 'you are'
    };

    Object.keys(compoundFixes).forEach((key) => {
      if (rawTranscript.includes(key)) {
        rawTranscript = rawTranscript.replace(new RegExp(`\\b${key}\\b`, 'g'), compoundFixes[key]);
      }
    });

    const spokenWords = rawTranscript.split(/\s+/).filter(Boolean);

    const homophonesMap: Record<string, string[]> = {
      'bare': ['bear'], 'bear': ['bare'],
      'sum': ['some'], 'some': ['sum'],
      'sea': ['see'], 'see': ['sea'],
      'meat': ['meet'], 'meet': ['meat'],
      'sun': ['son'], 'son': ['sun'],
      'wear': ['where'], 'where': ['wear'],
      'pair': ['pear'], 'pear': ['pair'],
      'right': ['write'], 'write': ['right'],
      'air': ['heir'], 'heir': ['air'],
      'buy': ['by', 'bye'], 'bye': ['buy', 'by'], 'by': ['buy', 'bye'],
      'for': ['four'], 'four': ['for'],
      'to': ['too', 'two'], 'too': ['to', 'two'], 'two': ['to', 'too'],
      'one': ['won'], 'won': ['one'],
      'flour': ['flower'], 'flower': ['flour'],
      'peace': ['piece'], 'piece': ['peace'],
      'wait': ['weight'], 'weight': ['wait'],
      'break': ['brake'], 'brake': ['break']
    };

    const isWordSpoken = (target: string, spokenList: string[]) => {
      if (spokenList.includes(target)) return true;
      const equivalents = homophonesMap[target] || [];
      return equivalents.some(eq => spokenList.includes(eq));
    };

    const mergePhonemeErrorsIntoList = (
      baseList: DetectedGrammarError[],
      phonemeAudit: PhonemeAssessmentResult | null
    ): DetectedGrammarError[] => {
      const merged = [...baseList];
      if (phonemeAudit && phonemeAudit.phonemeErrors.length > 0) {
        phonemeAudit.phonemeErrors.forEach((pErr) => {
          const cleanTok = pErr.word.toLowerCase().replace(/[^a-z0-9']/g, '');
          const foundIdx = spokenWords.findIndex(
            (w, idx) => w === cleanTok && !merged.some((e) => e.wordIndex === idx)
          );
          if (foundIdx !== -1) {
            merged.push({
              wordIndex: foundIdx,
              word: spokenWords[foundIdx],
              correction: `${pErr.word} ${pErr.expectedIpa}`,
              reason: isEn
                ? `Phonetic issue (${pErr.issueType}): ${pErr.reasonVi}`
                : `Lỗi âm vị (${pErr.issueType}): ${pErr.reasonVi}`
            });
          }
        });
      }
      return merged;
    };

    const examinerLanguageDirective = isEn
      ? 'STRICT LANGUAGE RULE: Output "feedback_text" and every "reason" inside "detected_errors" ONLY in natural, authoritative English. Never use Vietnamese.'
      : 'STRICT LANGUAGE RULE: Output "feedback_text" and every "reason" inside "detected_errors" in clear, pedagogical Vietnamese.';

    // =========================================================================
    // 🎯 NHÁNH 1: TRẠM 1 - PRONUNCIATION LAB & STAGE 1 ĐỌC THÀNH TIẾNG
    // =========================================================================
    if (stationType === 'STATION_1' && targetPrompt) {
      const phonemeAudit = await analyzePhonemeLevelFromAudio(
        audioBase64,
        mimeType,
        transcript,
        targetPrompt,
        cefrLevel,
        geminiApiKey,
        langParam,
        false
      );
      const isMinimalPairDrill = cleanPrompt.includes('/');

      if (isMinimalPairDrill) {
        const pairWords = cleanPrompt.split('/').map((w: string) => w.trim()).filter(Boolean);
        const [wordA, wordB] = pairWords;

        const detectedTrap = detectPhoneticTrap(wordA, wordB, spokenWords, rawTranscript);

        const countWordA = spokenWords.filter(w => w === wordA).length;
        const countWordB = spokenWords.filter(w => w === wordB).length;
        const isDuplicateWordTrap = (countWordA >= 2 && countWordB === 0) || (countWordB >= 2 && countWordA === 0);

        if (detectedTrap) {
          calculatedScore = Math.min(detectedTrap.scoreCap, Math.max(45, 50 + acousticQualityBonus));
          feedback = isEn ? detectedTrap.feedbackEn : detectedTrap.feedbackVi;
        } else if (isDuplicateWordTrap) {
          calculatedScore = 55;
          const repeatedWord = countWordA >= 2 ? wordA : wordB;
          const missingWord = countWordA >= 2 ? wordB : wordA;
          feedback = isEn
            ? `⚠️ You pronounced "${repeatedWord}" twice! Contrast the mouth shape clearly so "${missingWord}" sounds distinct.`
            : `⚠️ Bạn vừa phát âm từ "${repeatedWord}" 2 lần! Hãy chú ý khẩu hình: từ "${missingWord}" cần sự phân biệt rõ ràng về khẩu hình khuôn miệng.`;
        } else {
          const spokeWordA = isWordSpoken(wordA, spokenWords);
          const spokeWordB = isWordSpoken(wordB, spokenWords);

          if (spokeWordA && spokeWordB) {
            calculatedScore = Math.min(100, 88 + Math.round(acousticQualityBonus * 0.8));
            feedback = isEn
              ? `🌟 Excellent! You clearly distinguished both "${wordA}" and "${wordB}".`
              : `🌟 Xuất sắc! Bạn đã phát âm phân biệt rất rõ cả cặp từ "${wordA}" và "${wordB}".`;
          } else if (spokeWordA || spokeWordB) {
            const matchedWord = spokeWordA ? wordA : wordB;
            calculatedScore = Math.min(88, Math.max(72, 75 + Math.round(acousticQualityBonus * 0.8)));
            feedback = isEn
              ? `👍 Good pronunciation of "${matchedWord}". (Tip: Pronounce both "${wordA} - ${wordB}" to score 100!)`
              : `👍 Bạn đã phát âm tốt từ "${matchedWord}". (Mẹo: Thử đọc cả cặp "${wordA} - ${wordB}" để đạt điểm tối đa 100 nhé!)`;
          } else {
            calculatedScore = Math.max(20, Math.round(acousticQualityBonus * 2));
            feedback = isEn
              ? `❌ Target minimal pair not recognized. AI heard: "${transcript}".`
              : `❌ Chưa nhận diện đúng cặp từ mục tiêu. AI nghe thành: "${transcript}".`;
          }
        }
      } else {
        const targetWords = cleanPrompt.replace(/\//g, ' ').split(/\s+/).filter(Boolean);
        let matchedCount = 0;
        targetWords.forEach((w: string) => {
          if (isWordSpoken(w, spokenWords)) matchedCount++;
        });

        const ratio = targetWords.length > 0 ? (matchedCount / targetWords.length) : 0;
        if (ratio === 0) {
          calculatedScore = Math.max(20, acousticQualityBonus * 2);
          feedback = isEn
            ? `❌ Speech did not match the target sentence. AI heard: "${transcript}".`
            : `❌ Phát âm chưa đúng câu mẫu. AI nghe được: "${transcript}".`;
        } else {
          const lexicalPron = Math.min(100, Math.round(ratio * 86 + acousticQualityBonus));
          calculatedScore = phonemeAudit
            ? Math.round(lexicalPron * 0.45 + phonemeAudit.phonemeAccuracyScore * 0.55)
            : lexicalPron;
          if (ratio >= 0.92 && (!phonemeAudit || phonemeAudit.phonemeErrors.length === 0)) {
            calculatedScore = Math.max(calculatedScore, 93);
          }
          feedback = (isEn
            ? `Accurately pronounced ${matchedCount}/${targetWords.length} target words.`
            : `Phát âm chuẩn xác ${matchedCount}/${targetWords.length} từ mục tiêu.`) +
            (phonemeAudit?.ipaFeedbackSummary ? ` ${phonemeAudit.ipaFeedbackSummary}` : '');
        }
      }

      const s1Errors = mergePhonemeErrorsIntoList([], phonemeAudit);
      await logGradingTelemetryV2({
        appSource: 'ARENA',
        studentCode,
        stationType,
        cefrLevel,
        providerUsed,
        audioSizeBytes: fileSize,
        durationSec: sttMeta.durationSec,
        wordCount: spokenWords.length,
        avgLogprob: sttMeta.avgLogprob,
        score: calculatedScore,
        errorCount: s1Errors.length,
        transcript,
        errorWords: s1Errors,
        feedback,
        status: 'OK',
      });

      return new Response(
        JSON.stringify({
          score: calculatedScore,
          transcript: transcript,
          feedback: feedback,
          isWin: calculatedScore >= 70,
          errorWords: s1Errors,
          wordAnalysis: buildWordAnalysisArray(transcript, s1Errors),
          phonemeAnalysis: phonemeAudit,
          antiCheatAudit: {
            isScriptedReadingSuspected: false,
            scriptedConfidence: 0,
            detectedCues: [],
            scriptedReadingReason: '',
          },
          provider: providerUsed,
          criteria: {
            pronunciation: calculatedScore,
            intonation: Math.min(98, Math.max(68, calculatedScore)),
            vocabulary: Math.max(85, calculatedScore),
            grammar: Math.max(90, calculatedScore),
            fluency: Math.min(98, Math.max(68, calculatedScore)),
            content: 92
          }
        }),
        {
          status: 200,
          headers: {
            'Content-Type': 'application/json',
            'X-RateLimit-Limit': String(MAX_REQUESTS_PER_WINDOW),
            'X-RateLimit-Remaining': String(remaining),
          },
        }
      );

    // =========================================================================
    // 👻 NHÁNH 2: TRẠM 3 - GHOST STATION (SHADOWING ECHO)
    // =========================================================================
    } else if (stationType === 'STATION_3') {
      const phonemeAudit = await analyzePhonemeLevelFromAudio(
        audioBase64,
        mimeType,
        transcript,
        targetPrompt,
        cefrLevel,
        geminiApiKey,
        langParam,
        false
      );
      const targetWords = cleanPrompt.replace(/[^a-z0-9\s]/g, ' ').split(/\s+/).filter(Boolean);
      let matchedCount = 0;
      targetWords.forEach((w: string) => {
        if (isWordSpoken(w, spokenWords)) matchedCount++;
      });

      const accuracyRatio = targetWords.length > 0 ? (matchedCount / targetWords.length) : 0;
      const prosodyResult = evaluateProsodyScore(
        studentPitchData,
        referencePitchData,
        undefined,
        phonemeAudit?.phonemeAccuracyScore ?? null,
        acousticQualityBonus,
        isEn
      );

      if (accuracyRatio === 0) {
        calculatedScore = Math.max(15, acousticQualityBonus);
        feedback = isEn
          ? `❌ Could not match the Ghost Echo pacing. AI heard: "${transcript}".`
          : `❌ Chưa đuổi kịp ngữ điệu của Bóng Ma. AI nghe được: "${transcript}".`;
      } else if (accuracyRatio >= 0.85) {
        calculatedScore = Math.min(100, 88 + Math.round(acousticQualityBonus * 0.8));
        feedback = isEn
          ? `🌟 Excellent! You matched the rhythm (${matchedCount}/${targetWords.length} words). ${prosodyResult.feedback}`
          : `🌟 Xuất sắc! Bạn đã bắt kịp nhịp điệu (${matchedCount}/${targetWords.length} từ). ${prosodyResult.feedback}`;
      } else if (accuracyRatio >= 0.6) {
        calculatedScore = Math.min(87, Math.round(accuracyRatio * 75 + acousticQualityBonus));
        feedback = isEn
          ? `👍 Good effort! Matched ${matchedCount}/${targetWords.length} words. ${prosodyResult.feedback}`
          : `👍 Khá tốt! Đã theo kịp đa số từ (${matchedCount}/${targetWords.length}). ${prosodyResult.feedback}`;
      } else {
        calculatedScore = Math.max(30, Math.round(accuracyRatio * 60 + acousticQualityBonus));
        feedback = isEn
          ? `⚠️ Fell behind the rhythm (${matchedCount}/${targetWords.length} words). Practice connected speech slowly first.`
          : `⚠️ Rớt nhịp khá nhiều (${matchedCount}/${targetWords.length} từ). Hãy dùng tính năng Cứu hộ Oasis để tập nối âm chậm nhé!`;
      }

      const prosodyBoost = prosodyResult.score;
      const s3LexicalPron = Math.min(100, Math.round(accuracyRatio * 90 + acousticQualityBonus));
      const s3FinalPron = phonemeAudit
        ? Math.round(s3LexicalPron * 0.5 + phonemeAudit.phonemeAccuracyScore * 0.5)
        : s3LexicalPron;
      const s3Errors = mergePhonemeErrorsIntoList([], phonemeAudit);

      await logGradingTelemetryV2({
        appSource: 'ARENA',
        studentCode,
        stationType,
        cefrLevel,
        providerUsed,
        audioSizeBytes: fileSize,
        durationSec: sttMeta.durationSec,
        wordCount: spokenWords.length,
        avgLogprob: sttMeta.avgLogprob,
        score: calculatedScore,
        errorCount: s3Errors.length,
        transcript,
        errorWords: s3Errors,
        feedback,
        status: 'OK',
      });

      return new Response(
        JSON.stringify({
          score: calculatedScore,
          transcript: transcript,
          feedback: feedback + (phonemeAudit?.ipaFeedbackSummary ? ` ${phonemeAudit.ipaFeedbackSummary}` : ''),
          isWin: calculatedScore >= 70,
          errorWords: s3Errors,
          wordAnalysis: buildWordAnalysisArray(transcript, s3Errors),
          phonemeAnalysis: phonemeAudit,
          antiCheatAudit: {
            isScriptedReadingSuspected: false,
            scriptedConfidence: 0,
            detectedCues: [],
            scriptedReadingReason: '',
          },
          provider: providerUsed,
          criteria: {
            pronunciation: s3FinalPron,
            intonation: prosodyBoost,
            vocabulary: 85,
            grammar: 88,
            fluency: Math.min(100, Math.round((accuracyRatio * 0.6 + (prosodyBoost / 100) * 0.4) * 100)),
            content: 92
          }
        }),
        {
          status: 200,
          headers: {
            'Content-Type': 'application/json',
            'X-RateLimit-Limit': String(MAX_REQUESTS_PER_WINDOW),
            'X-RateLimit-Remaining': String(remaining),
          },
        }
      );

    // =========================================================================
    // ⚡ NHÁNH 3: TRẠM 4 - SPEAKING EXPRESS & STAGE 5 LẬP LUẬN
    // =========================================================================
    } else if (stationType === 'STATION_4') {
      const diagnostics = analyzeSpeechDiagnostics(spokenWords, targetPrompt, sttMeta, cefrLevel, isEn);
      const wordCount = diagnostics.netOriginalWordCount;

      if (wordCount < 3) {
        calculatedScore = Math.max(20, wordCount * 8);
        feedback = isEn
          ? `⚠️ Response is too brief (${wordCount} meaningful words). Please give a direct, complete answer.`
          : `⚠️ Phản hồi quá ngắn (${wordCount} từ tự diễn đạt thực nghĩa). Hãy đưa ra câu trả lời trực diện cho tình huống!`;
        return new Response(
          JSON.stringify({
            score: calculatedScore,
            transcript: transcript,
            feedback: feedback,
            isWin: false,
            errorWords: [],
            wordAnalysis: [],
            phonemeAnalysis: null,
            antiCheatAudit: null,
            provider: providerUsed,
            criteria: { pronunciation: 30, intonation: 30, vocabulary: 30, grammar: 30, fluency: 30, content: 20 }
          }),
          { status: 200, headers: { 'Content-Type': 'application/json' } }
        );
      }

      const topicCheck = evaluateTopicRelevance(transcript, targetPrompt, isEn);
      const hasMainVerbS4 = hasSentenceMainVerb(diagnostics.effectiveWords);

      let errorWordsList: DetectedGrammarError[] = scanComprehensiveGrammarErrors(
        spokenWords,
        transcript.toLowerCase(),
        targetPrompt.toLowerCase(),
        true,
        [],
        isEn
      );
      const fragmentErrsS4 = detectSentenceFragments(transcript, spokenWords, isEn);
      fragmentErrsS4.forEach((fErr) => {
        if (!errorWordsList.some((e) => e.wordIndex === fErr.wordIndex)) {
          errorWordsList.push(fErr);
        }
      });

      let grammarScore = !hasMainVerbS4 ? 52 : 86;
      let vocabScore = Math.min(96, Math.round(diagnostics.ttrScore * 0.88 + diagnostics.academicConnectorCount * 4));
      let contentScore = topicCheck.relevanceScore;

      const [phonemeAudit, parsed] = await Promise.all([
        analyzePhonemeLevelFromAudio(audioBase64, mimeType, transcript, targetPrompt, cefrLevel, geminiApiKey, langParam, true),
        callMultiProviderEvaluator(
          groqKeys,
          geminiApiKey,
          `You are an expert Cambridge/IELTS speaking examiner evaluating a speaker on a prompt.
${getCefrGrammarRubricInstruction(cefrLevel)}
CRITICAL CHECKS:
1. Evaluate semantic relevance against the prompt topic ("${targetPrompt}"). Do NOT penalize concise, natural, well-expressed answers.
2. Use the FULL 45–99 scoring range honestly. If the speaker sounds like an educated native or C1/C2 speaker with natural rhythm, accurate grammar, and clear ideas, award 92–99!
3. Set "word" in "detected_errors" to the EXACT single offending word from the transcript (leave empty if none).
4. ${examinerLanguageDirective}
Return JSON ONLY:
{
  "vocab_score": number,
  "grammar_score": number,
  "content_score": number,
  "is_off_topic": boolean,
  "advanced_structures_used": ["string"],
  "detected_errors": [
    { "word": "exact_single_wrong_word", "correction": "better_word", "reason": "Explanation in requested language" }
  ],
  "feedback_text": "1-2 sentence pedagogical feedback in the requested language"
}`,
          `Prompt: "${targetPrompt}"\nSpeaker (${wordCount} words, WPM: ${diagnostics.wpm ?? 'N/A'}): "${transcript}"`,
          480
        ),
      ]);

      const antiCheatAudit = resolveCombinedAntiCheatAudit(phonemeAudit, diagnostics, isEn);

      const prosodyEval = evaluateProsodyScore(
        studentPitchData,
        referencePitchData,
        diagnostics,
        phonemeAudit?.phonemeAccuracyScore ?? null,
        acousticQualityBonus,
        isEn
      );
      const intonationScore = prosodyEval.score;

      let baseFluency = Math.min(98, Math.max(45, 65 + Math.min(30, wordCount)));
      if (diagnostics.wpm !== null) {
        if (diagnostics.wpm >= diagnostics.wpmBenchmark.idealLow && diagnostics.wpm <= diagnostics.wpmBenchmark.idealHigh) {
          baseFluency = Math.min(99, baseFluency + 8);
        } else if (diagnostics.isTooSlow) {
          baseFluency = Math.max(38, baseFluency - 12);
        }
      }
      if (diagnostics.hasLongPause) baseFluency = Math.max(38, baseFluency - 10);

      let basePronunciation = Math.min(100, Math.max(68, 76 + acousticQualityBonus * 1.4));
      if (phonemeAudit) {
        basePronunciation = Math.round(basePronunciation * 0.4 + phonemeAudit.phonemeAccuracyScore * 0.6);
      }

      let dynamicFeedback = '';
      let isOffTopicFinal = topicCheck.isOffTopic;

      if (parsed) {
        if (typeof parsed.is_off_topic === 'boolean') isOffTopicFinal = parsed.is_off_topic;
        if (typeof parsed.vocab_score === 'number') {
          vocabScore = isOffTopicFinal ? Math.min(25, parsed.vocab_score) : Math.round(parsed.vocab_score * 0.75 + vocabScore * 0.25);
        }
        if (typeof parsed.grammar_score === 'number') grammarScore = parsed.grammar_score;
        if (typeof parsed.content_score === 'number') {
          contentScore = isOffTopicFinal ? Math.min(20, parsed.content_score) : parsed.content_score;
        }
        if (Array.isArray(parsed.detected_errors) && parsed.detected_errors.length > 0) {
          parsed.detected_errors.forEach((err: any) => {
            if (err.word && !errorWordsList.some(e => e.word.toLowerCase() === err.word.toLowerCase())) {
              errorWordsList.push(err);
            }
          });
        }
        const llmFeedback = parsed.feedback_text || parsed.feedback_vi || '';
        if (llmFeedback && llmFeedback.length > 10) {
          dynamicFeedback = llmFeedback;
        }
      }

      if (antiCheatAudit.isScriptedReadingSuspected) {
        baseFluency = Math.max(40, baseFluency - 18);
        contentScore = Math.max(40, contentScore - 16);
      }

      const effectiveErrorPenalty = Math.min(28, Math.round((errorWordsList.length / Math.max(15, wordCount)) * 120));
      const finalGrammar = Math.max(38, grammarScore - effectiveErrorPenalty);
      const mergedDisplayErrors = mergePhonemeErrorsIntoList(errorWordsList, phonemeAudit);
      const finalPronunciation = mergedDisplayErrors.length > 0
        ? Math.max(48, basePronunciation - Math.min(16, Math.round((mergedDisplayErrors.length / Math.max(15, wordCount)) * 75)))
        : basePronunciation;

      const targetMinWordsS4 = Math.max(14, Math.round(diagnostics.wpmBenchmark.targetMinWords * 0.6));
      const syncedS4 = applySyncedCriteriaAndScore({
        pronunciation: finalPronunciation,
        intonation: intonationScore,
        fluency: baseFluency,
        vocab: vocabScore,
        grammar: finalGrammar,
        content: contentScore,
        wordCount,
        targetMinWords: targetMinWordsS4,
        hasMainVerb: hasMainVerbS4,
        isFreeSpeechMode: true,
        isOffTopic: isOffTopicFinal,
        isParroting: diagnostics.isParroting,
        isEn,
        weights: {
          pronunciation: 0.22,
          intonation: 0.20,
          fluency: 0.16,
          vocab: 0.14,
          grammar: 0.14,
          content: 0.14,
        },
      });

      calculatedScore = syncedS4.score;

      if (!dynamicFeedback) {
        dynamicFeedback = calculatedScore >= 88
          ? (isEn
              ? `🌟 Fluent, natural delivery with well-structured reasoning (${wordCount} words).`
              : `🌟 Diễn đạt trôi chảy, tự nhiên và lập luận chặt chẽ (${wordCount} từ).`)
          : (isEn
              ? `👍 Response meets baseline expectations [${cefrLevel}]. Expand further with specific examples and connectors.`
              : `👍 Phản hồi đạt yêu cầu [${cefrLevel}], hãy mở rộng thêm chi tiết và từ nối để nâng điểm số.`);
      }

      if (syncedS4.penaltyNote && !dynamicFeedback.includes(syncedS4.penaltyNote)) {
        dynamicFeedback = `${dynamicFeedback} ${syncedS4.penaltyNote}`.trim();
      }

      if (phonemeAudit?.ipaFeedbackSummary && !isOffTopicFinal) {
        dynamicFeedback = isEn
          ? `${dynamicFeedback} 🔬 IPA Phonetics: ${phonemeAudit.ipaFeedbackSummary}`
          : `${dynamicFeedback} 🔬 Âm vị IPA: ${phonemeAudit.ipaFeedbackSummary}`;
      }

      if (antiCheatAudit.isScriptedReadingSuspected) {
        const scriptPrefix = isEn
          ? `🚨 SCRIPTED-READING FLAG (${antiCheatAudit.scriptedConfidence}%): ${antiCheatAudit.scriptedReadingReason} | `
          : `🚨 CẢNH BÁO ĐỌC VĂN BẢN SOẠN SẴN (${antiCheatAudit.scriptedConfidence}%): ${antiCheatAudit.scriptedReadingReason} | `;
        dynamicFeedback = `${scriptPrefix}${dynamicFeedback}`;
      }

      await logGradingTelemetryV2({
        appSource: 'ARENA',
        studentCode,
        stationType,
        cefrLevel,
        providerUsed,
        audioSizeBytes: fileSize,
        durationSec: sttMeta.durationSec,
        wordCount,
        wpm: diagnostics.wpm,
        avgLogprob: sttMeta.avgLogprob,
        score: calculatedScore,
        isOffTopic: isOffTopicFinal,
        isParroting: diagnostics.isParroting,
        errorCount: mergedDisplayErrors.length,
        transcript,
        errorWords: mergedDisplayErrors,
        feedback: dynamicFeedback,
        status: 'OK',
      });
      const wordAnalysis = buildWordAnalysisArray(transcript, mergedDisplayErrors);
const { cleanedErrorWords, cleanedWordAnalysis } = sanitizeArenaFalsePastTenseErrors(
  transcript,
  mergedDisplayErrors,
  wordAnalysis
);

      return new Response(
        JSON.stringify({
          score: calculatedScore,
          transcript: transcript,
          feedback: dynamicFeedback,
          isWin: calculatedScore >= 70 && !isOffTopicFinal && !diagnostics.isParroting && !antiCheatAudit.isScriptedReadingSuspected,
          isOffTopic: isOffTopicFinal,
          isParroting: diagnostics.isParroting,
          antiCheatAudit,
          speechMetrics: {
            wpm: diagnostics.wpm,
            effectiveWordCount: wordCount,
            fillerCount: diagnostics.fillerCount,
            ttrScore: diagnostics.ttrScore,
          },
          errorWords: cleanedErrorWords,
          wordAnalysis: cleanedWordAnalysis,
          phonemeAnalysis: phonemeAudit,
          provider: providerUsed,
          criteria: syncedS4.criteria
        }),
        {
          status: 200,
          headers: {
            'Content-Type': 'application/json',
            'X-RateLimit-Limit': String(MAX_REQUESTS_PER_WINDOW),
            'X-RateLimit-Remaining': String(remaining),
          },
        }
      );

    // =========================================================================
    // 🎭 NHÁNH 4: TRẠM 2, STAGE 2–4 CEFR & SÀN ĐẤU ARENA (SOLO / RELAY / ROLEPLAY)
    // =========================================================================
    } else {
      const diagnostics = analyzeSpeechDiagnostics(spokenWords, targetPrompt, sttMeta, cefrLevel, isEn);
      const wordCount = diagnostics.netOriginalWordCount;

      if (wordCount < 4) {
        calculatedScore = Math.max(15, wordCount * 6);
        feedback = isEn
          ? `⚠️ Your spoken response was too short (${wordCount} original words). Please elaborate with full sentences!`
          : `⚠️ Phần câu trả lời tự diễn đạt quá ngắn (${wordCount} từ thực nghĩa). Hãy triển khai đầy đủ câu trả lời!`;
        return new Response(
          JSON.stringify({
            score: calculatedScore,
            transcript: transcript,
            feedback: feedback,
            isWin: false,
            errorWords: [],
            wordAnalysis: [],
            phonemeAnalysis: null,
            antiCheatAudit: null,
            provider: providerUsed,
            criteria: { pronunciation: 30, intonation: 30, vocabulary: 30, grammar: 30, fluency: 30, content: 20 }
          }),
          { status: 200, headers: { 'Content-Type': 'application/json' } }
        );
      }

      const lowerTranscript = transcript.toLowerCase();
      const lowerPrompt = targetPrompt.toLowerCase();
      const modeParam = String(formData.get('mode') || '').toLowerCase();
const isReadAloudExplicit =
  lowerPrompt.includes('please read aloud') ||
  lowerPrompt.includes('mode: read_aloud') ||
  modeParam === 'read_aloud';

const isFreeSpeechMode =
  !isReadAloudExplicit &&
  (
    lowerPrompt.includes('mode: free_speech') ||
    modeParam === 'free_speech' ||
    stationType === 'STATION_2' ||
    stationType === 'STATION_2_SOLO' ||
    stationType === 'STATION_2_ROLEPLAY' ||
    stationType === 'STATION_2_RELAY'
  );

      const targetCleanWords = !isFreeSpeechMode
        ? lowerPrompt.replace(/[^a-z0-9\s']/g, ' ').split(/\s+/).filter(Boolean)
        : [];

      const topicCheck = evaluateTopicRelevance(transcript, targetPrompt, isEn);

      let errorWordsList: DetectedGrammarError[] = scanComprehensiveGrammarErrors(
        spokenWords,
        lowerTranscript,
        lowerPrompt,
        isFreeSpeechMode,
        targetCleanWords,
        isEn
      );

      const fragmentErrsSolo = detectSentenceFragments(transcript, spokenWords, isEn);
      fragmentErrsSolo.forEach((fErr) => {
        if (!errorWordsList.some((e) => e.wordIndex === fErr.wordIndex)) {
          errorWordsList.push(fErr);
        }
      });

      let dynamicFeedback = '';
      let advancedStructuresUsed: string[] = [];
      let isCompletelyOffTopic = topicCheck.isOffTopic;

      const hasMainVerb = hasSentenceMainVerb(diagnostics.effectiveWords);
      const hasNoErrors = errorWordsList.length === 0;
      const proportionalGrammarDeduction = Math.min(35, Math.round((errorWordsList.length / Math.max(12, wordCount)) * 140));
      const targetFullWords = diagnostics.wpmBenchmark.targetMinWords;
      const targetMinWords = Math.max(14, Math.round(targetFullWords * 0.45));
      const cefrCompleteness = Math.min(1.2, wordCount / targetFullWords);

      let baseGrammar: number;
      let baseVocab: number;
      let baseContent: number;
      let baseFluency: number;

      if (isCompletelyOffTopic || diagnostics.isParroting) {
        baseContent = 20;
        baseVocab = 25;
        baseGrammar = hasNoErrors ? 88 : Math.max(45, 80 - proportionalGrammarDeduction);
        baseFluency = Math.min(90, Math.max(45, 55 + Math.min(25, Math.floor(wordCount / 2))));
      } else if (wordCount < 8 || !hasMainVerb) {
        baseContent = Math.min(35, wordCount * 4);
        baseVocab = Math.min(40, wordCount * 5);
        baseFluency = Math.min(38, wordCount * 4);
        baseGrammar = !hasMainVerb ? 48 : (hasNoErrors ? 64 : Math.max(30, 55 - proportionalGrammarDeduction));
      } else if (wordCount < targetMinWords) {
        const shortRatio = wordCount / targetMinWords;
        baseContent = Math.round(58 + shortRatio * 24);
        baseVocab = Math.min(84, Math.round(diagnostics.ttrScore * 0.68 + shortRatio * 20));
        baseFluency = Math.round(60 + shortRatio * 24);
        baseGrammar = hasNoErrors ? Math.round(76 + shortRatio * 14) : Math.max(42, 70 - proportionalGrammarDeduction);
      } else {
        const depthBonus = Math.min(16, Math.round(cefrCompleteness * 14));
        const connectorBonus = Math.min(6, diagnostics.academicConnectorCount * 2);

        baseContent = hasNoErrors
          ? Math.min(99, Math.max(topicCheck.relevanceScore, 82 + depthBonus + connectorBonus))
          : Math.max(60, Math.min(88, topicCheck.relevanceScore + Math.round(depthBonus * 0.5) - errorWordsList.length * 4));

        baseGrammar = hasNoErrors
          ? Math.min(99, 84 + depthBonus + Math.min(4, diagnostics.academicConnectorCount * 2))
          : Math.max(45, 84 - proportionalGrammarDeduction);

        baseVocab = Math.min(99, Math.max(72, Math.round(diagnostics.ttrScore * 0.88 + connectorBonus + Math.min(10, depthBonus * 0.6))));
        baseFluency = Math.min(99, Math.max(76, 78 + depthBonus + connectorBonus));
      }

      if (diagnostics.wpm !== null) {
        if (diagnostics.wpm >= diagnostics.wpmBenchmark.idealLow && diagnostics.wpm <= diagnostics.wpmBenchmark.idealHigh && wordCount >= 12) {
          baseFluency = Math.min(99, baseFluency + 6);
        } else if (diagnostics.isTooSlow) {
          baseFluency = Math.max(36, baseFluency - 12);
        }
      }

      const [phonemeAudit, parsed] = await Promise.all([
        analyzePhonemeLevelFromAudio(audioBase64, mimeType, transcript, targetPrompt, cefrLevel, geminiApiKey, langParam, isFreeSpeechMode),
        callMultiProviderEvaluator(
          groqKeys,
          geminiApiKey,
          `You are a calibrated Cambridge & IELTS Speaking Examiner evaluating a speaker.
Target Prompt/Context: "${targetPrompt}".

${getCefrGrammarRubricInstruction(cefrLevel)}

CRITICAL EVALUATION RULES:
1. Evaluate semantic relevance, naturalness, and clarity against the prompt. Do NOT penalize concise, natural, native-like phrasing!
2. FULL DYNAMIC SCORING SPECTRUM (40–99):
   - Native / C1–C2 fluent response (effortless phrasing, zero grammar errors, natural rhythm): 92–99.
   - Strong B2 response (clear structure, minor slips): 80–90.
   - Basic / brief B1 response: 64–78.
   - Weak / fragmented / error-heavy response: 40–60.
3. Set "word" in "detected_errors" to the EXACT SINGLE offending word from the transcript (leave empty if none).
4. ${examinerLanguageDirective}

Return JSON ONLY:
{
  "vocab_score": number,
  "grammar_score": number,
  "content_score": number,
  "is_off_topic": boolean,
  "advanced_structures_used": ["string"],
  "detected_errors": [
    { "word": "exact_single_wrong_word_from_transcript", "correction": "correct_form", "reason": "Explanation in requested language" }
  ],
  "feedback_text": "1-2 sentence personalized feedback in the requested language"
}`,
          `Baseline Level: ${cefrLevel}\nScenario: "${targetPrompt || 'General speaking context'}"\nSpeaker verbatim transcript (${wordCount} words, WPM: ${diagnostics.wpm ?? 'N/A'}, TTR: ${diagnostics.ttrScore}%): "${transcript}"`,
          650
        ),
      ]);

      const antiCheatAudit = isFreeSpeechMode
        ? resolveCombinedAntiCheatAudit(phonemeAudit, diagnostics, isEn)
        : {
            isScriptedReadingSuspected: false,
            scriptedConfidence: 0,
            detectedCues: [],
            scriptedReadingReason: '',
          };

      const prosodyEval = evaluateProsodyScore(
        studentPitchData,
        referencePitchData,
        diagnostics,
        phonemeAudit?.phonemeAccuracyScore ?? null,
        acousticQualityBonus,
        isEn
      );
      const intonationScore = prosodyEval.score;

      let pronunciationScore = hasNoErrors
        ? Math.min(99, Math.max(76, 78 + acousticQualityBonus * 1.4))
        : Math.max(54, 76 + acousticQualityBonus - Math.min(18, Math.round((errorWordsList.length / Math.max(12, wordCount)) * 75)));
      if (phonemeAudit) {
        pronunciationScore = Math.round(pronunciationScore * 0.4 + phonemeAudit.phonemeAccuracyScore * 0.6);
      }

      let grammarScore = baseGrammar;
      let vocabScore = baseVocab;
      let contentScore = baseContent;
      let fluencyScore = baseFluency;

      if (parsed) {
        if (typeof parsed.is_off_topic === 'boolean') isCompletelyOffTopic = parsed.is_off_topic;
        if (typeof parsed.content_score === 'number') {
          contentScore = (isCompletelyOffTopic || diagnostics.isParroting)
            ? Math.min(20, parsed.content_score)
            : Math.round(parsed.content_score * 0.75 + baseContent * 0.25);
        }
        if (typeof parsed.grammar_score === 'number') {
          grammarScore = (errorWordsList.length === 0 && hasMainVerb && wordCount >= 10)
            ? Math.round(parsed.grammar_score * 0.8 + baseGrammar * 0.2)
            : Math.min(parsed.grammar_score, baseGrammar);
        }
        if (typeof parsed.vocab_score === 'number') {
          vocabScore = (isCompletelyOffTopic || diagnostics.isParroting)
            ? Math.min(25, parsed.vocab_score)
            : Math.round(parsed.vocab_score * 0.75 + baseVocab * 0.25);
        }
        if (Array.isArray(parsed.advanced_structures_used)) {
          advancedStructuresUsed = parsed.advanced_structures_used.filter((s: any) => typeof s === 'string' && s.trim().length > 0);
        }

        if (Array.isArray(parsed.detected_errors) && parsed.detected_errors.length > 0) {
          parsed.detected_errors.forEach((err: any) => {
            if (err.word) {
              const singleTok = String(err.word).trim().split(/\s+/)[0].toLowerCase().replace(/[^a-z0-9']/g, '');
              const foundIdx = spokenWords.findIndex(
                (w, idx) => w === singleTok && !errorWordsList.some((e) => e.wordIndex === idx)
              );
              if (foundIdx !== -1) {
                errorWordsList.push({
                  wordIndex: foundIdx,
                  word: spokenWords[foundIdx],
                  correction: err.correction || '',
                  reason: err.reason || (isEn ? 'Grammar / key word issue.' : 'Lỗi ngữ pháp / phát âm từ khóa.')
                });
              }
            }
          });
        }

        const llmFeedback = parsed.feedback_text || parsed.feedback_vi || '';
        if (llmFeedback && llmFeedback.length > 15) {
          dynamicFeedback = llmFeedback;
        }
      }

      if (antiCheatAudit.isScriptedReadingSuspected) {
        fluencyScore = Math.max(40, fluencyScore - 18);
        contentScore = Math.max(40, contentScore - 16);
      }

      const cappedGrammar = errorWordsList.length > 0
        ? Math.min(grammarScore, Math.max(42, 85 - proportionalGrammarDeduction))
        : grammarScore;

      const mergedDisplayErrors = mergePhonemeErrorsIntoList(errorWordsList, phonemeAudit);
      const cappedPronunciation = mergedDisplayErrors.length > 0
        ? Math.min(pronunciationScore, Math.max(48, 88 - Math.min(18, Math.round((mergedDisplayErrors.length / Math.max(12, wordCount)) * 75))))
        : pronunciationScore;

      // ✅ ĐỒNG BỘ 100%: Trừ thẳng vào tiêu chí Content / Fluency / Vocab, KHÔNG cắt trần điểm tổng
      const syncedResult = applySyncedCriteriaAndScore({
        pronunciation: cappedPronunciation,
        intonation: intonationScore,
        fluency: fluencyScore,
        vocab: vocabScore,
        grammar: cappedGrammar,
        content: contentScore,
        wordCount,
        targetMinWords: targetFullWords,
        hasMainVerb,
        isFreeSpeechMode,
        isOffTopic: isCompletelyOffTopic,
        isParroting: diagnostics.isParroting,
        isEn,
      });

      calculatedScore = syncedResult.score;

      if (!dynamicFeedback) {
        if (calculatedScore >= 90) {
          dynamicFeedback = isEn
            ? `🏆 Outstanding! Pronunciation, prosody, and phrasing meet C1–C2 / Native proficiency (${wordCount} words).`
            : `🏆 Xuất sắc! Phát âm, ngữ điệu và diễn đạt đạt chuẩn C1–C2 / Native (${wordCount} từ).`;
        } else if (calculatedScore >= 80) {
          dynamicFeedback = isEn
            ? `🌟 Strong performance! Natural phrasing (${wordCount} words), on-topic, and clear pronunciation.`
            : `🌟 Khá giỏi! Diễn đạt tự nhiên (${wordCount} từ), bám sát chủ đề và phát âm rõ ràng.`;
        } else {
          dynamicFeedback = isEn
            ? `👍 Meets baseline [${cefrLevel}] expectations (${wordCount} words). Expand your ideas with connectors to level up.`
            : `👍 Đạt chuẩn cơ bản [${cefrLevel}] (${wordCount} từ). Hãy mở rộng thêm ý và từ nối để nâng hạng nhé!`;
        }
      }

      if (syncedResult.penaltyNote && !dynamicFeedback.includes(syncedResult.penaltyNote)) {
        dynamicFeedback = `${dynamicFeedback} ${syncedResult.penaltyNote}`.trim();
      }

      if (phonemeAudit?.ipaFeedbackSummary && !isCompletelyOffTopic) {
        dynamicFeedback = isEn
          ? `${dynamicFeedback} 🔬 IPA Phonetics: ${phonemeAudit.ipaFeedbackSummary}`
          : `${dynamicFeedback} 🔬 Âm vị IPA: ${phonemeAudit.ipaFeedbackSummary}`;
      }

      if (antiCheatAudit.isScriptedReadingSuspected) {
        const scriptPrefix = isEn
          ? `🚨 SCRIPTED-READING FLAG (${antiCheatAudit.scriptedConfidence}%): ${antiCheatAudit.scriptedReadingReason} | `
          : `🚨 CẢNH BÁO ĐỌC VĂN BẢN SOẠN SẴN (${antiCheatAudit.scriptedConfidence}%): ${antiCheatAudit.scriptedReadingReason} | `;
        dynamicFeedback = `${scriptPrefix}${dynamicFeedback}`;
      }

      const wordAnalysis = buildWordAnalysisArray(transcript, mergedDisplayErrors);
      const {
  cleanedErrorWords,
  cleanedWordAnalysis,
} = sanitizeArenaFalsePastTenseErrors(transcript, mergedDisplayErrors, wordAnalysis);

      await logGradingTelemetryV2({
        appSource: 'ARENA',
        studentCode,
        stationType,
        cefrLevel,
        providerUsed,
        audioSizeBytes: fileSize,
        durationSec: sttMeta.durationSec,
        wordCount,
        wpm: diagnostics.wpm,
        avgLogprob: sttMeta.avgLogprob,
        score: calculatedScore,
        isOffTopic: isCompletelyOffTopic,
        isParroting: diagnostics.isParroting,
        errorCount: mergedDisplayErrors.length,
        transcript,
        errorWords: mergedDisplayErrors,
        feedback: dynamicFeedback,
        status: 'OK',
      });

      return new Response(
        JSON.stringify({
          score: calculatedScore,
          transcript: transcript,
          feedback: dynamicFeedback,
          isWin: calculatedScore >= 70 && !isCompletelyOffTopic && !diagnostics.isParroting && !antiCheatAudit.isScriptedReadingSuspected,
          isOffTopic: isCompletelyOffTopic,
          isParroting: diagnostics.isParroting,
          antiCheatAudit,
          speechMetrics: {
            wpm: diagnostics.wpm,
            effectiveWordCount: wordCount,
            fillerCount: diagnostics.fillerCount,
            ttrScore: diagnostics.ttrScore,
          },
          errorWords: mergedDisplayErrors,
          wordAnalysis: wordAnalysis,
          phonemeAnalysis: phonemeAudit,
          advancedStructures: advancedStructuresUsed,
          provider: providerUsed,
          criteria: syncedResult.criteria
        }),
        {
          status: 200,
          headers: {
            'Content-Type': 'application/json',
            'X-RateLimit-Limit': String(MAX_REQUESTS_PER_WINDOW),
            'X-RateLimit-Remaining': String(remaining),
          },
        }
      );
    }
  } catch (err: any) {
    await logGradingTelemetryV2({
      appSource: 'ARENA',
      status: 'STT_ERROR',
      errorMessage: err?.message || 'Unknown error',
    });
    return new Response(
      JSON.stringify({ error: err.message || 'Serverless grading error' }),
      { status: 500, headers: { 'Content-Type': 'application/json' } }
    );
  }
}// =========================================================================
// 🛡️ MODULE HẬU KIỂM (ARENA): LỌC LỖI BẮT NHẦM THÌ QUÁ KHỨ (VI/EN)
// =========================================================================
const ARENA_PRESENT_HABIT_MARKERS =
  /\b(usually|always|often|sometimes|rarely|seldom|every\s+(day|week|month|year)|now|currently|nowadays|free\s+time|hobby|favorite|favourite|love|like|enjoy|don't\s+need|helps?\s+me)\b/i;

const ARENA_PAST_TENSE_MAP: Record<string, string> = {
  played: 'play',
  went: 'go',
  watched: 'watch',
  stayed: 'stay',
  ate: 'eat',
  drank: 'drink',
  saw: 'see',
  bought: 'buy',
  spent: 'spend',
  made: 'make',
  took: 'take',
  came: 'come',
  met: 'meet',
  had: 'have',
  did: 'do',
  got: 'get',
};

export function sanitizeArenaFalsePastTenseErrors(
  transcript: string,
  errorWords: DetectedGrammarError[],
  wordAnalysis: any[]
): {
  cleanedErrorWords: DetectedGrammarError[];
  cleanedWordAnalysis: any[];
  removedCount: number;
} {
  if (!ARENA_PRESENT_HABIT_MARKERS.test(transcript)) {
    return {
      cleanedErrorWords: errorWords,
      cleanedWordAnalysis: wordAnalysis,
      removedCount: 0,
    };
  }

  let removedCount = 0;

  const isFalsePastError = (word: string, correction: string, reason: string) => {
    const w = (word || '').toLowerCase().trim();
    const c = (correction || '').toLowerCase().trim();
    const r = (reason || '').toLowerCase();

    const isPastSuggestion = ARENA_PAST_TENSE_MAP[c] === w;
    const mentionsPastTense =
      r.includes('quá khứ') || r.includes('past') || r.includes('đã qua') || r.includes('tense');

    return isPastSuggestion && mentionsPastTense;
  };

  const cleanedErrorWords = errorWords.filter((err) => {
    if (isFalsePastError(err.word, err.correction, err.reason)) {
      removedCount++;
      return false;
    }
    return true;
  });

  const cleanedWordAnalysis = wordAnalysis.map((item) => {
    if (
      item?.hasGrammarError &&
      isFalsePastError(item.word, item.correction, item.reason)
    ) {
      return {
        ...item,
        isConfident: true,
        hasGrammarError: false,
        hasPronunciationError: false,
        correction: '',
        reason: '',
      };
    }
    return item;
  });

  return { cleanedErrorWords, cleanedWordAnalysis, removedCount };
}
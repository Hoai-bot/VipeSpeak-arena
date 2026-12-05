// E:\DuAnAI\VipeSpeak-arena\api\generate-cefr-exam.ts
import type { VercelRequest, VercelResponse } from '@vercel/node';

const DOMAINS_BY_AGE: Record<string, string[]> = {
  MIDDLE_SCHOOL: [
    'School Subjects & Teachers',
    'Family & Weekend Activities',
    'Favorite Foods & Healthy Habits',
    'Sports, Hobbies & Music',
    'Pets & Nature',
  ],
  HIGH_SCHOOL: [
    'Extracurricular Clubs & Volunteering',
    'AI & Digital Tools in High School Study',
    'Teenagers & Social Media Balance',
    'Future Career Choices & University Prep',
    'Youth Action for Local Environment',
  ],
  UNIVERSITY_ADULT: [
    'Digital Learning & AI in Education',
    'Sustainable Tourism & Heritage',
    'Future of Work & Career Skills',
    'Urban Transport & Smart Cities',
    'Workplace Communication & Leadership',
  ],
};

export default async function handler(req: VercelRequest, res: VercelResponse) {
  if (req.method !== 'POST') {
    return res.status(405).json({ error: 'Method not allowed' });
  }

  const { ageGroup = 'UNIVERSITY_ADULT', studentCode = '' } = req.body || {};
  const pool = DOMAINS_BY_AGE[ageGroup] || DOMAINS_BY_AGE.UNIVERSITY_ADULT;
  const randomDomain = pool[Math.floor(Math.random() * pool.length)];
  const uniqueNonce = `${Date.now().toString(36).toUpperCase()}-${Math.random().toString(36).substring(2, 6).toUpperCase()}`;

  const apiKey = process.env.GEMINI_API_KEY || process.env.GOOGLE_API_KEY;
  if (!apiKey) {
    return res.status(500).json({ error: 'Missing GEMINI_API_KEY' });
  }

  const ageGuideline =
    ageGroup === 'MIDDLE_SCHOOL'
      ? 'Audience: Middle school students aged 11-15 (CEFR Pre-A1 to B1). Use simple, concrete, everyday school/family vocabulary. NO adult politics, economics, or abstract social issues.'
      : ageGroup === 'HIGH_SCHOOL'
      ? 'Audience: High school students aged 15-18 (CEFR A1 to C1). Keep scenarios relatable to teenagers (education, AI in study, youth culture, environment, future career choices), while allowing Part 3 to challenge strong students up to C1 critical reasoning.'
      : 'Audience: University students & adults aged 18+ (CEFR A2 to C2).';

  const systemPrompt = `You are a certified CEFR English speaking examiner. Generate a BRAND NEW, non-repeatable 3-part speaking placement test.
- ${ageGuideline}
- Topic Domain: ${randomDomain}
- Unique Exam Seed: ${uniqueNonce} (Student: ${studentCode})

Return ONLY valid JSON with this exact schema (no markdown):
{
  "examSeed": "${uniqueNonce}",
  "domain": "${randomDomain}",
  "part1_readAloud": {
    "sentence": "One natural English sentence (10-14 words for middle school, 14-22 words for older learners) rich in clear phonemes about ${randomDomain}.",
    "instructionVi": "Đọc to, rõ ràng câu tiếng Anh phía trên:"
  },
  "part2_situational": {
    "questionEn": "A level-appropriate speaking prompt about ${randomDomain}.",
    "hintVi": "Gợi ý ngắn gọn bằng tiếng Việt (không dịch nguyên văn câu hỏi) giúp thí sinh triển khai ý."
  },
  "part3_critical": {
    "motionEn": "An opinion/reasoning prompt scaled strictly to the target age group (${ageGroup}) about ${randomDomain}.",
    "hintVi": "Hướng dẫn ngắn bằng tiếng Việt cách nêu ý kiến và lý do."
  }
}`;

  try {
    const response = await fetch(
      `https://generativelanguage.googleapis.com/v1beta/models/gemini-2.0-flash:generateContent?key=${apiKey}`,
      {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          contents: [{ parts: [{ text: systemPrompt }] }],
          generationConfig: {
            temperature: 0.95,
            responseMimeType: 'application/json',
          },
        }),
      }
    );

    const data = await response.json();
    const rawText = data?.candidates?.[0]?.content?.parts?.[0]?.text || '';
    const parsed = JSON.parse(rawText);
    return res.status(200).json(parsed);
  } catch (err: any) {
    return res.status(500).json({ error: err?.message || 'Failed to generate dynamic CEFR exam' });
  }
}
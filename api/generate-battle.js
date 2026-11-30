// api/generate-battle.js
import Groq from 'groq-sdk';

const FALLBACK_CHALLENGES = {
  A1: {
    bot_phrase: 'What do you usually do in your free time after school or work?',
    keywords: ['free time', 'relax', 'friends', 'weekend'],
    sample_response: 'In my free time, I usually listen to English music and play badminton with my friends.',
    time_limit_seconds: 20,
  },
  A2: {
    bot_phrase: 'Do you prefer studying online at home or learning in a traditional classroom? Why?',
    keywords: ['online', 'classroom', 'flexible', 'teachers'],
    sample_response: 'I prefer studying online because it is flexible and saves commuting time, although classrooms offer more interaction.',
    time_limit_seconds: 25,
  },
  B1: {
    bot_phrase: 'How has social media changed the way young people communicate today?',
    keywords: ['social media', 'connect', 'instant', 'face-to-face'],
    sample_response: 'Social media allows young people to connect instantly across the world, but it sometimes reduces real face-to-face communication.',
    time_limit_seconds: 30,
  },
  B2: {
    bot_phrase: 'Will Artificial Intelligence create more career opportunities than it replaces in the next decade?',
    keywords: ['automation', 'productivity', 'adapt', 'skills'],
    sample_response: 'While AI will automate routine tasks, it will also generate new high-skill roles for professionals who adapt to emerging technologies.',
    time_limit_seconds: 35,
  },
  C1: {
    bot_phrase: 'Should technology corporations be held legally liable for algorithmic bias and misinformation?',
    keywords: ['accountability', 'regulation', 'transparency', 'algorithms'],
    sample_response: 'Tech giants must bear legal accountability for algorithmic amplification because opaque recommendation systems directly impact public discourse.',
    time_limit_seconds: 45,
  },
};

function getFallbackChallenge(level) {
  const normLevel = String(level || 'B1').toUpperCase();
  const base = FALLBACK_CHALLENGES[normLevel] || FALLBACK_CHALLENGES.B1;
  return {
    battle_id: `arena_fallback_${Date.now()}`,
    ...base,
  };
}

export default async function handler(req, res) {
  res.setHeader('Access-Control-Allow-Credentials', 'true');
  res.setHeader('Access-Control-Allow-Origin', '*');
  res.setHeader('Access-Control-Allow-Methods', 'GET,OPTIONS,POST');
  res.setHeader(
    'Access-Control-Allow-Headers',
    'X-CSRF-Token, X-Requested-With, Accept, Accept-Version, Content-Length, Content-MD5, Content-Type, Date, X-Api-Version'
  );

  if (req.method === 'OPTIONS') {
    return res.status(200).end();
  }

  if (req.method !== 'POST') {
    return res.status(405).json({ success: false, error: 'Method Not Allowed' });
  }

  let parsedBody = req.body || {};
  if (typeof parsedBody === 'string') {
    try {
      parsedBody = JSON.parse(parsedBody);
    } catch {
      parsedBody = {};
    }
  }

  const topic = String(parsedBody.topic || 'Technology & Education').slice(0, 120);
  const level = String(parsedBody.level || 'B1').toUpperCase();
  const mode = String(parsedBody.mode || 'SOLO').toUpperCase();

  if (!process.env.GROQ_API_KEY) {
    return res.status(200).json({
      success: true,
      fallback: true,
      data: getFallbackChallenge(level),
    });
  }

  try {
    const groq = new Groq({
      apiKey: process.env.GROQ_API_KEY,
      timeout: 12000,
    });

    const systemPrompt = `You are the AI Referee and Speaking Examiner in VipeSpeak Arena.
Generate a dynamic English speaking challenge in strict JSON format.
CEFR Level: ${level}
Arena Mode: ${mode}
Topic: ${topic}

Return ONLY a valid JSON object matching this exact schema:
{
  "battle_id": "arena_${Date.now()}",
  "bot_phrase": "A clear, engaging English prompt or debate motion tailored to CEFR ${level}",
  "keywords": ["key1", "key2", "key3", "key4"],
  "sample_response": "A natural, high-scoring CEFR ${level} model response (2-3 sentences)",
  "time_limit_seconds": 30
}`;

    const chatCompletion = await groq.chat.completions.create({
      messages: [
        { role: 'system', content: systemPrompt },
        { role: 'user', content: `Generate a ${level} ${mode} challenge about: ${topic}` },
      ],
      model: 'llama-3.3-70b-versatile',
      temperature: 0.7,
      max_tokens: 350,
      response_format: { type: 'json_object' },
    });

    const rawContent = chatCompletion.choices?.[0]?.message?.content || '{}';
    const aiResponse = JSON.parse(rawContent);

    if (!aiResponse.bot_phrase) {
      throw new Error('Incomplete AI JSON payload');
    }

    return res.status(200).json({
      success: true,
      data: {
        battle_id: aiResponse.battle_id || `arena_${Date.now()}`,
        bot_phrase: String(aiResponse.bot_phrase),
        keywords: Array.isArray(aiResponse.keywords) ? aiResponse.keywords : [],
        sample_response: String(aiResponse.sample_response || ''),
        time_limit_seconds: Number(aiResponse.time_limit_seconds) || 30,
      },
    });
  } catch (error) {
    console.error('Groq Battle Proxy Fallback:', error?.message || error);
    // Trả về đề dự phòng chuẩn CEFR để thí sinh không bao giờ bị kẹt màn hình nếu API chậm
    return res.status(200).json({
      success: true,
      fallback: true,
      data: getFallbackChallenge(level),
    });
  }
}
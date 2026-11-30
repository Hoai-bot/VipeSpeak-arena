// api/generate-topic.ts
import type { VercelRequest, VercelResponse } from '@vercel/node';

interface TopicPayload {
  title: string;
  contextDesc: string;
  prompt: string;
  hintVi: string;
}

const FALLBACK_TOPICS: Record<string, TopicPayload> = {
  SOLO: {
    title: 'Công Nghệ Trong Học Tập Hiện Đại',
    contextDesc: 'Trình bày quan điểm cá nhân về vai trò của công nghệ số đối với việc tự học tiếng Anh.',
    prompt: 'How has technology changed the way students learn English today? Give at least one specific example.',
    hintVi: 'Nêu 2 lợi ích chính (tiết kiệm thời gian, luyện phát âm mọi lúc) kèm 1 ví dụ thực tế.',
  },
  RELAY: {
    title: 'Tiếp Sức: Giao Thông Xanh Cho Sinh Viên',
    contextDesc: 'Thành viên 1 đưa ra luận điểm mở đầu, Thành viên 2 nối tiếp ý mới hoặc mở rộng giải pháp.',
    prompt: 'Public transportation should be free for all university students to reduce traffic congestion.',
    hintVi: 'Người 1 nêu lợi ích môi trường/chi phí; Người 2 bổ sung giải pháp quản lý hoặc phản biện nhẹ.',
  },
  ROLEPLAY: {
    title: 'Nhập Vai: Thương Lượng Lịch Làm Việc Nhóm',
    contextDesc: 'Hai thành viên đóng vai trưởng nhóm và thành viên thảo luận cách phân chia công việc trước hạn nộp.',
    prompt: 'We only have two days left before our presentation, and our slides are still unfinished. How should we divide the remaining work?',
    hintVi: 'Sử dụng mẫu câu đề nghị và thống nhất lịch trình (How about..., Let us..., I agree if...).',
  },
  DEBATE: {
    title: 'Tranh Biện: Trí Tuệ Nhân Tạo & Việc Làm Tương Lai',
    contextDesc: 'Phe Ủng Hộ và Phe Phản Đối tranh luận về tác động của AI đến cơ hội nghề nghiệp của sinh viên.',
    prompt: 'Artificial Intelligence will create more high-value jobs than it replaces over the next ten years.',
    hintVi: 'Dùng từ nối học thuật (Furthermore, On the other hand, Consequently) và đưa dẫn chứng cụ thể.',
  },
};

function getFallbackTopic(tier?: string): TopicPayload {
  const key = String(tier || 'ROLEPLAY').toUpperCase();
  return FALLBACK_TOPICS[key] || FALLBACK_TOPICS.ROLEPLAY;
}

export default async function handler(req: VercelRequest, res: VercelResponse) {
  res.setHeader('Access-Control-Allow-Credentials', 'true');
  res.setHeader('Access-Control-Allow-Origin', '*');
  res.setHeader('Access-Control-Allow-Methods', 'POST,OPTIONS');
  res.setHeader(
    'Access-Control-Allow-Headers',
    'X-CSRF-Token, X-Requested-With, Accept, Accept-Version, Content-Length, Content-MD5, Content-Type, Date, X-Api-Version'
  );

  if (req.method === 'OPTIONS') {
    return res.status(200).end();
  }

  if (req.method !== 'POST') {
    return res.status(405).json({ error: 'Method not allowed' });
  }

  let parsedBody: any = req.body || {};
  if (typeof parsedBody === 'string') {
    try {
      parsedBody = JSON.parse(parsedBody);
    } catch {
      parsedBody = {};
    }
  }

  const tier = String(parsedBody.tier || 'ROLEPLAY').toUpperCase();
  const level = String(parsedBody.level || 'B1').toUpperCase();
  const promptInstruction = parsedBody.promptInstruction
    ? String(parsedBody.promptInstruction)
    : '';
  const rawTemp = Number(parsedBody.temperature);
  const safeTemperature = Number.isFinite(rawTemp)
    ? Math.min(1.2, Math.max(0.2, rawTemp))
    : 0.85;

  const apiKey = process.env.GROQ_API_KEY_NEW || process.env.GROQ_API_KEY;
  if (!apiKey) {
    return res.status(200).json(getFallbackTopic(tier));
  }

  const finalPrompt =
    promptInstruction ||
    `You are an expert English language examiner for Station 2 (Reflex & Interaction Arena).
Generate 1 UNIQUE speaking challenge for CEFR level ${level} in tier ${tier}.
Seed: ${Date.now()}-${Math.random().toString(36).slice(2, 8)}.
Rules:
- SOLO: 1 engaging situational reflex question/scenario suitable for CEFR ${level}.
- RELAY: Partner A speaks a premise, Partner B extends or counters with a new supporting idea.
- ROLEPLAY: Realistic interpersonal situation/negotiation between 2 roles.
- DEBATE: A clear, balanced debatable motion for PRO vs. CON rounds.
Respond ONLY with raw valid JSON:
{"title": "Tiêu đề ngắn gọn bằng tiếng Việt", "contextDesc": "Mô tả bối cảnh bằng tiếng Việt", "prompt": "Clear English spoken prompt or scenario", "hintVi": "Tóm tắt gợi ý từ vựng/cấu trúc bằng tiếng Việt"}`;

  const controller = new AbortController();
  const timeoutHandle = setTimeout(() => controller.abort(), 12000);

  try {
    const response = await fetch('https://api.groq.com/openai/v1/chat/completions', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${apiKey}`,
      },
      signal: controller.signal,
      body: JSON.stringify({
        model: 'llama-3.3-70b-versatile',
        messages: [{ role: 'user', content: finalPrompt }],
        temperature: safeTemperature,
        max_tokens: 350,
        response_format: { type: 'json_object' },
      }),
    });

    if (!response.ok) {
      throw new Error(`Groq HTTP ${response.status}`);
    }

    const data = await response.json();
    const rawContent = data?.choices?.[0]?.message?.content || '{}';
    const parsed = JSON.parse(rawContent);
    const fallback = getFallbackTopic(tier);

    return res.status(200).json({
      title: String(parsed.title || fallback.title),
      contextDesc: String(parsed.contextDesc || fallback.contextDesc),
      prompt: String(parsed.prompt || fallback.prompt),
      hintVi: String(parsed.hintVi || fallback.hintVi),
    });
  } catch (err: any) {
    console.error('generate-topic fallback triggered:', err?.message || err);
    return res.status(200).json(getFallbackTopic(tier));
  } finally {
    clearTimeout(timeoutHandle);
  }
}
// api/tts.js
import { MsEdgeTTS, OUTPUT_FORMAT } from 'msedge-tts';

const VOICE_MAP = {
  nova: 'en-US-JennyNeural',        // Giọng nữ Mỹ tự nhiên chuẩn phòng thu
  shimmer: 'en-US-AriaNeural',      // Giọng nữ Mỹ truyền cảm
  onyx: 'en-US-ChristopherNeural',  // Giọng nam trầm
  echo: 'en-US-GuyNeural',          // Giọng nam rõ ràng
  alloy: 'en-US-EricNeural',        // Giọng nam trung tính
  uk_female: 'en-GB-SoniaNeural',   // Giọng nữ Anh - Anh (Cambridge)
  uk_male: 'en-GB-RyanNeural',      // Giọng nam Anh - Anh (Cambridge)
};

function sanitizeTtsText(raw) {
  return String(raw || '')
    .replace(/[<>&"]/g, ' ')
    .replace(/\s+/g, ' ')
    .trim()
    .slice(0, 500);
}

function resolveEdgeVoice(requested) {
  const key = String(requested || 'nova').trim();
  const lower = key.toLowerCase();
  if (VOICE_MAP[lower]) return VOICE_MAP[lower];
  if (/^[a-z]{2}-[A-Z]{2}-[a-zA-Z]+Neural$/.test(key)) return key;
  return VOICE_MAP.nova;
}

export default async function handler(req, res) {
  res.setHeader('Access-Control-Allow-Credentials', 'true');
  res.setHeader('Access-Control-Allow-Origin', '*');
  res.setHeader('Access-Control-Allow-Methods', 'GET,OPTIONS,POST');
  res.setHeader(
    'Access-Control-Allow-Headers',
    'X-CSRF-Token, X-Requested-With, Accept, Accept-Version, Content-Length, Content-MD5, Content-Type, Date, X-Api-Version, Range'
  );

  if (req.method === 'OPTIONS') {
    return res.status(200).end();
  }

  let text = '';
  let requestedVoice = 'nova';

  if (req.method === 'GET') {
    text = String(req.query?.text || '');
    if (req.query?.voice) requestedVoice = String(req.query.voice);
  } else if (req.method === 'POST') {
    let body = req.body || {};
    if (typeof body === 'string') {
      try {
        body = JSON.parse(body);
      } catch {
        body = {};
      }
    }
    text = String(body.text || '');
    if (body.voice) requestedVoice = String(body.voice);
  } else {
    return res.status(405).json({ error: 'Method Not Allowed' });
  }

  const cleanText = sanitizeTtsText(text);
  if (!cleanText) {
    return res.status(400).json({ error: 'Text content is required' });
  }

  const edgeVoice = resolveEdgeVoice(requestedVoice);
  let tts = null;

  try {
    tts = new MsEdgeTTS();
    await tts.setMetadata(edgeVoice, OUTPUT_FORMAT.AUDIO_24KHZ_48KBITRATE_MONO_MP3);

    const synthesizePromise = (async () => {
      const streamResult = await tts.toStream(cleanText);
      const audioStream = streamResult.audioStream || streamResult;

      const chunks = [];
      await new Promise((resolve, reject) => {
        audioStream.on('data', (chunk) => chunks.push(chunk));
        audioStream.on('close', resolve);
        audioStream.on('end', resolve);
        audioStream.on('error', reject);
      });
      return Buffer.concat(chunks);
    })();

    const timeoutPromise = new Promise((_, reject) =>
      setTimeout(() => reject(new Error('Edge TTS synthesis timeout (10s)')), 10000)
    );

    const audioBuffer = await Promise.race([synthesizePromise, timeoutPromise]);
    if (!audioBuffer || audioBuffer.length === 0) {
      throw new Error('Empty audio buffer from Edge TTS');
    }

    const totalLength = audioBuffer.length;
    res.setHeader('Accept-Ranges', 'bytes');
    res.setHeader('Content-Type', 'audio/mpeg');
    res.setHeader('Cache-Control', 'public, max-age=86400, s-maxage=86400');

    // Xử lý Range Request cho Safari iOS
    const range = req.headers.range;
    if (range && range.startsWith('bytes=')) {
      const parts = range.replace(/bytes=/, '').split('-');
      const start = parts[0] ? parseInt(parts[0], 10) : 0;
      const end = parts[1] ? parseInt(parts[1], 10) : totalLength - 1;

      if (Number.isNaN(start) || Number.isNaN(end) || start < 0 || start >= totalLength || end >= totalLength || start > end) {
        res.setHeader('Content-Range', `bytes */${totalLength}`);
        return res.status(416).end();
      }

      const chunkSize = end - start + 1;
      const slicedBuffer = audioBuffer.slice(start, end + 1);

      res.setHeader('Content-Range', `bytes ${start}-${end}/${totalLength}`);
      res.setHeader('Content-Length', chunkSize);
      return res.status(206).send(slicedBuffer);
    }

    res.setHeader('Content-Length', totalLength);
    return res.status(200).send(audioBuffer);
  } catch (error) {
    console.error('Edge TTS Failure:', error?.message || error);
    return res.status(502).json({ error: 'Edge TTS synthesis failed', details: error?.message });
  } finally {
    if (tts && typeof tts.close === 'function') {
      try {
        tts.close();
      } catch {
        // Bỏ qua lỗi khi đóng socket
      }
    }
  }
}
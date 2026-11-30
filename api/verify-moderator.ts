// E:\DuAnAI\VipeSpeak-arena\api\verify-moderator.ts
import type { VercelRequest, VercelResponse } from '@vercel/node';
import crypto from 'crypto';

function getSigningSecret(expectedPin: string): string {
  return process.env.SUPABASE_SERVICE_ROLE_KEY || expectedPin;
}

function timingSafeCompare(a: string, b: string): boolean {
  const hashA = new Uint8Array(crypto.createHash('sha256').update(a).digest());
  const hashB = new Uint8Array(crypto.createHash('sha256').update(b).digest());
  return crypto.timingSafeEqual(hashA, hashB);
}

/**
 * Helper kiểm tra tính hợp lệ của modToken ở các API quản trị khác
 */
export function verifyModeratorToken(token?: string): boolean {
  if (!token || typeof token !== 'string') return false;
  const parts = token.split('.');
  if (parts.length !== 2) return false;

  const [payload, signature] = parts;
  const match = payload.match(/^MOD:(\d+):([a-f0-9]+)$/i);
  if (!match) return false;

  const expiresAt = Number(match[1]);
  if (!Number.isFinite(expiresAt) || Date.now() > expiresAt) return false;

  const expectedPin = (process.env.MODERATOR_PIN || 'VIPESPEAK2026').trim().toUpperCase();
  const secret = getSigningSecret(expectedPin);
  const expectedSig = crypto.createHmac('sha256', secret).update(payload).digest('hex');

  return timingSafeCompare(signature, expectedSig);
}

export default async function handler(req: VercelRequest, res: VercelResponse) {
  res.setHeader('Access-Control-Allow-Credentials', 'true');
  res.setHeader('Access-Control-Allow-Origin', '*');
  res.setHeader('Access-Control-Allow-Methods', 'POST,OPTIONS');
  res.setHeader(
    'Access-Control-Allow-Headers',
    'X-CSRF-Token, X-Requested-With, Accept, Accept-Version, Content-Length, Content-MD5, Content-Type, Date, X-Api-Version, Authorization'
  );

  if (req.method === 'OPTIONS') {
    return res.status(200).end();
  }

  if (req.method !== 'POST') {
    return res.status(405).json({ success: false, message: 'Method Not Allowed' });
  }

  try {
    let parsedBody: any = req.body || {};
    if (typeof parsedBody === 'string') {
      try {
        parsedBody = JSON.parse(parsedBody);
      } catch {
        parsedBody = {};
      }
    }

    const submittedPin = String(parsedBody.pin || '').trim().toUpperCase().slice(0, 64);
    const expectedPin = (process.env.MODERATOR_PIN || 'VIPESPEAK2026').trim().toUpperCase();

    if (!submittedPin || !timingSafeCompare(submittedPin, expectedPin)) {
      return res.status(401).json({
        success: false,
        message: 'Mã PIN Giảng viên / Ban Tổ Chức không chính xác.',
      });
    }

    const secret = getSigningSecret(expectedPin);
    const expiresAt = Date.now() + 4 * 60 * 60 * 1000; // Hiệu lực 4 giờ
    const nonce = crypto.randomBytes(6).toString('hex');
    const tokenPayload = `MOD:${expiresAt}:${nonce}`;
    const signature = crypto.createHmac('sha256', secret).update(tokenPayload).digest('hex');

    return res.status(200).json({
      success: true,
      modToken: `${tokenPayload}.${signature}`,
      expiresAt,
    });
  } catch (err: any) {
    return res.status(500).json({
      success: false,
      message: err?.message || 'Internal Server Error',
    });
  }
}
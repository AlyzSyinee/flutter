import { NextRequest } from 'next/server';
import { createHmac, timingSafeEqual } from 'crypto';
export function isBuildAuthenticated(req: NextRequest): boolean {
  const secret = process.env.AUTH_SECRET, value = req.cookies.get('alyz_build_session')?.value;
  if (!secret || !value) return false;
  const [payload, signature] = value.split('.');
  if (!payload || !signature) return false;
  const expected = createHmac('sha256', secret).update(payload).digest('hex');
  const a = Buffer.from(signature), b = Buffer.from(expected);
  if (a.length !== b.length || !timingSafeEqual(a, b)) return false;
  try { const data = JSON.parse(Buffer.from(payload, 'base64url').toString()); return data.u === process.env.BUILD_USERNAME && Number(data.exp) > Date.now(); }
  catch { return false; }
}

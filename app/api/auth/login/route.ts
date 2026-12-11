import { NextRequest, NextResponse } from 'next/server';
import { createHmac, timingSafeEqual } from 'crypto';
export const runtime = 'nodejs';
function sign(value: string) { return createHmac('sha256', process.env.AUTH_SECRET || '').update(value).digest('hex'); }
export async function POST(req: NextRequest) {
  try {
    const { username, password } = await req.json();
    const eu = process.env.BUILD_USERNAME, ep = process.env.BUILD_PASSWORD, secret = process.env.AUTH_SECRET;
    if (!eu || !ep || !secret) return NextResponse.json({ error: 'Environment login belum lengkap di Vercel.' }, { status: 500 });
    const ub = Buffer.from(typeof username === 'string' ? username : '');
    const eb = Buffer.from(eu);
    const pb = Buffer.from(typeof password === 'string' ? password : '');
    const epb = Buffer.from(ep);
    const userOk = ub.length === eb.length && timingSafeEqual(ub, eb);
    const passOk = pb.length === epb.length && timingSafeEqual(pb, epb);
    if (!userOk || !passOk) return NextResponse.json({ error: 'Username atau password salah.' }, { status: 401 });
    const expires = Date.now() + 8 * 60 * 60 * 1000;
    const payload = Buffer.from(JSON.stringify({ u: eu, exp: expires })).toString('base64url');
    const response = NextResponse.json({ ok: true });
    response.cookies.set('alyz_build_session', `${payload}.${sign(payload)}`, { httpOnly: true, secure: process.env.NODE_ENV === 'production', sameSite: 'strict', path: '/', maxAge: 8 * 60 * 60 });
    return response;
  } catch { return NextResponse.json({ error: 'Permintaan login tidak valid.' }, { status: 400 }); }
}

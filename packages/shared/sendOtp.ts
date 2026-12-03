import crypto from 'crypto';
import { admin, getUser, hash, normalize, sendSms } from './server';
const err = (error: string, status: number) => Response.json({ error }, { status });
export async function POST(req: Request) {
  const user = await getUser(req); if (!user) return err('Please log in', 401);
  const phone = normalize((await req.json()).phone ?? ''); if (!phone) return err('Enter a valid Nepali mobile number', 400);
  const db = admin();
  const { data: taken } = await db.from('profiles').select('id').eq('phone', phone).not('phone_verified_at', 'is', null).neq('id', user.id).maybeSingle();
  if (taken) return err('This number is already used', 409);
  const { count } = await db.from('phone_otps').select('*', { count: 'exact', head: true }).eq('user_id', user.id).gte('created_at', new Date(Date.now() - 3600e3).toISOString());
  if ((count ?? 0) >= 3) return err('Too many codes requested. Try again in an hour.', 429);
  const code = String(crypto.randomInt(100000, 1000000));
  await db.from('phone_otps').insert({ user_id: user.id, phone, code_hash: hash(code, user.id), expires_at: new Date(Date.now() + 5 * 60e3).toISOString() });
  await sendSms(phone, `Your verification code is ${code}`);
  return Response.json({ ok: true });
}

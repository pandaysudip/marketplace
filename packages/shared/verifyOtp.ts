import { admin, getUser, hash } from './server';
const err = (error: string) => Response.json({ error }, { status: 400 });
export async function POST(req: Request) {
  const user = await getUser(req); if (!user) return Response.json({ error: 'Please log in' }, { status: 401 });
  const { code } = await req.json(); const db = admin(); const now = new Date().toISOString();
  const { data: o } = await db.from('phone_otps').select('*').eq('user_id', user.id).gt('expires_at', now).order('created_at', { ascending: false }).limit(1).maybeSingle();
  if (!o || o.attempts >= 5) return err('Code expired. Request a new one.');
  if (o.code_hash !== hash(String(code), user.id)) {
    await db.from('phone_otps').update({ attempts: o.attempts + 1 }).eq('id', o.id); return err('Wrong code');
  }
  const { error } = await db.from('profiles').update({ phone: o.phone, phone_verified_at: now }).eq('id', user.id);
  if (error) return err('Could not save number');
  await db.from('phone_otps').delete().eq('user_id', user.id);
  return Response.json({ ok: true });
}

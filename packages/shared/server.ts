import { createClient } from '@supabase/supabase-js';
import crypto from 'crypto';
export const admin = () => createClient(process.env.NEXT_PUBLIC_SUPABASE_URL!, process.env.SUPABASE_SERVICE_ROLE_KEY!);
export async function getUser(req: Request) {
  const t = req.headers.get('authorization')?.replace('Bearer ', '');
  if (!t) return null;
  const { data } = await admin().auth.getUser(t);
  return data.user;
}
export const hash = (code: string, uid: string) =>
  crypto.createHash('sha256').update(code + uid + process.env.OTP_SECRET).digest('hex');
export const normalize = (p: string) => {
  const m = p.replace(/[\s-]/g, '').match(/^(?:\+977)?(9[678]\d{8})$/);
  return m ? '+977' + m[1] : null;
};
// Sparrow SMS shown as an example: confirm the endpoint/params in your provider's docs.
export async function sendSms(to: string, text: string) {
  if (!process.env.SPARROW_TOKEN) { console.log('[DEV SMS]', to, text); return; }
  await fetch('https://api.sparrowsms.com/v2/sms/', {
    method: 'POST', headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
    body: new URLSearchParams({ token: process.env.SPARROW_TOKEN, from: process.env.SPARROW_FROM ?? '', to: to.replace('+977', ''), text }),
  });
}

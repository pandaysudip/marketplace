'use client';
import { useState } from 'react';
import { authHeaders } from './supabase';
export default function PhoneVerify({ onDone }: { onDone: () => void }) {
  const [phone, setPhone] = useState(''); const [code, setCode] = useState('');
  const [sent, setSent] = useState(false); const [msg, setMsg] = useState('');
  const call = async (path: string, body: object) => {
    const r = await fetch(path, { method: 'POST', headers: await authHeaders(), body: JSON.stringify(body) });
    const j = await r.json(); if (!r.ok) throw new Error(j.error || 'Failed'); return j;
  };
  const input = { height: 52, borderRadius: 14, border: '1px solid #ccc', padding: '0 16px', fontSize: 16 } as const;
  return (
    <div style={{ display: 'grid', gap: 12, maxWidth: 360 }}>
      <h2>Verify your phone to sell</h2>
      <input style={input} placeholder="98XXXXXXXX" value={phone} onChange={(e) => setPhone(e.target.value)} aria-label="Mobile number" />
      <button onClick={() => call('/api/phone/send', { phone }).then(() => { setSent(true); setMsg('Code sent by SMS'); }).catch((e) => setMsg(e.message))}>Send code</button>
      {sent && (<>
        <input style={input} placeholder="6-digit code" value={code} onChange={(e) => setCode(e.target.value)} aria-label="Code" inputMode="numeric" />
        <button onClick={() => call('/api/phone/verify', { code }).then(onDone).catch((e) => setMsg(e.message))}>Verify</button>
      </>)}
      <p role="status">{msg}</p>
    </div>);
}

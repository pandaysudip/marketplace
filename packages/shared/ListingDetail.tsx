'use client';
import { useEffect, useState } from 'react';
import { supabase } from './supabase';
import type { AppConfig } from './types';
export default function ListingDetail({ id, config }: { id: string; config: AppConfig }) {
  const [l, setL] = useState<any>(null); const [phone, setPhone] = useState<string | null>(null); const [msg, setMsg] = useState('');
  useEffect(() => { supabase.from('listings').select('*').eq('id', id).single().then(({ data }) => setL(data)); }, [id]);
  const reveal = async () => {
    const { data, error } = await supabase.rpc('seller_phone', { p_listing: id });
    if (error || !data) setMsg('Please log in to see the seller number.'); else setPhone(data);
  };
  if (!l) return <p>Loading…</p>;
  const btn = { height: 48, padding: '0 20px', borderRadius: 14, border: 0, background: config.accent, color: 'var(--on-accent)', fontWeight: 700, marginRight: 8 } as const;
  return (
    <div style={{ maxWidth: 560 }}>
      <div style={{ display: 'flex', gap: 8, overflow: 'auto' }}>{l.images?.map((u: string) => <img key={u} src={u} alt="" style={{ height: 220, borderRadius: 12 }} />)}</div>
      <h1>{l.title}</h1>
      <h2 style={{ color: config.accent }}>Rs. {Number(l.price).toLocaleString('en-IN')} {l.negotiable && <small>(negotiable)</small>}</h2>
      <p>{l.area}</p>
      {Object.entries(l.details || {}).map(([k, v]) => <div key={k}><b>{k.replace(/_/g, ' ')}:</b> {String(v)}</div>)}
      <p>{l.description}</p>
      {phone ? (<><a style={{ ...btn, display: 'inline-block', lineHeight: '48px' }} href={`tel:${phone}`}>Call {phone}</a>
        <a style={{ ...btn, display: 'inline-block', lineHeight: '48px' }} href={`https://wa.me/${phone.replace('+', '')}`}>WhatsApp</a></>)
        : <button style={btn} onClick={reveal}>Show number</button>}
      <p role="status">{msg}</p>
      <p style={{ fontSize: 12 }}>Meet in a public place. Never pay in advance.</p>
    </div>);
}

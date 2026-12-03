'use client';
import { useEffect, useState } from 'react';
import { supabase } from './supabase';
import { useLocation } from './useLocation';
import PhoneVerify from './PhoneVerify';
import type { AppConfig } from './types';

export default function PostForm({ config }: { config: AppConfig }) {
  const [uid, setUid] = useState<string | null>(null);
  const [verified, setVerified] = useState<boolean | null>(null);
  const { coords, status, request } = useLocation();
  const [f, setF] = useState<any>({ title: '', price: '', description: '', area: '', negotiable: true, details: {} });
  const [files, setFiles] = useState<File[]>([]);
  const [msg, setMsg] = useState('');
  useEffect(() => {
    (async () => {
      const { data } = await supabase.auth.getUser();
      setUid(data.user?.id ?? null);
      if (!data.user) return setVerified(false);
      const { data: p } = await supabase.from('profiles').select('phone_verified_at').eq('id', data.user.id).single();
      setVerified(!!p?.phone_verified_at);
    })();
  }, []);
  if (verified === null) return <p>Loading…</p>;
  if (!uid) return <p>Please <a href="/login">log in</a> first.</p>;
  if (!verified) return <PhoneVerify onDone={() => setVerified(true)} />;

  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!coords) return setMsg('Turn on location so nearby buyers can find your listing.');
    setMsg('Saving…');
    const urls: string[] = [];
    for (const file of files.slice(0, 4)) {
      const path = `${uid}/${crypto.randomUUID()}-${file.name.replace(/\s/g, '_')}`;
      const { error } = await supabase.storage.from('listing-images').upload(path, file);
      if (!error) urls.push(supabase.storage.from('listing-images').getPublicUrl(path).data.publicUrl);
    }
    // rounded to ~100 m so the exact spot (home) is not exposed
    const lat = coords.lat.toFixed(3), lng = coords.lng.toFixed(3);
    const { data, error } = await supabase.from('listings').insert({
      site: config.site, seller_id: uid, title: f.title, description: f.description, price: Number(f.price),
      negotiable: f.negotiable, area: f.area, images: urls, details: f.details, location: `SRID=4326;POINT(${lng} ${lat})`,
    }).select('id').single();
    if (error) setMsg(error.message); else window.location.href = `/listing/${data.id}`;
  };
  const input = { height: 48, borderRadius: 12, border: '1px solid #ccc', padding: '0 12px', fontSize: 16, width: '100%', boxSizing: 'border-box' } as const;
  const setD = (k: string, v: string) => setF({ ...f, details: { ...f.details, [k]: v } });
  return (
    <form onSubmit={submit} style={{ display: 'grid', gap: 12, maxWidth: 420 }}>
      <h2>Post a listing</h2>
      <input style={input} required placeholder="Title" value={f.title} onChange={(e) => setF({ ...f, title: e.target.value })} aria-label="Title" />
      <input style={input} required type="number" placeholder="Price (Rs.)" value={f.price} onChange={(e) => setF({ ...f, price: e.target.value })} aria-label="Price" />
      {config.fields.map((fd) => fd.type === 'select' ? (
        <select key={fd.key} style={input} required defaultValue="" onChange={(e) => setD(fd.key, e.target.value)} aria-label={fd.label}>
          <option value="" disabled>{fd.label}</option>{fd.options!.map((o) => <option key={o}>{o}</option>)}</select>
      ) : <input key={fd.key} style={input} type={fd.type} placeholder={fd.label} onChange={(e) => setD(fd.key, e.target.value)} aria-label={fd.label} />)}
      <textarea style={{ ...input, height: 90, padding: 12 }} placeholder="Description" value={f.description} onChange={(e) => setF({ ...f, description: e.target.value })} aria-label="Description" />
      <input style={input} placeholder="Area / landmark (e.g. Baneshwor)" value={f.area} onChange={(e) => setF({ ...f, area: e.target.value })} aria-label="Area" />
      <label><input type="checkbox" checked={f.negotiable} onChange={(e) => setF({ ...f, negotiable: e.target.checked })} /> Negotiable</label>
      <input type="file" accept="image/*" multiple onChange={(e) => setFiles(Array.from(e.target.files || []))} aria-label="Photos" />
      <button type="button" onClick={request} style={{ height: 48 }}>
        {coords ? 'Location set ✓' : status === 'denied' ? 'Location blocked — allow it in browser settings' : 'Use my current location'}</button>
      <button type="submit" style={{ height: 52, borderRadius: 14, border: 0, background: config.accent, color: 'var(--on-accent)', fontWeight: 700, fontSize: 16 }}>Publish</button>
      <p role="status">{msg}</p>
    </form>);
}

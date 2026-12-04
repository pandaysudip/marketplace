"use client";
import { useEffect, useState } from "react";
import { supabase } from "./supabase";
import { useLocation } from "./useLocation";
import type { AppConfig } from "./types";

const normalize = (p: string) => {
  const m = p.replace(/[\s-]/g, "").match(/^(?:\+977)?(9[678]\d{8})$/);
  return m ? "+977" + m[1] : null;
};

export default function PostForm({ config }: { config: AppConfig }) {
  const [uid, setUid] = useState<string | null | undefined>(undefined);
  const { coords, status, request } = useLocation();
  const [f, setF] = useState<any>({
    title: "",
    price: "",
    phone: "",
    description: "",
    area: "",
    negotiable: true,
    details: {},
  });
  const [files, setFiles] = useState<File[]>([]);
  const [msg, setMsg] = useState("");
  useEffect(() => {
    supabase.auth.getUser().then(({ data }) => setUid(data.user?.id ?? null));
  }, []);
  if (uid === undefined) return <p className="muted">Loading…</p>;
  if (!uid)
    return (
      <p>
        Please <a href="/login">log in</a> first.
      </p>
    );

  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    const phone = normalize(f.phone);
    if (!phone)
      return setMsg("Enter a valid Nepali mobile number, like 98XXXXXXXX.");
    if (!coords)
      return setMsg("Turn on location so nearby buyers can find your listing.");
    setMsg("Saving…");
    const urls: string[] = [];
    for (const file of files.slice(0, 4)) {
      const path = `${uid}/${crypto.randomUUID()}-${file.name.replace(/\s/g, "_")}`;
      const { error } = await supabase.storage
        .from("listing-images")
        .upload(path, file);
      if (!error)
        urls.push(
          supabase.storage.from("listing-images").getPublicUrl(path).data
            .publicUrl,
        );
    }
    // rounded to ~100 m so the exact spot (home) is not exposed
    const lat = coords.lat.toFixed(3),
      lng = coords.lng.toFixed(3);
    const { data, error } = await supabase
      .from("listings")
      .insert({
        site: config.site,
        seller_id: uid,
        title: f.title,
        description: f.description,
        price: Number(f.price),
        negotiable: f.negotiable,
        area: f.area,
        images: urls,
        details: f.details,
        location: `SRID=4326;POINT(${lng} ${lat})`,
      })
      .select("id")
      .single();
    if (error) return setMsg(error.message);
    // the phone number is stored privately, apart from the public listing
    const { error: cErr } = await supabase
      .from("listing_contacts")
      .insert({ listing_id: data.id, phone });
    if (cErr) {
      await supabase.from("listings").delete().eq("id", data.id);
      return setMsg(cErr.message);
    }
    window.location.href = `/listing/${data.id}`;
  };
  const input = { height: 48, width: "100%" } as const;
  const setD = (k: string, v: string) =>
    setF({ ...f, details: { ...f.details, [k]: v } });
  return (
    <form onSubmit={submit} style={{ display: "grid", gap: 12, maxWidth: 420 }}>
      <h2>Post a listing</h2>
      <input
        style={input}
        required
        placeholder="Title"
        value={f.title}
        onChange={(e) => setF({ ...f, title: e.target.value })}
        aria-label="Title"
      />
      <input
        style={input}
        required
        type="number"
        placeholder="Price (Rs.)"
        value={f.price}
        onChange={(e) => setF({ ...f, price: e.target.value })}
        aria-label="Price"
      />
      <input
        style={input}
        required
        type="tel"
        inputMode="numeric"
        placeholder="Your mobile number (98XXXXXXXX)"
        value={f.phone}
        onChange={(e) => setF({ ...f, phone: e.target.value })}
        aria-label="Mobile number"
      />
      {config.fields.map((fd) =>
        fd.type === "select" ? (
          <select
            key={fd.key}
            style={input}
            required
            defaultValue=""
            onChange={(e) => setD(fd.key, e.target.value)}
            aria-label={fd.label}
          >
            <option value="" disabled>
              {fd.label}
            </option>
            {fd.options!.map((o) => (
              <option key={o}>{o}</option>
            ))}
          </select>
        ) : (
          <input
            key={fd.key}
            style={input}
            type={fd.type}
            placeholder={fd.label}
            onChange={(e) => setD(fd.key, e.target.value)}
            aria-label={fd.label}
          />
        ),
      )}
      <textarea
        style={{ ...input, height: 90, padding: 12 }}
        placeholder="Description (please don't type phone numbers here)"
        value={f.description}
        onChange={(e) => setF({ ...f, description: e.target.value })}
        aria-label="Description"
      />
      <input
        style={input}
        placeholder="Area / landmark (e.g. Baneshwor)"
        value={f.area}
        onChange={(e) => setF({ ...f, area: e.target.value })}
        aria-label="Area"
      />
      <label>
        <input
          type="checkbox"
          style={{ minHeight: 0 }}
          checked={f.negotiable}
          onChange={(e) => setF({ ...f, negotiable: e.target.checked })}
        />{" "}
        Negotiable
      </label>
      <input
        type="file"
        accept="image/*"
        multiple
        onChange={(e) => setFiles(Array.from(e.target.files || []))}
        aria-label="Photos"
      />
      <button type="button" className="ghost" onClick={request}>
        {coords
          ? "Location set ✓"
          : status === "denied"
            ? "Location blocked: allow it in browser settings"
            : "Use my current location"}
      </button>
      <button type="submit">Publish</button>
      <p role="status" className="muted">
        {msg}
      </p>
    </form>
  );
}

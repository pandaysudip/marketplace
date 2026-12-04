"use client";
import { useCallback, useContext, useEffect, useState } from "react";
import Link from "next/link";
import { supabase } from "./supabase";
import { ConfigContext } from "./Shell";
import ChatWindow from "./ChatWindow";
import { maskContacts, maskEmail } from "./mask";
import type { AppConfig } from "./types";

const input = { height: 48, width: "100%" } as const;

const normalize = (p: string) => {
  const m = p.replace(/[\s-]/g, "").match(/^(?:\+977)?(9[678]\d{8})$/);
  return m ? "+977" + m[1] : null;
};

function EditRow({
  row,
  config,
  onDone,
  onCancel,
}: {
  row: any;
  config: AppConfig;
  onDone: () => void;
  onCancel: () => void;
}) {
  const [f, setF] = useState({
    title: row.title,
    price: String(row.price),
    description: row.description ?? "",
    area: row.area ?? "",
    negotiable: !!row.negotiable,
  });
  const [details, setDetails] = useState<Record<string, string>>(
    row.details ?? {},
  );
  const [images, setImages] = useState<string[]>(row.images ?? []);
  const [files, setFiles] = useState<File[]>([]);
  const [newLoc, setNewLoc] = useState(false);
  const [phone, setPhone] = useState("");
  const [msg, setMsg] = useState("");
  useEffect(() => {
    supabase
      .from("listing_contacts")
      .select("phone")
      .eq("listing_id", row.id)
      .maybeSingle()
      .then(({ data }) => {
        if (data) setPhone(String(data.phone).replace("+977", ""));
      });
  }, [row.id]);
  const save = async (e: React.FormEvent) => {
    e.preventDefault();
    const p = normalize(phone);
    if (!p)
      return setMsg("Enter a valid Nepali mobile number, like 98XXXXXXXX.");
    setMsg("Saving…");
    const urls: string[] = files.length > 0 ? [] : [...images]; // new photos replace the current ones
    for (const file of files.slice(0, 4)) {
      const path = `${row.seller_id}/${crypto.randomUUID()}-${file.name.replace(/\s/g, "_")}`;
      const { error } = await supabase.storage
        .from("listing-images")
        .upload(path, file);
      if (!error)
        urls.push(
          supabase.storage.from("listing-images").getPublicUrl(path).data
            .publicUrl,
        );
    }
    const patch: any = {
      title: f.title,
      price: Number(f.price),
      description: f.description,
      area: f.area,
      negotiable: f.negotiable,
      details,
      images: urls,
    };
    if (newLoc) {
      const pos = await new Promise<GeolocationPosition | null>((res) =>
        navigator.geolocation.getCurrentPosition(res, () => res(null), {
          timeout: 10000,
        }),
      );
      if (!pos)
        return setMsg(
          "Could not read your location. Untick that box or allow location access.",
        );
      patch.location = `SRID=4326;POINT(${pos.coords.longitude.toFixed(3)} ${pos.coords.latitude.toFixed(3)})`;
    }
    const { error } = await supabase
      .from("listings")
      .update(patch)
      .eq("id", row.id);
    if (error) return setMsg(error.message);
    const { error: cErr } = await supabase
      .from("listing_contacts")
      .upsert({ listing_id: row.id, phone: p });
    if (cErr) setMsg(cErr.message);
    else onDone();
  };
  const setD = (k: string, v: string) => setDetails({ ...details, [k]: v });
  return (
    <form
      onSubmit={save}
      className="panel"
      style={{ margin: 0, display: "grid", gap: 10 }}
    >
      <strong>Edit listing</strong>
      <input
        style={input}
        required
        aria-label="Title"
        value={f.title}
        onChange={(e) => setF({ ...f, title: e.target.value })}
      />
      <input
        style={input}
        required
        type="number"
        aria-label="Price"
        value={f.price}
        onChange={(e) => setF({ ...f, price: e.target.value })}
      />
      <input
        style={input}
        required
        type="tel"
        inputMode="numeric"
        aria-label="Mobile number"
        placeholder="Your mobile number (98XXXXXXXX)"
        value={phone}
        onChange={(e) => setPhone(e.target.value)}
      />
      {config.fields.map((fd) =>
        fd.type === "select" ? (
          <select
            key={fd.key}
            style={input}
            aria-label={fd.label}
            value={details[fd.key] ?? ""}
            onChange={(e) => setD(fd.key, e.target.value)}
          >
            <option value="" disabled>
              {fd.label}
            </option>
            {details[fd.key] && !fd.options!.includes(details[fd.key]) && (
              <option>{details[fd.key]}</option>
            )}
            {fd.options!.map((o) => (
              <option key={o}>{o}</option>
            ))}
          </select>
        ) : (
          <input
            key={fd.key}
            style={input}
            type={fd.type}
            aria-label={fd.label}
            placeholder={fd.label}
            value={details[fd.key] ?? ""}
            onChange={(e) => setD(fd.key, e.target.value)}
          />
        ),
      )}
      <textarea
        aria-label="Description"
        style={{ ...input, height: 90 }}
        value={f.description}
        onChange={(e) => setF({ ...f, description: e.target.value })}
      />
      <input
        style={input}
        aria-label="Area"
        placeholder="Area / landmark"
        value={f.area}
        onChange={(e) => setF({ ...f, area: e.target.value })}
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
      <div className="muted">
        Current photos. Choose new photos below to replace them.
      </div>
      <div style={{ display: "flex", gap: 8, flexWrap: "wrap" }}>
        {images.map((u) => (
          <div key={u} style={{ display: "grid", gap: 4 }}>
            <img
              src={u}
              alt=""
              style={{
                width: 72,
                height: 72,
                objectFit: "cover",
                borderRadius: 10,
              }}
            />
            <button
              type="button"
              className="ghost"
              style={{ minHeight: 36, padding: "0 8px", fontSize: 12 }}
              onClick={() => setImages(images.filter((x) => x !== u))}
            >
              Remove
            </button>
          </div>
        ))}
      </div>
      <input
        type="file"
        accept="image/*"
        multiple
        aria-label="Replace photos"
        onChange={(e) => setFiles(Array.from(e.target.files || []))}
      />
      {files.length > 0 && (
        <p className="muted">
          The {images.length} current photo(s) will be replaced by the{" "}
          {Math.min(files.length, 4)} new one(s).
        </p>
      )}
      <label>
        <input
          type="checkbox"
          style={{ minHeight: 0 }}
          checked={newLoc}
          onChange={(e) => setNewLoc(e.target.checked)}
        />{" "}
        Update the listing location to where I am now
      </label>
      <div style={{ display: "flex", gap: 8 }}>
        <button type="submit">Save changes</button>
        <button type="button" className="ghost" onClick={onCancel}>
          Cancel
        </button>
      </div>
      <p role="status" className="muted">
        {msg}
      </p>
    </form>
  );
}

function Inbox({ uid }: { uid: string }) {
  const config = useContext(ConfigContext)!;
  const [rows, setRows] = useState<any[] | null>(null);
  const [open, setOpen] = useState<string | null>(null);
  useEffect(() => {
    supabase
      .from("conversations")
      .select("id,buyer_id,seller_id,created_at,listings(title,site)")
      .or(`buyer_id.eq.${uid},seller_id.eq.${uid}`)
      .order("created_at", { ascending: false })
      .then(({ data }) =>
        setRows(
          (data ?? []).filter((c: any) => {
            const l = Array.isArray(c.listings) ? c.listings[0] : c.listings;
            return l?.site === config.site;
          }),
        ),
      );
  }, [uid, config.site]);
  return (
    <div style={{ marginTop: 24 }}>
      <h2>Messages</h2>
      {rows === null && <p className="muted">Loading…</p>}
      {rows?.length === 0 && (
        <p className="muted">
          No conversations yet. Open a listing and tap Chat to start one.
        </p>
      )}
      <div style={{ display: "grid", gap: 8 }}>
        {rows?.map((c) => {
          const l = Array.isArray(c.listings) ? c.listings[0] : c.listings;
          return (
            <div key={c.id}>
              <button
                className={open === c.id ? "" : "ghost"}
                style={{ width: "100%", textAlign: "left" }}
                onClick={() => setOpen(open === c.id ? null : c.id)}
              >
                {maskContacts(l?.title)}{" "}
                <span style={{ fontWeight: 400 }}>
                  · you are the {c.buyer_id === uid ? "buyer" : "seller"}
                </span>
              </button>
              {open === c.id && <ChatWindow conversationId={c.id} myId={uid} />}
            </div>
          );
        })}
      </div>
    </div>
  );
}

function MyListings({ uid }: { uid: string }) {
  const config = useContext(ConfigContext)!;
  const [rows, setRows] = useState<any[] | null>(null);
  const [editing, setEditing] = useState<string | null>(null);
  const load = useCallback(async () => {
    const { data } = await supabase
      .from("listings")
      .select("*")
      .eq("seller_id", uid)
      .eq("site", config.site)
      .order("created_at", { ascending: false });
    setRows(data ?? []);
  }, [uid, config.site]);
  useEffect(() => {
    load();
  }, [load]);
  const setStatus = async (id: string, status: string) => {
    await supabase.from("listings").update({ status }).eq("id", id);
    load();
  };
  const remove = async (id: string) => {
    if (confirm("Delete this listing for good?")) {
      await supabase.from("listings").delete().eq("id", id);
      load();
    }
  };
  const small = { minHeight: 44, padding: "0 14px", fontSize: 13 } as const;
  return (
    <div style={{ marginTop: 24 }}>
      <h2>My listings</h2>
      {rows === null && <p className="muted">Loading…</p>}
      {rows?.length === 0 && (
        <p className="muted">You have not posted anything yet.</p>
      )}
      <div style={{ display: "grid", gap: 12 }}>
        {rows?.map((r) =>
          editing === r.id ? (
            <EditRow
              key={r.id}
              row={r}
              config={config}
              onCancel={() => setEditing(null)}
              onDone={() => {
                setEditing(null);
                load();
              }}
            />
          ) : (
            <div
              key={r.id}
              className="panel"
              style={{ margin: 0, display: "grid", gap: 10 }}
            >
              <div style={{ display: "flex", gap: 12, alignItems: "center" }}>
                <div
                  className="thumb"
                  style={{
                    width: 72,
                    height: 72,
                    borderRadius: 12,
                    overflow: "hidden",
                    flexShrink: 0,
                  }}
                >
                  {r.images?.[0] && <img src={r.images[0]} alt="" />}
                </div>
                <div>
                  <div className="title">{maskContacts(r.title)}</div>
                  <div className="price" style={{ fontSize: 16 }}>
                    Rs. {Number(r.price).toLocaleString("en-IN")}
                  </div>
                  <span className="badge" style={{ marginTop: 4 }}>
                    {r.status === "active"
                      ? "Live"
                      : r.status === "sold"
                        ? "Sold"
                        : "Hidden"}
                  </span>
                </div>
              </div>
              <div style={{ display: "flex", gap: 8, flexWrap: "wrap" }}>
                <button style={small} onClick={() => setEditing(r.id)}>
                  Edit
                </button>
                <Link href={`/listing/${r.id}`}>
                  <button className="ghost" style={small}>
                    View
                  </button>
                </Link>
                {r.status === "active" ? (
                  <button
                    className="ghost"
                    style={small}
                    onClick={() => setStatus(r.id, "sold")}
                  >
                    Mark as sold
                  </button>
                ) : (
                  <button
                    className="ghost"
                    style={small}
                    onClick={() => setStatus(r.id, "active")}
                  >
                    Relist
                  </button>
                )}
                <button
                  className="ghost"
                  style={small}
                  onClick={() => remove(r.id)}
                >
                  Delete
                </button>
              </div>
            </div>
          ),
        )}
      </div>
    </div>
  );
}

export default function LoginButtons(_props: { accent?: string }) {
  const [user, setUser] = useState<any>(undefined); // undefined = still checking
  useEffect(() => {
    supabase.auth
      .getSession()
      .then(({ data }) => setUser(data.session?.user ?? null));
    const { data: sub } = supabase.auth.onAuthStateChange((_e, s) =>
      setUser(s?.user ?? null),
    );
    return () => sub.subscription.unsubscribe();
  }, []);
  const go = (provider: "google" | "facebook") =>
    supabase.auth.signInWithOAuth({
      provider,
      options: { redirectTo: window.location.origin },
    });
  if (user === undefined) return <p className="muted">Checking login…</p>;
  if (user) {
    return (
      <div>
        <div className="panel" style={{ maxWidth: 360 }}>
          <p>
            You are logged in as
            <br />
            <strong>
              {maskContacts(user.user_metadata?.full_name) ||
                maskEmail(user.email ?? "")}
            </strong>
          </p>
          <p className="muted">{maskEmail(user.email ?? "")}</p>
          <div style={{ display: "grid", gap: 12 }}>
            <Link href="/post">
              <button style={{ width: "100%" }}>Post a listing</button>
            </Link>
            <button className="ghost" onClick={() => supabase.auth.signOut()}>
              Log out
            </button>
          </div>
        </div>
        <Inbox uid={user.id} />
        <MyListings uid={user.id} />
      </div>
    );
  }
  return (
    <div style={{ display: "grid", gap: 12, maxWidth: 360 }}>
      <button onClick={() => go("google")}>Continue with Google</button>
      <button className="ghost" onClick={() => go("facebook")}>
        Continue with Facebook
      </button>
    </div>
  );
}

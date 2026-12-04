"use client";
import { useEffect, useState } from "react";
import { supabase } from "./supabase";
import ChatWindow from "./ChatWindow";
import { maskContacts, maskPhone } from "./mask";
import type { AppConfig } from "./types";

export default function ListingDetail({
  id,
  config,
}: {
  id: string;
  config: AppConfig;
}) {
  const [l, setL] = useState<any>(null);
  const [phone, setPhone] = useState<string | null>(null);
  const [chat, setChat] = useState<{ id: string; me: string } | null>(null);
  const [msg, setMsg] = useState("");
  useEffect(() => {
    supabase
      .from("listings")
      .select("*")
      .eq("id", id)
      .single()
      .then(({ data }) => setL(data));
  }, [id]);

  // one tap: fetch the number (login needed) and open the phone dialer or WhatsApp
  const contact = async (how: "call" | "wa") => {
    const { data: s } = await supabase.auth.getSession();
    if (!s.session) return setMsg("Please log in to call the seller.");
    const { data, error } = await supabase.rpc("seller_phone", {
      p_listing: id,
    });
    if (error || !data) return setMsg("The seller number is not available.");
    setPhone(data);
    window.location.href =
      how === "call"
        ? `tel:${data}`
        : `https://wa.me/${String(data).replace("+", "")}`;
  };
  const openChat = async () => {
    const { data: s } = await supabase.auth.getSession();
    const me = s.session?.user.id;
    if (!me) return setMsg("Please log in to chat with the seller.");
    if (me === l.seller_id)
      return setMsg(
        "This is your listing. Open Account, then Messages, to read replies.",
      );
    const { data: ex } = await supabase
      .from("conversations")
      .select("id")
      .eq("listing_id", id)
      .eq("buyer_id", me)
      .maybeSingle();
    let cid = ex?.id;
    if (!cid) {
      const { data, error } = await supabase
        .from("conversations")
        .insert({ listing_id: id, buyer_id: me, seller_id: l.seller_id })
        .select("id")
        .single();
      if (error) return setMsg(error.message);
      cid = data.id;
    }
    setMsg("");
    setChat({ id: cid, me });
  };
  if (!l) return <p className="muted">Loading…</p>;
  return (
    <div style={{ maxWidth: 560 }}>
      <div style={{ display: "flex", gap: 8, overflow: "auto" }}>
        {l.images?.map((u: string) => (
          <img
            key={u}
            src={u}
            alt=""
            style={{ height: 220, borderRadius: 12 }}
          />
        ))}
      </div>
      <h1>{maskContacts(l.title)}</h1>
      <h2 style={{ color: "var(--accent)" }}>
        Rs. {Number(l.price).toLocaleString("en-IN")}{" "}
        {l.negotiable && <small>(negotiable)</small>}
      </h2>
      <p className="muted">{maskContacts(l.area)}</p>
      {Object.entries(l.details || {}).map(([k, v]) => (
        <div key={k}>
          <b>{k.replace(/_/g, " ")}:</b> {maskContacts(v)}
        </div>
      ))}
      <p>{maskContacts(l.description)}</p>
      <div
        style={{ display: "flex", gap: 8, flexWrap: "wrap", margin: "16px 0" }}
      >
        <button onClick={() => contact("call")}>Call</button>
        <button className="ghost" onClick={() => contact("wa")}>
          WhatsApp
        </button>
        <button className="ghost" onClick={openChat}>
          Chat
        </button>
      </div>
      {phone && (
        <p>
          Seller number:{" "}
          <a
            href={`tel:${phone}`}
            style={{ color: "var(--accent)", fontWeight: 700 }}
          >
            +977 {maskPhone(phone.replace("+977", ""))}
          </a>
        </p>
      )}
      {chat && <ChatWindow conversationId={chat.id} myId={chat.me} />}
      <p role="status" className="muted">
        {msg}
      </p>
      <p className="muted">Meet in a public place. Never pay in advance.</p>
    </div>
  );
}

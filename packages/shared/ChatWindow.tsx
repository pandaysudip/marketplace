"use client";
import { useEffect, useRef, useState } from "react";
import { supabase } from "./supabase";

export default function ChatWindow({
  conversationId,
  myId,
}: {
  conversationId: string;
  myId: string;
}) {
  const [msgs, setMsgs] = useState<any[]>([]);
  const [text, setText] = useState("");
  const box = useRef<HTMLDivElement>(null);
  const load = async () => {
    const { data } = await supabase
      .from("messages")
      .select("*")
      .eq("conversation_id", conversationId)
      .order("created_at");
    setMsgs(data ?? []);
  };
  useEffect(() => {
    load();
    const t = setInterval(load, 3000);
    return () => clearInterval(t);
  }, [conversationId]); // checks for new messages every 3 s
  useEffect(() => {
    box.current?.scrollTo({ top: box.current.scrollHeight });
  }, [msgs.length]);
  const send = async (e: React.FormEvent) => {
    e.preventDefault();
    const body = text.trim();
    if (!body) return;
    setText("");
    await supabase
      .from("messages")
      .insert({ conversation_id: conversationId, sender_id: myId, body });
    load();
  };
  return (
    <div
      className="panel"
      style={{ margin: "12px 0", display: "grid", gap: 10 }}
    >
      <div
        ref={box}
        style={{
          maxHeight: 320,
          minHeight: 120,
          overflowY: "auto",
          display: "grid",
          gap: 6,
          alignContent: "start",
        }}
      >
        {msgs.length === 0 && (
          <p className="muted">No messages yet. Say hello.</p>
        )}
        {msgs.map((m) => (
          <div
            key={m.id}
            style={{
              justifySelf: m.sender_id === myId ? "end" : "start",
              maxWidth: "80%",
              padding: "8px 12px",
              borderRadius: 14,
              wordBreak: "break-word",
              background:
                m.sender_id === myId ? "var(--accent)" : "var(--border)",
              color: m.sender_id === myId ? "var(--on-accent)" : "var(--text)",
            }}
          >
            {m.body}
            <div style={{ fontSize: 11, opacity: 0.7 }}>
              {new Date(m.created_at).toLocaleTimeString([], {
                hour: "2-digit",
                minute: "2-digit",
              })}
            </div>
          </div>
        ))}
      </div>
      <form onSubmit={send} style={{ display: "flex", gap: 8 }}>
        <input
          aria-label="Message"
          placeholder="Type a message"
          value={text}
          maxLength={1000}
          onChange={(e) => setText(e.target.value)}
          style={{ flex: 1, minWidth: 0 }}
        />
        <button type="submit">Send</button>
      </form>
    </div>
  );
}

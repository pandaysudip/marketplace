"use client";
import { createContext, useEffect, useState } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { supabase } from "./supabase";
import type { AppConfig } from "./types";
export const ConfigContext = createContext<AppConfig | null>(null);
const THEME = {
  books: {
    "--bg": "#FBF7F0",
    "--card": "#FFFFFF",
    "--border": "#E7DFD0",
    "--muted": "#5B6B63",
    "--on-accent": "#FFFFFF",
  },
  vehicles: {
    "--bg": "#14171C",
    "--card": "#1E232A",
    "--border": "#3A414B",
    "--muted": "#A9B1BC",
    "--on-accent": "#14171C",
  },
};
export default function Shell({
  config,
  children,
}: {
  config: AppConfig;
  children: React.ReactNode;
}) {
  const path = usePathname();
  const [name, setName] = useState<string | null>(null);
  useEffect(() => {
    const read = (u: any) =>
      setName(
        u
          ? String(u.user_metadata?.full_name || u.email || "Account").split(
              " ",
            )[0]
          : null,
      );
    supabase.auth.getSession().then(({ data }) => read(data.session?.user));
    const { data: sub } = supabase.auth.onAuthStateChange((_e, s) =>
      read(s?.user),
    );
    return () => sub.subscription.unsubscribe();
  }, []);
  const vars = {
    ...THEME[config.site],
    "--accent": config.accent,
    "--text": config.text,
  } as unknown as React.CSSProperties;
  return (
    <ConfigContext.Provider value={config}>
      <div className="shell" style={vars}>
        <header className="top">
          <Link href="/" className="logo">
            {config.name}
          </Link>
          <Link href="/login" className="chip">
            {name ? `Hi, ${name}` : "Login"}
          </Link>
        </header>
        <main className="main">{children}</main>
        <nav className="nav" aria-label="Main">
          <Link href="/" className={path === "/" ? "on" : ""}>
            Home
          </Link>
          <Link href="/post" className="post">
            + Post
          </Link>
          <Link href="/login" className={path === "/login" ? "on" : ""}>
            {name ? "Account" : "Login"}
          </Link>
        </nav>
      </div>
    </ConfigContext.Provider>
  );
}

"use client";
import { useEffect, useMemo, useState } from "react";
import Link from "next/link";
import { supabase } from "./supabase";
import { CITIES, useLocation } from "./useLocation";
import { maskContacts } from "./mask";
import type { AppConfig } from "./types";

const fmtKm = (km: number) =>
  (km < 10 ? km.toFixed(1) : Math.round(km).toLocaleString("en-IN")) +
  " km away";

// Price sorting happens inside each distance band, so close listings always come before far ones.
const BANDS = [10, 25, 50, 100, 300, Infinity];
const bandLabel = (i: number) =>
  i === 0
    ? "Within 10 km"
    : i === BANDS.length - 1
      ? "Over 300 km away"
      : `${BANDS[i - 1]}–${BANDS[i]} km away`;

export default function NearbyFeed({ config }: { config: AppConfig }) {
  const { coords, status, request, setCoords } = useLocation();
  const [items, setItems] = useState<any[]>([]);
  const [loading, setLoading] = useState(false);
  const [q, setQ] = useState("");
  const [kind, setKind] = useState("All");
  const [sort, setSort] = useState("nearest");
  useEffect(() => {
    if (!coords) return;
    setLoading(true);
    // nearest first, with no distance limit: far listings still show if nothing is closer
    supabase
      .rpc("nearest_listings", {
        p_site: config.site,
        p_lat: coords.lat,
        p_lng: coords.lng,
      })
      .then(({ data }) => {
        setItems(data ?? []);
        setLoading(false);
      });
  }, [coords, config.site]);
  const groups = useMemo(() => {
    const list = items.filter(
      (i) =>
        (kind === "All" || i.details?.type === kind) &&
        i.title.toLowerCase().includes(q.toLowerCase()),
    );
    if (sort === "nearest") return [{ label: "", items: list }]; // database order = nearest first
    const out: { label: string; items: any[] }[] = [];
    BANDS.forEach((max, i) => {
      const min = i === 0 ? -1 : BANDS[i - 1];
      const part = list.filter(
        (it) => it.distance_km > min && it.distance_km <= max,
      );
      part.sort((a, b) =>
        sort === "low"
          ? Number(a.price) - Number(b.price)
          : Number(b.price) - Number(a.price),
      );
      if (part.length) out.push({ label: bandLabel(i), items: part });
    });
    return out;
  }, [items, q, kind, sort]);
  const total = groups.reduce((n, g) => n + g.items.length, 0);
  const kinds = config.site === "vehicles" ? ["All", "Bike", "Car"] : [];

  return (
    <div>
      <label htmlFor="q" className="sr">
        Search
      </label>
      <input
        id="q"
        className="search"
        placeholder={config.placeholder}
        value={q}
        onChange={(e) => setQ(e.target.value)}
      />
      {kinds.length > 0 && (
        <div className="chips">
          {kinds.map((k) => (
            <button
              key={k}
              className={"chip" + (kind === k ? " on" : "")}
              style={{ minHeight: 44 }}
              onClick={() => setKind(k)}
            >
              {k === "All" ? "All" : k + "s"}
            </button>
          ))}
        </div>
      )}
      {!coords ? (
        <div className="panel">
          <strong>Find listings near you</strong>
          <p className="muted">
            Allow location access to see the closest listings first. We never
            show your exact position.
          </p>
          <button onClick={request} disabled={status === "asking"}>
            {status === "asking"
              ? "Waiting for permission…"
              : "Turn on location"}
          </button>
          {(status === "denied" || status === "unsupported") && (
            <p role="alert">Location is off. Pick your city instead:</p>
          )}
          <p>
            <label>
              Or choose a city:{" "}
              <select
                defaultValue=""
                onChange={(e) =>
                  e.target.value && setCoords(CITIES[e.target.value])
                }
              >
                <option value="" disabled>
                  Select
                </option>
                {Object.keys(CITIES).map((c) => (
                  <option key={c}>{c}</option>
                ))}
              </select>
            </label>
          </p>
        </div>
      ) : (
        <div className="bar" style={{ gap: 8 }}>
          <label className="sr" htmlFor="loc">
            Location
          </label>
          <select
            id="loc"
            style={{ flex: 1, minWidth: 0, minHeight: 44, fontSize: 14 }}
            defaultValue=""
            onChange={(e) =>
              e.target.value === "me"
                ? request()
                : setCoords(CITIES[e.target.value])
            }
          >
            <option value="" disabled>
              Location
            </option>
            <option value="me">My location</option>
            {Object.keys(CITIES).map((c) => (
              <option key={c} value={c}>
                {c}
              </option>
            ))}
          </select>
          <label className="sr" htmlFor="sort">
            Sort by
          </label>
          <select
            id="sort"
            style={{ flex: 1, minWidth: 0, minHeight: 44, fontSize: 14 }}
            value={sort}
            onChange={(e) => setSort(e.target.value)}
          >
            <option value="nearest">Nearest first</option>
            <option value="low">Price: low to high</option>
            <option value="high">Price: high to low</option>
          </select>
        </div>
      )}
      {loading && <p className="muted">Searching…</p>}
      {coords && !loading && total === 0 && (
        <p className="muted">No listings match.</p>
      )}
      {groups.map((g) => (
        <section key={g.label || "all"}>
          {g.label && (
            <h3
              className="muted"
              style={{ margin: "18px 0 8px", fontSize: 14, fontWeight: 600 }}
            >
              {g.label}
            </h3>
          )}
          <div className="grid">
            {g.items.map((it) => (
              <Link key={it.id} href={`/listing/${it.id}`} className="card">
                <div
                  className="thumb"
                  style={{
                    aspectRatio: "4 / 3",
                    height: "auto",
                    position: "relative",
                  }}
                >
                  {it.images?.[0] && (
                    <img
                      src={it.images[0]}
                      alt=""
                      style={{ position: "absolute", inset: 0 }}
                    />
                  )}
                </div>
                <div className="body">
                  {it.details?.type && (
                    <span className="badge">{it.details.type}</span>
                  )}
                  <div className="title">{maskContacts(it.title)}</div>
                  <div className="price">
                    Rs. {Number(it.price).toLocaleString("en-IN")}
                  </div>
                  <div className="muted">
                    {Object.entries(it.details || {})
                      .filter(([k, v]) => v && k !== "type")
                      .map(([, v]) => maskContacts(v))
                      .slice(0, 3)
                      .join(" · ")}
                  </div>
                  <div className="muted">
                    {fmtKm(it.distance_km)}
                    {it.area ? ` · ${maskContacts(it.area)}` : ""}
                  </div>
                </div>
              </Link>
            ))}
          </div>
        </section>
      ))}
    </div>
  );
}

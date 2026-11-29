"use client";

import { createContext, ReactNode, useCallback, useContext, useEffect, useRef, useState } from "react";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { Bell, BellOff, Drumstick, ExternalLink, LayoutDashboard, LogOut, Receipt, Settings as Cog, Globe, UtensilsCrossed } from "lucide-react";
import { Wordmark } from "@/components/brand";
import type { Catalog, PublicOrder } from "@/lib/types";

/*
 * Admin shell: navigation, plus shared live data for every admin page —
 * orders (polled every 10 s, with a chime for new ones) and the catalog.
 */

type AdminCtx = {
  orders: PublicOrder[];
  catalog: Catalog | null;
  reloadOrders: () => Promise<void>;
  reloadCatalog: () => Promise<void>;
  setOrder: (o: PublicOrder) => void;
  newCount: number;
};
const Ctx = createContext<AdminCtx | null>(null);
export const useAdmin = () => {
  const c = useContext(Ctx);
  if (!c) throw new Error("useAdmin outside AdminShell");
  return c;
};

/** JSON request helper for admin pages. Sends you to login if the session ended. */
export async function api<T = Record<string, unknown>>(url: string, method = "GET", data?: unknown): Promise<T & { ok: boolean; error?: string }> {
  try {
    const r = await fetch(url, { method, headers: data ? { "Content-Type": "application/json" } : undefined, body: data ? JSON.stringify(data) : undefined, cache: "no-store" });
    if (r.status === 401) {
      window.location.href = "/admin/login";
      return { ok: false, error: "Signed out" } as T & { ok: boolean; error?: string };
    }
    return await r.json();
  } catch {
    return { ok: false, error: "No connection. Try again." } as T & { ok: boolean; error?: string };
  }
}

function chime() {
  try {
    const ctx = new (window.AudioContext || (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext)();
    [0, 0.18, 0.36].forEach((t, i) => {
      const o = ctx.createOscillator();
      const g = ctx.createGain();
      o.frequency.value = [880, 1175, 1568][i];
      g.gain.setValueAtTime(0.0001, ctx.currentTime + t);
      g.gain.exponentialRampToValueAtTime(0.3, ctx.currentTime + t + 0.02);
      g.gain.exponentialRampToValueAtTime(0.0001, ctx.currentTime + t + 0.25);
      o.connect(g).connect(ctx.destination);
      o.start(ctx.currentTime + t);
      o.stop(ctx.currentTime + t + 0.3);
    });
  } catch {}
}

const nav = [
  { href: "/admin", label: "Overview", icon: LayoutDashboard },
  { href: "/admin/orders", label: "Orders", icon: Receipt },
  { href: "/admin/meat", label: "Meat & rates", icon: Drumstick },
  { href: "/admin/menu", label: "Menu", icon: UtensilsCrossed },
  { href: "/admin/website", label: "Website", icon: Globe },
  { href: "/admin/settings", label: "Settings", icon: Cog },
];

export default function AdminShell({ children }: { children: ReactNode }) {
  const path = usePathname();
  const router = useRouter();
  const [orders, setOrders] = useState<PublicOrder[]>([]);
  const [catalog, setCatalog] = useState<Catalog | null>(null);
  const [sound, setSound] = useState(true);
  const seen = useRef<Set<string> | null>(null);

  useEffect(() => {
    try {
      setSound(localStorage.getItem("hut-admin-sound") !== "off");
    } catch {}
  }, []);

  const reloadOrders = useCallback(async () => {
    const j = await api<{ orders: PublicOrder[] }>("/api/admin/orders?days=30");
    if (!j.ok) return;
    const fresh = j.orders.filter((o) => o.status === "placed").map((o) => o.id);
    if (seen.current && fresh.some((id) => !seen.current!.has(id)) && sound) chime();
    seen.current = new Set([...(seen.current ?? []), ...fresh]);
    setOrders(j.orders);
  }, [sound]);
  const reloadCatalog = useCallback(async () => {
    const r = await fetch("/api/catalog", { cache: "no-store" });
    if (r.ok) setCatalog(await r.json());
  }, []);

  useEffect(() => {
    reloadOrders();
    reloadCatalog();
  }, [reloadOrders, reloadCatalog]);
  useEffect(() => {
    const t = setInterval(reloadOrders, 10_000);
    return () => clearInterval(t);
  }, [reloadOrders]);

  const newCount = orders.filter((o) => o.status === "placed").length;
  useEffect(() => {
    document.title = newCount ? `(${newCount}) New orders · Chicken Hut admin` : "Chicken Hut admin";
  }, [newCount]);

  const logout = async () => {
    await api("/api/admin/logout", "POST");
    router.replace("/admin/login");
  };
  const toggleSound = () => {
    setSound((v) => {
      try {
        localStorage.setItem("hut-admin-sound", v ? "off" : "on");
      } catch {}
      if (!v) chime();
      return !v;
    });
  };

  const on = (href: string) => (href === "/admin" ? path === "/admin" : path.startsWith(href));

  return (
    <Ctx.Provider value={{ orders, catalog, reloadOrders, reloadCatalog, setOrder: (o) => setOrders((l) => l.map((x) => (x.id === o.id ? o : x))), newCount }}>
      <div className="lg:flex">
        <aside className="no-print sticky top-0 z-30 bg-maroon text-cream lg:h-screen lg:w-60 lg:shrink-0">
          <div className="flex items-center justify-between px-4 py-3 lg:block lg:px-5 lg:py-6">
            <Link href="/admin" className="block">
              <Wordmark size="sm" />
              <span className="mt-1 block pl-1 text-[10px] font-bold uppercase tracking-[0.2em] text-haldi">Shop admin</span>
            </Link>
            <div className="flex items-center gap-1 lg:mt-5">
              <button onClick={toggleSound} title={sound ? "New-order sound on" : "New-order sound off"} className="rounded-lg p-2 hover:bg-white/10">
                {sound ? <Bell size={17} /> : <BellOff size={17} className="opacity-60" />}
              </button>
              <a href="/" target="_blank" rel="noopener noreferrer" title="Open the shop" className="rounded-lg p-2 hover:bg-white/10">
                <ExternalLink size={17} />
              </a>
              <button onClick={logout} title="Sign out" className="rounded-lg p-2 hover:bg-white/10">
                <LogOut size={17} />
              </button>
            </div>
          </div>
          <nav className="no-scrollbar flex gap-1 overflow-x-auto px-3 pb-3 lg:flex-col lg:px-3">
            {nav.map((n) => (
              <Link key={n.href} href={n.href} className={`flex shrink-0 items-center gap-2.5 rounded-xl px-3 py-2.5 text-sm font-semibold transition-colors ${on(n.href) ? "bg-cream text-maroon" : "text-cream/80 hover:bg-white/10"}`}>
                <n.icon size={17} />
                {n.label}
                {n.href === "/admin/orders" && newCount > 0 && <span className="ml-auto rounded-full bg-haldi px-2 py-0.5 text-[11px] font-extrabold text-maroon">{newCount}</span>}
              </Link>
            ))}
          </nav>
        </aside>
        <main className="min-w-0 flex-1 px-4 py-6 sm:px-6 lg:px-10 lg:py-8">{children}</main>
      </div>
    </Ctx.Provider>
  );
}

/* ───────── small shared admin UI ───────── */

export function PageTitle({ title, sub, action }: { title: string; sub?: string; action?: ReactNode }) {
  return (
    <div className="mb-6 flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between">
      <div>
        <h1 className="font-display text-4xl font-black uppercase leading-none">{title}</h1>
        {sub && <p className="mt-1.5 text-sm text-muted">{sub}</p>}
      </div>
      {action}
    </div>
  );
}

export function Toggle({ on, onChange, label }: { on: boolean; onChange: (v: boolean) => void; label?: string }) {
  return (
    <button type="button" role="switch" aria-checked={on} aria-label={label} onClick={() => onChange(!on)} className={`relative h-6 w-11 shrink-0 rounded-full transition-colors ${on ? "bg-fresh" : "bg-ink/20"}`}>
      <span className={`absolute top-0.5 h-5 w-5 rounded-full bg-white shadow transition-all ${on ? "left-[1.375rem]" : "left-0.5"}`} />
    </button>
  );
}

export const input = "w-full rounded-xl bg-white px-3 py-2.5 text-sm outline-none ring-1 ring-ink/15 focus:ring-2 focus:ring-maroon";
export const card = "rounded-2xl bg-white p-5 ring-1 ring-ink/5";

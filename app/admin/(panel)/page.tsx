"use client";

import { useState } from "react";
import Link from "next/link";
import { motion } from "framer-motion";
import { ArrowRight, Drumstick, IndianRupee, Loader2, Lock, Receipt, ShoppingBag, Store, Timer } from "lucide-react";
import { api, card, PageTitle, useAdmin } from "@/components/admin/AdminShell";
import { ago, PaymentBadge } from "@/components/admin/OrderCard";
import { inr, statusLabel } from "@/lib/pricing";

const counted = (s: string) => s !== "cancelled" && s !== "awaiting_payment";
const dayStart = (offset = 0) => {
  const d = new Date();
  d.setHours(0, 0, 0, 0);
  d.setDate(d.getDate() - offset);
  return d.getTime();
};

export default function Overview() {
  const { orders, catalog, reloadCatalog, newCount } = useAdmin();
  const [busy, setBusy] = useState(false);
  const today = orders.filter((o) => o.createdAt >= dayStart() && counted(o.status));
  const sales = today.reduce((a, o) => a + o.total, 0);
  const active = orders.filter((o) => ["accepted", "preparing", "ready", "out_for_delivery"].includes(o.status)).length;
  const meatKg = today.flatMap((o) => o.items).reduce((a, i) => a + (i.kind === "cut" ? i.weight * i.qty : 0), 0);

  const days = Array.from({ length: 7 }, (_, i) => {
    const from = dayStart(6 - i);
    const to = from + 86400000;
    const list = orders.filter((o) => o.createdAt >= from && o.createdAt < to && counted(o.status));
    return { label: new Date(from).toLocaleDateString("en-IN", { weekday: "short" }), total: list.reduce((a, o) => a + o.total, 0), n: list.length };
  });
  const max = Math.max(1, ...days.map((d) => d.total));

  const tally = new Map<string, { name: string; qty: number; total: number }>();
  orders
    .filter((o) => o.createdAt >= dayStart(6) && counted(o.status))
    .flatMap((o) => o.items)
    .forEach((i) => {
      const t = tally.get(i.id) ?? { name: i.name, qty: 0, total: 0 };
      tally.set(i.id, { ...t, qty: t.qty + i.qty, total: t.total + i.total });
    });
  const top = [...tally.values()].sort((a, b) => b.total - a.total).slice(0, 6);

  // The switch moves straight away; it settles once the server confirms.
  const [want, setWant] = useState<boolean | null>(null);
  const setOpen = async (v: boolean) => {
    if (!catalog) return;
    setWant(v);
    setBusy(true);
    await api("/api/admin/settings", "PUT", { settings: { open: v } });
    await reloadCatalog();
    setBusy(false);
    setWant(null);
  };

  const open = want ?? catalog?.settings.open ?? true;

  return (
    <div>
      <PageTitle title="Overview" sub={new Date().toLocaleDateString("en-IN", { weekday: "long", day: "numeric", month: "long" })} />

      {/* Open / closed: one big, clear switch */}
      <div className={`mb-5 flex flex-wrap items-center gap-4 rounded-2xl p-4 transition-colors duration-300 sm:p-5 ${open ? "bg-fresh text-white" : "bg-ink text-cream"}`}>
        <span className="relative flex h-12 w-12 shrink-0 items-center justify-center rounded-2xl bg-white/15">
          {open ? <Store size={22} /> : <Lock size={22} />}
          {open && (
            <span className="absolute -right-0.5 -top-0.5 flex h-3.5 w-3.5">
              <span className="absolute inset-0 animate-ping rounded-full bg-[#7CF0A8] opacity-75" />
              <span className="relative h-3.5 w-3.5 rounded-full bg-[#7CF0A8] ring-2 ring-fresh" />
            </span>
          )}
        </span>
        <div className="min-w-0 flex-1">
          <p className="font-display text-2xl font-black uppercase leading-tight">{open ? "Shop is open" : "Shop is closed"}</p>
          <p className="text-sm opacity-85">{open ? "Customers can order right now." : "Customers can browse but not order."}</p>
        </div>
        <div role="radiogroup" aria-label="Shop status" className="relative grid w-full grid-cols-2 rounded-full bg-black/25 p-1 sm:w-auto">
          {[
            { v: true, l: "Open", icon: Store },
            { v: false, l: "Closed", icon: Lock },
          ].map((o) => {
            const on = open === o.v;
            return (
              <button
                key={o.l}
                role="radio"
                aria-checked={on}
                disabled={busy}
                onClick={() => !on && setOpen(o.v)}
                className={`relative flex items-center justify-center gap-2 rounded-full px-6 py-2.5 text-sm font-extrabold uppercase tracking-[0.06em] transition-colors ${on ? (o.v ? "text-fresh" : "text-ink") : "text-white/75 hover:text-white"}`}
              >
                {on && <motion.span layoutId="shop-status" className="absolute inset-0 rounded-full bg-white shadow-md" transition={{ type: "spring", stiffness: 420, damping: 34 }} />}
                <span className="relative flex items-center gap-2">
                  {busy && on ? <Loader2 size={15} className="animate-spin" /> : <o.icon size={15} />} {o.l}
                </span>
              </button>
            );
          })}
        </div>
      </div>

      <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
        {[
          { l: "Orders today", v: String(today.length), icon: Receipt },
          { l: "Sales today", v: inr(sales), icon: IndianRupee },
          { l: "New / in progress", v: `${newCount} / ${active}`, icon: Timer, href: "/admin/orders" },
          { l: "Meat sold today", v: `${Math.round(meatKg * 10) / 10} kg`, icon: Drumstick },
        ].map((k) => {
          const body = (
            <>
              <k.icon size={18} className="text-maroon" />
              <p className="mt-2 text-xs font-semibold text-muted">{k.l}</p>
              <p className="font-display text-3xl font-black">{k.v}</p>
            </>
          );
          return k.href ? (
            <Link key={k.l} href={k.href} className={`${card} transition-shadow hover:shadow-md ${newCount ? "ring-2 ring-haldi" : ""}`}>
              {body}
            </Link>
          ) : (
            <div key={k.l} className={card}>
              {body}
            </div>
          );
        })}
      </div>

      <div className="mt-5 grid gap-5 lg:grid-cols-[1.4fr_1fr]">
        <section className={card}>
          <p className="text-xs font-bold uppercase tracking-[0.14em] text-muted">Last 7 days</p>
          <div className="mt-4 flex h-44 items-end gap-2">
            {days.map((d, i) => (
              <div key={i} className="flex flex-1 flex-col items-center gap-1.5">
                <span className="text-[10px] font-semibold text-muted">{d.total ? inr(d.total) : ""}</span>
                <div className={`w-full rounded-t-lg ${i === 6 ? "bg-maroon" : "bg-maroon/25"}`} style={{ height: `${Math.max(3, (d.total / max) * 120)}px` }} title={`${d.n} orders`} />
                <span className="text-[11px] font-semibold">{d.label}</span>
              </div>
            ))}
          </div>
        </section>
        <section className={card}>
          <p className="text-xs font-bold uppercase tracking-[0.14em] text-muted">Top sellers this week</p>
          <ul className="mt-3 space-y-2 text-sm">
            {top.map((t) => (
              <li key={t.name} className="flex justify-between gap-2">
                <span className="truncate">{t.name}</span>
                <span className="shrink-0 font-semibold">
                  {t.qty}× · {inr(t.total)}
                </span>
              </li>
            ))}
            {!top.length && <li className="text-muted">No sales yet this week.</li>}
          </ul>
        </section>
      </div>

      <section className={`${card} mt-5`}>
        <div className="flex items-center justify-between">
          <p className="text-xs font-bold uppercase tracking-[0.14em] text-muted">Latest orders</p>
          <Link href="/admin/orders" className="flex items-center gap-1 text-sm font-bold text-maroon">
            All orders <ArrowRight size={14} />
          </Link>
        </div>
        <ul className="mt-3 divide-y divide-ink/5">
          {orders.slice(0, 8).map((o) => (
            <li key={o.id} className="flex flex-wrap items-center gap-x-3 gap-y-1 py-2.5 text-sm">
              <span className="w-14 font-display text-lg font-black">#{o.number}</span>
              <span className="min-w-0 flex-1 truncate">{o.customer.name}</span>
              <span className="text-xs text-muted">{ago(o.createdAt)}</span>
              <span className="rounded-full bg-maroon/10 px-2 py-0.5 text-[11px] font-bold text-maroon">{statusLabel[o.status]}</span>
              <PaymentBadge o={o} />
              <span className="w-20 text-right font-semibold">{inr(o.total)}</span>
            </li>
          ))}
          {!orders.length && (
            <li className="flex items-center gap-2 py-6 text-sm text-muted">
              <ShoppingBag size={16} /> No orders yet. Share the website and they&apos;ll show up here.
            </li>
          )}
        </ul>
      </section>
    </div>
  );
}

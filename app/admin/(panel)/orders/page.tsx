"use client";

import { useMemo, useState } from "react";
import { Search } from "lucide-react";
import { PageTitle, useAdmin } from "@/components/admin/AdminShell";
import { OrderCard } from "@/components/admin/OrderCard";
import type { PublicOrder } from "@/lib/types";

const TABS = [
  { v: "new", l: "New", match: (o: PublicOrder) => o.status === "placed" },
  { v: "active", l: "In progress", match: (o: PublicOrder) => ["accepted", "preparing", "ready", "out_for_delivery"].includes(o.status) },
  { v: "unpaid", l: "Unpaid", match: (o: PublicOrder) => o.status === "awaiting_payment" },
  { v: "done", l: "Done", match: (o: PublicOrder) => o.status === "delivered" },
  { v: "cancelled", l: "Cancelled", match: (o: PublicOrder) => o.status === "cancelled" },
] as const;

export default function OrdersPage() {
  const { orders } = useAdmin();
  const [tab, setTab] = useState<(typeof TABS)[number]["v"]>("new");
  const [q, setQ] = useState("");
  const counts = useMemo(() => Object.fromEntries(TABS.map((t) => [t.v, orders.filter(t.match).length])), [orders]);
  const query = q.trim().toLowerCase().replace(/^#/, "");
  const list = orders.filter((o) =>
    query ? `${o.number} ${o.customer.name} ${o.customer.phone}`.toLowerCase().includes(query) : TABS.find((t) => t.v === tab)!.match(o),
  );
  // Oldest first for work queues, newest first for history.
  const sorted = tab === "new" || tab === "active" ? [...list].sort((a, b) => a.createdAt - b.createdAt) : list;

  return (
    <div>
      <PageTitle title="Orders" sub="Updates every 10 seconds. New orders ring a bell (toggle it in the sidebar)." />
      <div className="mb-4 flex flex-col gap-3 sm:flex-row sm:items-center">
        <div className="no-scrollbar flex gap-1.5 overflow-x-auto">
          {TABS.map((t) => (
            <button key={t.v} onClick={() => (setTab(t.v), setQ(""))} className={`flex shrink-0 items-center gap-1.5 rounded-xl px-3.5 py-2 text-sm font-semibold ${tab === t.v && !query ? "bg-maroon text-cream" : "bg-white ring-1 ring-ink/10"}`}>
              {t.l}
              {counts[t.v] > 0 && <span className={`rounded-full px-1.5 text-[11px] font-extrabold ${tab === t.v && !query ? "bg-haldi text-maroon" : "bg-page"}`}>{counts[t.v]}</span>}
            </button>
          ))}
        </div>
        <label className="flex flex-1 items-center gap-2 rounded-xl bg-white px-3 py-2 ring-1 ring-ink/10 sm:max-w-xs">
          <Search size={16} className="text-muted" />
          <input value={q} onChange={(e) => setQ(e.target.value)} placeholder="Order #, name or phone" className="w-full bg-transparent text-sm outline-none" />
        </label>
      </div>
      <div className="space-y-4">
        {sorted.map((o) => (
          <OrderCard key={o.id} o={o} />
        ))}
        {!sorted.length && <p className="rounded-2xl bg-white py-16 text-center text-sm text-muted ring-1 ring-ink/5">{query ? "No orders match." : tab === "new" ? "No new orders right now. They'll appear here (with a chime)." : "Nothing here."}</p>}
      </div>
    </div>
  );
}

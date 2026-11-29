"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { ChevronRight, Receipt } from "lucide-react";
import { SavedOrder, useShop } from "@/components/shop/ShopProvider";
import { inr, statusLabel } from "@/lib/pricing";

/** Orders placed from this phone/browser (no account needed). */
export default function MyOrders() {
  const shop = useShop();
  const [list, setList] = useState<SavedOrder[] | null>(null);
  const [status, setStatus] = useState<Record<string, string>>({});

  useEffect(() => {
    const l = shop.savedOrders();
    setList(l);
    l.slice(0, 10).forEach(async (o) => {
      try {
        const r = await fetch(`/api/orders/${o.id}?t=${encodeURIComponent(o.token)}`, { cache: "no-store" });
        const j = await r.json();
        if (j.ok) setStatus((s) => ({ ...s, [o.id]: j.order.status }));
      } catch {}
    });
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  return (
    <div className="mx-auto max-w-2xl px-4 pb-10 pt-8 sm:px-6">
      <h1 className="font-display text-5xl font-black uppercase leading-none">My orders</h1>
      <p className="mt-2 text-sm text-muted">Orders placed from this phone. Tap one to track it.</p>
      {list && list.length === 0 && (
        <div className="mt-10 flex flex-col items-center text-center">
          <span className="flex h-20 w-20 items-center justify-center rounded-full bg-blush">
            <Receipt size={32} className="text-maroon" />
          </span>
          <p className="mt-4 font-semibold">No orders yet</p>
          <Link href="/menu" className="mt-4 rounded-xl bg-maroon px-5 py-3 text-sm font-bold text-cream">
            Order something
          </Link>
        </div>
      )}
      <ul className="mt-6 space-y-3">
        {list?.map((o) => {
          const st = status[o.id];
          return (
            <li key={o.id}>
              <Link href={`/order/${o.id}?t=${encodeURIComponent(o.token)}`} className="flex items-center gap-4 rounded-2xl bg-white p-4 ring-1 ring-ink/5 transition-shadow hover:shadow-md">
                <span className="flex h-12 w-12 shrink-0 items-center justify-center rounded-xl bg-maroon font-display text-sm font-black text-cream">#{o.number}</span>
                <span className="min-w-0 flex-1">
                  <span className="block font-semibold">{inr(o.total)}</span>
                  <span className="text-xs text-muted">{new Date(o.at).toLocaleString("en-IN", { day: "numeric", month: "short", hour: "numeric", minute: "2-digit" })}</span>
                </span>
                {st && (
                  <span className={`rounded-full px-2.5 py-1 text-[0.6875rem] font-bold ${st === "delivered" ? "bg-fresh/10 text-fresh" : st === "cancelled" ? "bg-ink/5 text-muted" : st === "awaiting_payment" ? "bg-haldi/30 text-[#6b4f10]" : "bg-maroon/10 text-maroon"}`}>
                    {statusLabel[st]}
                  </span>
                )}
                <ChevronRight size={18} className="text-muted" />
              </Link>
            </li>
          );
        })}
      </ul>
    </div>
  );
}

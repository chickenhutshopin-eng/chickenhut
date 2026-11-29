"use client";

import Link from "next/link";
import { motion } from "framer-motion";
import { ArrowDown, ArrowUp, ChevronRight, Minus, Plus } from "lucide-react";
import { Chillies, FoodMark, NonVeg } from "@/components/brand";
import { Photo } from "@/components/shop/Photo";
import { useShop } from "@/components/shop/ShopProvider";
import { fromPrice, inr, kgLabel } from "@/lib/pricing";
import { needsPicker } from "@/lib/options";
import type { Cut, Dish } from "@/lib/types";

/** ADD → − n + (delivery-app style). */
export function AddButton({ item, small = false }: { item: Dish | Cut; small?: boolean }) {
  const shop = useShop();
  const n = shop.ready ? shop.qtyOf(item.id) : 0;
  const size = small ? "h-8 w-[4.75rem] text-xs" : "h-9 w-[6.25rem] text-sm";
  if (!item.available) return <span className={`flex items-center justify-center rounded-lg bg-white/90 font-bold text-muted shadow ${size}`}>Sold out</span>;
  if (!shop.catalog.settings.open) return <span className={`flex items-center justify-center rounded-lg bg-white/90 font-bold text-muted shadow ${size}`}>Closed</span>;
  return n === 0 ? (
    <motion.button
      whileTap={{ scale: 0.92 }}
      onClick={() => shop.quickAdd(item)}
      aria-label={`Add ${item.name}`}
      className={`relative flex items-center justify-center rounded-lg bg-white font-extrabold text-maroon shadow-[0_6px_14px_-8px_rgba(0,0,0,0.5)] ring-1 ring-maroon/25 transition-colors hover:bg-blush ${size}`}
    >
      ADD
      <Plus size={10} strokeWidth={3.5} className="absolute right-1.5 top-1" />
    </motion.button>
  ) : (
    <span className={`flex items-center justify-between overflow-hidden rounded-lg bg-maroon font-extrabold text-white shadow-[0_6px_14px_-8px_rgba(0,0,0,0.5)] ${size}`}>
      <button onClick={() => shop.removeOne(item.id)} aria-label={`Remove one ${item.name}`} className="flex h-full w-8 items-center justify-center">
        <Minus size={13} strokeWidth={3} />
      </button>
      <motion.span key={n} initial={{ y: -8, opacity: 0 }} animate={{ y: 0, opacity: 1 }}>
        {n}
      </motion.span>
      <button onClick={() => shop.quickAdd(item)} aria-label={`Add another ${item.name}`} className="flex h-full w-8 items-center justify-center">
        <Plus size={13} strokeWidth={3} />
      </button>
    </span>
  );
}

function Thumb({ item, label }: { item: Dish | Cut; label?: string }) {
  return (
    <div className="relative w-[7.5rem] shrink-0 pb-4 sm:w-36">
      <div className={`relative h-28 overflow-hidden rounded-2xl sm:h-32 ${item.available ? "" : "grayscale"}`}>
        <Photo src={item.image} alt={item.name} sizes="150px" />
      </div>
      <div className="absolute bottom-0 left-1/2 -translate-x-1/2">
        <AddButton item={item} />
      </div>
      {label && <p className="absolute -bottom-4 w-full text-center text-[0.625rem] text-muted">{label}</p>}
    </div>
  );
}

export function DishRow({ d }: { d: Dish }) {
  return (
    <li className={`flex gap-3 border-b border-dashed border-ink/10 py-5 last:border-0 sm:gap-5 ${d.available ? "" : "opacity-60"}`}>
      <div className="min-w-0 flex-1">
        <div className="flex items-center gap-1.5">
          <FoodMark veg={d.meat === "veg"} />
          {d.bestseller && <span className="rounded bg-haldi/40 px-1.5 py-[1px] text-[0.625rem] font-bold text-[#6b4f10]">★ Bestseller</span>}
        </div>
        <p className="mt-1.5 text-[0.9375rem] font-bold leading-tight sm:text-base">{d.name}</p>
        <p className="mt-1 text-[0.9375rem] font-semibold">
          {d.priceQtr || d.priceHalf ? (
            <>
              {inr(fromPrice(d))}{" "}
              <span className="text-xs font-medium text-muted">
                {[d.priceQtr && "qtr", d.priceHalf && `half ${d.priceQtr ? inr(d.priceHalf) : ""}`.trim(), `full ${inr(d.price)}`].filter(Boolean).join(" · ")}
              </span>
            </>
          ) : (
            inr(d.price)
          )}
        </p>
        <div className="mt-1">
          <Chillies n={d.spice} />
        </div>
        <p className="mt-1.5 line-clamp-2 text-xs leading-snug text-muted sm:text-sm">{d.description}</p>
      </div>
      <Thumb item={d} label={needsPicker(d) && d.available ? "customisable" : undefined} />
    </li>
  );
}

export function CutRow({ c }: { c: Cut }) {
  const down = c.rate < c.prevRate;
  const up = c.rate > c.prevRate;
  const smallest = c.weights[0];
  return (
    <li className={`flex gap-3 border-b border-dashed border-ink/10 py-5 last:border-0 sm:gap-5 ${c.available ? "" : "opacity-60"}`}>
      <div className="min-w-0 flex-1">
        <div className="flex items-center gap-1.5">
          <NonVeg />
          {down && (
            <span className="flex items-center gap-0.5 rounded bg-fresh/10 px-1.5 py-[1px] text-[0.625rem] font-bold text-fresh">
              <ArrowDown size={9} /> {inr(c.prevRate - c.rate)} cheaper today
            </span>
          )}
          {up && (
            <span className="flex items-center gap-0.5 rounded bg-mirch/10 px-1.5 py-[1px] text-[0.625rem] font-bold text-mirch">
              <ArrowUp size={9} /> {inr(c.rate - c.prevRate)} up today
            </span>
          )}
        </div>
        <p className="mt-1.5 text-[0.9375rem] font-bold leading-tight sm:text-base">{c.name}</p>
        <p className="mt-1 text-[0.9375rem] font-semibold">
          {inr(c.rate)}
          <span className="text-xs font-medium text-muted">
            /kg · {kgLabel(smallest)} {inr(Math.round(c.rate * smallest))}
          </span>
        </p>
        <p className="mt-1.5 line-clamp-2 text-xs leading-snug text-muted sm:text-sm">{c.description}</p>
        {c.bestFor && <p className="mt-1 text-[0.6875rem] font-semibold text-maroon">Best for {c.bestFor.toLowerCase()}</p>}
      </div>
      <Thumb item={c} />
    </li>
  );
}

/** Compact card for horizontal rows (bestsellers). */
export function DishCard({ d }: { d: Dish }) {
  return (
    <div className="w-44 shrink-0 rounded-2xl bg-white pb-5 shadow-sm ring-1 ring-ink/5 sm:w-56">
      <div className="relative h-32 overflow-hidden rounded-t-2xl sm:h-40">
        <Photo src={d.image} alt={d.name} sizes="230px" />
      </div>
      <div className="px-3 pt-2.5">
        <div className="flex items-center gap-1.5">
          <FoodMark veg={d.meat === "veg"} />
          <p className="line-clamp-1 text-sm font-bold">{d.name}</p>
        </div>
        <p className="mt-0.5 text-xs text-muted">{d.priceQtr || d.priceHalf ? `from ${inr(fromPrice(d))}` : inr(d.price)}</p>
      </div>
      <div className="-mb-9 mt-3 flex justify-center">
        <AddButton item={d} small />
      </div>
    </div>
  );
}

/** "Aaj ka rate" — today's per-kg prices. */
export function RateBoard({ compact = false }: { compact?: boolean }) {
  const { catalog } = useShop();
  const cuts = catalog.cuts.filter((c) => c.available && c.section !== "marinated").slice(0, compact ? 4 : 8);
  const updated = catalog.settings.ratesUpdatedAt;
  return (
    <Link href="/fresh-meat" className="group block overflow-hidden rounded-3xl bg-maroon text-cream shadow-[0_24px_50px_-32px_rgba(90,16,28,0.9)]">
      <div className="flex items-end justify-between px-5 pt-4">
        <p className="font-display text-2xl font-black leading-none">AAJ KA RATE</p>
        <span className="flex items-center gap-1.5 text-[0.6875rem] font-semibold opacity-75">
          <span className="h-1.5 w-1.5 animate-pulse rounded-full bg-haldi" />
          {updated ? `updated ${new Date(updated).toLocaleString("en-IN", { day: "numeric", month: "short", hour: "numeric", minute: "2-digit" })}` : "per kg"}
        </span>
      </div>
      <div className={`grid gap-2 p-4 ${compact ? "grid-cols-2" : "grid-cols-2 sm:grid-cols-4"}`}>
        {cuts.map((c) => (
          <div key={c.id} className="rounded-2xl bg-cream/[0.07] px-3 py-2.5">
            <p className="line-clamp-1 text-[0.6875rem] opacity-75">{c.name}</p>
            <p className="font-display text-2xl font-black leading-tight text-haldi">
              {inr(c.rate)}
              <span className="font-sans text-[0.6875rem] font-medium text-cream/70">/kg</span>
              {c.rate < c.prevRate && <ArrowDown size={13} className="ml-1 inline text-[#7BE0A0]" />}
              {c.rate > c.prevRate && <ArrowUp size={13} className="ml-1 inline text-[#FF9C8F]" />}
            </p>
          </div>
        ))}
      </div>
      <p className="flex items-center justify-between px-5 pb-4 text-xs font-semibold">
        Cut fresh when you order, delivered chilled
        <ChevronRight size={16} className="transition-transform group-hover:translate-x-1" />
      </p>
    </Link>
  );
}

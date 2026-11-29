"use client";

import { useEffect, useMemo, useState } from "react";
import { BadgePercent, Bike, Flame, Search, X } from "lucide-react";
import { Brush } from "@/components/brand";
import { DishRow } from "@/components/shop/Items";
import { useShop } from "@/components/shop/ShopProvider";
import { inr } from "@/lib/pricing";

const FILTERS = ["Veg", "Bestseller", "Spicy", "Chicken", "Mutton"] as const;
const KINDS = ["Veg", "Chicken", "Mutton"];

export default function MenuPage() {
  const { catalog } = useShop();
  const s = catalog.settings;
  const [q, setQ] = useState("");
  const [filters, setFilters] = useState<string[]>([]);
  const [active, setActive] = useState(s.categories[0]);

  const list = useMemo(() => {
    const query = q.trim().toLowerCase();
    return catalog.dishes.filter(
      (d) =>
        (!query || `${d.name} ${d.description} ${d.category}`.toLowerCase().includes(query)) &&
        (!filters.includes("Bestseller") || d.bestseller) &&
        (!filters.includes("Spicy") || d.spice >= 2) &&
        (!filters.includes("Chicken") || d.meat === "chicken") &&
        (!filters.includes("Mutton") || d.meat === "mutton") &&
        (!filters.includes("Veg") || d.meat === "veg"),
    );
  }, [catalog.dishes, q, filters]);

  // Categories in the admin's order, plus any a dish uses that isn't listed.
  const cats = [...s.categories, ...[...new Set(catalog.dishes.map((d) => d.category))].filter((c) => !s.categories.includes(c))];
  const groups = cats.map((c) => ({ c, items: list.filter((d) => d.category === c) })).filter((g) => g.items.length);

  // Highlight the category in view; open at #Category when linked from Home.
  useEffect(() => {
    const els = groups.map((g) => document.getElementById(g.c)).filter(Boolean) as HTMLElement[];
    const io = new IntersectionObserver((es) => es.forEach((e) => e.isIntersecting && setActive(e.target.id)), { rootMargin: "-30% 0px -60% 0px" });
    els.forEach((el) => io.observe(el));
    return () => io.disconnect();
  }, [groups.map((g) => g.c).join("|")]); // eslint-disable-line react-hooks/exhaustive-deps
  useEffect(() => {
    const h = decodeURIComponent(location.hash.slice(1));
    if (h) setTimeout(() => jump(h), 150);
  }, []);

  function jump(c: string) {
    const el = document.getElementById(c);
    if (el) window.scrollTo({ top: el.getBoundingClientRect().top + window.scrollY - 130, behavior: "smooth" });
  }

  const coupon = s.coupons.find((c) => c.active);

  return (
    <div className="mx-auto max-w-4xl px-4 pb-10 sm:px-6">
      <div className="pt-8">
        <Brush className="font-serif text-sm font-bold text-mirch">DINE IN · TAKE AWAY · DELIVERY</Brush>
        <h1 className="mt-3 font-display text-5xl font-black uppercase leading-none">The Menu</h1>
        <div className="no-scrollbar mt-4 flex gap-2 overflow-x-auto">
          {coupon && (
            <span className="flex shrink-0 items-center gap-1.5 rounded-xl border border-dashed border-mirch/50 px-3 py-2 text-xs font-bold text-mirch">
              <BadgePercent size={14} /> {coupon.type === "flat" ? inr(coupon.value) : `${coupon.value}%`} off above {inr(coupon.minOrder)} · {coupon.code}
            </span>
          )}
          {s.deliveryEnabled && (
            <span className="flex shrink-0 items-center gap-1.5 rounded-xl border border-dashed border-maroon/40 px-3 py-2 text-xs font-bold text-maroon">
              <Bike size={14} /> Free delivery above {inr(s.freeDeliveryAbove)}
            </span>
          )}
        </div>
        <label className="mt-4 flex items-center gap-2 rounded-xl bg-white px-3 py-2.5 shadow-sm ring-1 ring-ink/10 focus-within:ring-maroon">
          <Search size={18} className="text-mirch" />
          <input value={q} onChange={(e) => setQ(e.target.value)} placeholder='Search "butter chicken", "biryani"…' className="min-w-0 flex-1 bg-transparent outline-none" />
          {q && (
            <button onClick={() => setQ("")} aria-label="Clear search">
              <X size={17} />
            </button>
          )}
        </label>
      </div>

      <div className="sticky top-[var(--hdr,3.9rem)] z-20 transition-[top] duration-300 ease-out -mx-4 mt-3 bg-page/95 px-4 py-2 backdrop-blur sm:-mx-6 sm:px-6">
        <div className="no-scrollbar flex gap-2 overflow-x-auto">
          {groups.map((g) => (
            <button
              key={g.c}
              onClick={() => jump(g.c)}
              className={`shrink-0 rounded-full px-4 py-2 font-display text-sm font-bold uppercase tracking-[0.03em] transition-colors ${active === g.c ? "bg-maroon text-cream" : "bg-white text-ink ring-1 ring-ink/10"}`}
            >
              {g.c}
            </button>
          ))}
        </div>
        <div className="no-scrollbar mt-2 flex gap-2 overflow-x-auto">
          {FILTERS.map((f) => {
            const on = filters.includes(f);
            return (
              <button
                key={f}
                onClick={() => setFilters((v) => (on ? v.filter((x) => x !== f) : [...v.filter((x) => !(KINDS.includes(f) && KINDS.includes(x))), f]))}
                className={`flex shrink-0 items-center gap-1 rounded-lg border px-3 py-1.5 text-xs font-semibold ${on ? "border-maroon bg-maroon/[0.06] text-maroon" : "border-ink/15 bg-white"}`}
              >
                {f === "Spicy" && <Flame size={12} className="text-mirch" />}
                {f}
                {on && <X size={11} />}
              </button>
            );
          })}
        </div>
      </div>

      {groups.map((g) => (
        <section key={g.c} id={g.c} className="mt-4 scroll-mt-36 rounded-3xl bg-white px-4 ring-1 ring-ink/5 sm:px-6">
          <h2 className="flex items-center justify-between pt-5 font-display text-2xl font-black uppercase">
            {g.c} <span className="font-sans text-xs font-semibold text-muted">{g.items.length}</span>
          </h2>
          <ul className="pb-2">
            {g.items.map((d) => (
              <DishRow key={d.id} d={d} />
            ))}
          </ul>
        </section>
      ))}
      {!groups.length && <p className="py-16 text-center text-sm text-muted">Nothing matches. Try another search or remove a filter.</p>}
    </div>
  );
}

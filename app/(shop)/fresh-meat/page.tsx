"use client";

import { useEffect, useState } from "react";
import { motion } from "framer-motion";
import { Clock, Phone, ShieldCheck, Snowflake } from "lucide-react";
import { Brush } from "@/components/brand";
import { CutRow } from "@/components/shop/Items";
import { useShop } from "@/components/shop/ShopProvider";
import type { CutSection } from "@/lib/types";

const TABS: { v: CutSection; l: string }[] = [
  { v: "chicken", l: "Chicken" },
  { v: "mutton", l: "Mutton" },
  { v: "fish", l: "Fish" },
  { v: "marinated", l: "Heat & eat" },
];

export default function FreshMeatPage() {
  const { catalog } = useShop();
  const s = catalog.settings;
  const [tab, setTab] = useState<CutSection>("chicken");

  // ?s=mutton / ?s=marinated from links on Home.
  useEffect(() => {
    const v = new URLSearchParams(location.search).get("s");
    if (v === "chicken" || v === "mutton" || v === "fish" || v === "marinated") setTab(v);
  }, []);
  const choose = (v: CutSection) => {
    setTab(v);
    history.replaceState(null, "", v === "chicken" ? "/fresh-meat" : `/fresh-meat?s=${v}`);
  };

  const cuts = catalog.cuts.filter((c) => c.section === tab);

  return (
    <div className="mx-auto max-w-4xl px-4 pb-10 sm:px-6">
      <div className="pt-8">
        <Brush className="font-serif text-sm font-bold text-mirch">RAW / MARINATION</Brush>
        <h1 className="mt-3 font-display text-4xl font-black uppercase leading-none sm:text-5xl">Fresh Meat</h1>
        <p className="mt-2 text-sm text-muted">Cut the way you like it, when you order. Packed chilled.</p>
        <div className="mt-4 flex flex-wrap gap-x-5 gap-y-2 rounded-2xl bg-blush px-4 py-3 text-xs font-semibold text-maroon">
          <span className="flex items-center gap-1.5">
            <ShieldCheck size={14} /> 100% halal
          </span>
          <span className="flex items-center gap-1.5">
            <Snowflake size={14} /> Delivered chilled
          </span>
          <span className="flex items-center gap-1.5">
            <Clock size={14} />
            {s.ratesUpdatedAt ? `Rates updated ${new Date(s.ratesUpdatedAt).toLocaleString("en-IN", { day: "numeric", month: "short", hour: "numeric", minute: "2-digit" })}` : "Today's rates"}
          </span>
        </div>
      </div>

      <div className="sticky top-[var(--hdr,3.9rem)] z-20 transition-[top] duration-300 ease-out -mx-4 mt-4 bg-page/95 px-4 py-2 backdrop-blur sm:-mx-6 sm:px-6">
        <div className="grid grid-cols-4 rounded-2xl bg-white p-1 shadow-sm ring-1 ring-ink/5">
          {TABS.map((t) => (
            <button key={t.v} onClick={() => choose(t.v)} className="relative rounded-xl px-1 py-2.5 font-display text-[0.8125rem] font-extrabold uppercase leading-tight tracking-[0.02em] sm:text-sm">
              {tab === t.v && <motion.span layoutId="meat-tab" className="absolute inset-0 rounded-xl bg-maroon" transition={{ type: "spring", stiffness: 400, damping: 32 }} />}
              <span className={`relative ${tab === t.v ? "text-cream" : "text-ink/70"}`}>{t.l}</span>
            </button>
          ))}
        </div>
      </div>

      {tab === "marinated" && <p className="mt-4 rounded-2xl bg-haldi/25 px-4 py-3 text-sm font-medium text-[#6b4f10]">Marinated in-house every morning. Grill, air-fry or pan-fry at home in about 12 minutes.</p>}

      <section className="mt-4 rounded-3xl bg-white px-4 ring-1 ring-ink/5 sm:px-6">
        <ul className="pb-2">
          {cuts.map((c) => (
            <CutRow key={c.id} c={c} />
          ))}
        </ul>
        {!cuts.length && <p className="py-12 text-center text-sm text-muted">Nothing here today. Check back tomorrow.</p>}
      </section>

      <a href={`tel:${s.phone.replace(/\s/g, "")}`} className="mt-4 flex items-center gap-3 rounded-3xl bg-maroon p-5 text-cream">
        <Phone size={22} className="shrink-0 text-haldi" />
        <span className="text-sm">
          <b className="block font-display text-lg uppercase">Bulk or party order?</b>5 kg and up for weddings, Eid or Sunday lunch: call us and we&apos;ll plan the cuts.
        </span>
      </a>
    </div>
  );
}

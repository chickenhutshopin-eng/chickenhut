"use client";

import { useState } from "react";
import Image from "next/image";
import { Pencil, Star } from "lucide-react";
import { api, card, PageTitle, Toggle, useAdmin } from "@/components/admin/AdminShell";
import { AddButton, DishEditor } from "@/components/admin/Editors";
import { inr } from "@/lib/pricing";
import type { Dish } from "@/lib/types";

/** Restaurant menu: dishes by category, quick in-stock switch, edit / add. */
export default function MenuAdmin() {
  const { catalog, reloadCatalog } = useAdmin();
  const [editing, setEditing] = useState<Dish | "new" | null>(null);
  const [saving, setSaving] = useState<string | null>(null);
  if (!catalog) return null;
  const cats = [...catalog.settings.categories, ...[...new Set(catalog.dishes.map((d) => d.category))].filter((c) => !catalog.settings.categories.includes(c))];

  const setStock = async (d: Dish, available: boolean) => {
    setSaving(d.id);
    await api("/api/admin/dishes", "POST", { dish: { ...d, available } });
    await reloadCatalog();
    setSaving(null);
  };

  return (
    <div>
      <PageTitle title="Menu" sub="Restaurant dishes. Categories and their order are in Settings." action={<AddButton onClick={() => setEditing("new")}>New dish</AddButton>} />
      <div className="space-y-5">
        {cats.map((c) => {
          const list = catalog.dishes.filter((d) => d.category === c);
          if (!list.length) return null;
          return (
            <section key={c} className={card}>
              <p className="font-display text-xl font-black uppercase">{c}</p>
              <ul className="mt-2 divide-y divide-ink/5">
                {list.map((d) => (
                  <li key={d.id} className={`flex items-center gap-3 py-3 ${d.available ? "" : "opacity-60"}`}>
                    <span className="relative h-12 w-12 shrink-0 overflow-hidden rounded-xl bg-blush">{d.image && <Image src={d.image} alt="" fill sizes="48px" className="object-cover" />}</span>
                    <span className="min-w-0 flex-1">
                      <span className="flex items-center gap-1.5 text-sm font-semibold">
                        <span className="truncate">{d.name}</span>
                        {d.bestseller && <Star size={12} className="shrink-0 fill-haldi text-haldi" aria-label="Bestseller" />}
                      </span>
                      <span className="block text-xs text-muted">
                        {[d.priceQtr && `${inr(d.priceQtr)} qtr`, d.priceHalf && `${inr(d.priceHalf)} half`, `${inr(d.price)}${d.priceQtr || d.priceHalf ? " full" : ""}`].filter(Boolean).join(" · ")}
                        {d.meat === "veg" && " · veg"}
                        {d.options.length > 0 && ` · ${d.options.map((g) => (g.enabled ? g.name : `${g.name} (hidden)`)).join(", ")}`}
                      </span>
                    </span>
                    <span className="flex items-center gap-2 text-xs font-semibold text-muted">
                      <Toggle on={d.available} onChange={(v) => setStock(d, v)} label={`${d.name} in stock`} />
                      <span className="hidden w-14 sm:block">{saving === d.id ? "Saving…" : d.available ? "In stock" : "Sold out"}</span>
                    </span>
                    <button onClick={() => setEditing(d)} className="rounded-lg p-2 text-muted hover:bg-page hover:text-ink" aria-label={`Edit ${d.name}`}>
                      <Pencil size={16} />
                    </button>
                  </li>
                ))}
              </ul>
            </section>
          );
        })}
      </div>
      {editing && <DishEditor dish={editing === "new" ? null : editing} categories={cats} onClose={() => setEditing(null)} onSaved={reloadCatalog} />}
    </div>
  );
}

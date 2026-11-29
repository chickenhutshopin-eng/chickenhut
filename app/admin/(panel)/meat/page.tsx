"use client";

import { useEffect, useMemo, useState } from "react";
import Image from "next/image";
import { ArrowDown, ArrowUp, Check, Loader2, Pencil } from "lucide-react";
import { api, card, PageTitle, Toggle, useAdmin } from "@/components/admin/AdminShell";
import { AddButton, CutEditor } from "@/components/admin/Editors";
import { inr } from "@/lib/pricing";
import type { Cut, CutSection } from "@/lib/types";

const SECTIONS: { v: CutSection; l: string }[] = [
  { v: "chicken", l: "Chicken" },
  { v: "mutton", l: "Mutton" },
  { v: "fish", l: "Fish" },
  { v: "marinated", l: "Heat & eat (marinated)" },
];

/** Meat counter: the morning rate update, stock, and the cuts list. */
export default function MeatPage() {
  const { catalog, reloadCatalog } = useAdmin();
  const cuts = useMemo(() => catalog?.cuts ?? [], [catalog]);
  const [rates, setRates] = useState<Record<string, string>>({});
  const [stock, setStock] = useState<Record<string, boolean>>({});
  const [busy, setBusy] = useState(false);
  const [msg, setMsg] = useState("");
  const [editing, setEditing] = useState<Cut | "new" | null>(null);

  // Start from the saved values whenever the catalog changes.
  useEffect(() => {
    setRates(Object.fromEntries(cuts.map((c) => [c.id, String(c.rate)])));
    setStock(Object.fromEntries(cuts.map((c) => [c.id, c.available])));
  }, [cuts]);

  const changed = cuts.filter((c) => Number(rates[c.id]) !== c.rate || stock[c.id] !== c.available);
  const invalid = cuts.some((c) => !(Number(rates[c.id]) > 0));

  const save = async () => {
    setBusy(true);
    setMsg("");
    const j = await api<{ changed: number }>("/api/admin/rates", "PUT", {
      rates: Object.fromEntries(changed.map((c) => [c.id, Number(rates[c.id])])),
      available: Object.fromEntries(changed.map((c) => [c.id, stock[c.id]])),
    });
    setBusy(false);
    if (!j.ok) return setMsg(j.error ?? "Couldn't save.");
    setMsg(`Saved. ${j.changed} item${j.changed === 1 ? "" : "s"} updated on the website.`);
    reloadCatalog();
  };

  const updated = catalog?.settings.ratesUpdatedAt;

  return (
    <div>
      <PageTitle
        title="Meat & rates"
        sub={updated ? `Rates last updated ${new Date(updated).toLocaleString("en-IN", { weekday: "short", day: "numeric", month: "short", hour: "numeric", minute: "2-digit" })}` : "Update today's rates every morning."}
        action={<AddButton onClick={() => setEditing("new")}>New item</AddButton>}
      />

      <div className="space-y-5">
        {SECTIONS.map((sec) => {
          const list = cuts.filter((c) => c.section === sec.v);
          if (!list.length) return null;
          return (
            <section key={sec.v} className={card}>
              <p className="font-display text-xl font-black uppercase">{sec.l}</p>
              <ul className="mt-2 divide-y divide-ink/5">
                {list.map((c) => {
                  const r = Number(rates[c.id]);
                  const diff = r - c.rate;
                  return (
                    <li key={c.id} className="flex flex-wrap items-center gap-3 py-3">
                      <span className="relative h-11 w-11 shrink-0 overflow-hidden rounded-xl bg-blush">{c.image && <Image src={c.image} alt="" fill sizes="44px" className="object-cover" />}</span>
                      <span className="min-w-0 flex-1">
                        <span className="block truncate text-sm font-semibold">{c.name}</span>
                        {c.options.length > 0 && <span className="block truncate text-[11px] text-muted">Options: {c.options.map((g) => (g.enabled ? g.name : `${g.name} (hidden)`)).join(" · ")}</span>}
                        <span className="flex items-center gap-1 text-[11px] text-muted">
                          now {inr(c.rate)}/kg
                          {c.rate < c.prevRate && <ArrowDown size={11} className="text-fresh" />}
                          {c.rate > c.prevRate && <ArrowUp size={11} className="text-mirch" />}
                          {diff !== 0 && r > 0 && <b className={diff < 0 ? "text-fresh" : "text-mirch"}>→ {inr(r)}</b>}
                        </span>
                      </span>
                      <label className="flex items-center gap-1 rounded-xl bg-page px-3 py-2 ring-1 ring-ink/10 focus-within:ring-2 focus-within:ring-maroon">
                        <span className="text-sm text-muted">₹</span>
                        <input inputMode="numeric" value={rates[c.id] ?? ""} onChange={(e) => setRates((x) => ({ ...x, [c.id]: e.target.value.replace(/\D/g, "") }))} aria-label={`${c.name} rate per kg`} className="w-16 bg-transparent text-right text-sm font-bold outline-none" />
                        <span className="text-xs text-muted">/kg</span>
                      </label>
                      <span className="flex items-center gap-2 text-xs font-semibold text-muted">
                        <Toggle on={!!stock[c.id]} onChange={(v) => setStock((x) => ({ ...x, [c.id]: v }))} label={`${c.name} in stock`} />
                        <span className="w-14">{stock[c.id] ? "In stock" : "Sold out"}</span>
                      </span>
                      <button onClick={() => setEditing(c)} className="rounded-lg p-2 text-muted hover:bg-page hover:text-ink" aria-label={`Edit ${c.name}`}>
                        <Pencil size={16} />
                      </button>
                    </li>
                  );
                })}
              </ul>
            </section>
          );
        })}
      </div>

      {/* Save bar */}
      <div className="sticky bottom-4 mt-5 flex flex-wrap items-center gap-3 rounded-2xl bg-ink p-3 pl-5 text-cream shadow-xl">
        <span className="flex-1 text-sm">{msg ? msg : changed.length ? `${changed.length} change${changed.length > 1 ? "s" : ""} not saved yet` : "No changes"}</span>
        <button onClick={save} disabled={busy || !changed.length || invalid} className="flex items-center gap-2 rounded-xl bg-haldi px-5 py-2.5 text-sm font-extrabold text-maroon disabled:opacity-40">
          {busy ? <Loader2 size={15} className="animate-spin" /> : <Check size={15} />} Save rates &amp; stock
        </button>
      </div>

      {editing && <CutEditor cut={editing === "new" ? null : editing} onClose={() => setEditing(null)} onSaved={reloadCatalog} />}
    </div>
  );
}

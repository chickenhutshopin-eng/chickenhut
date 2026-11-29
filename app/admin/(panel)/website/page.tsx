"use client";

import { useEffect, useState } from "react";
import { Check, ExternalLink, Loader2, Plus, Trash2 } from "lucide-react";
import { api, card, input, PageTitle, Toggle, useAdmin } from "@/components/admin/AdminShell";
import { Field, ImageField } from "@/components/admin/Editors";
import type { Settings, SiteContent } from "@/lib/types";

const SECTIONS: { k: keyof SiteContent["sections"]; l: string; hint: string }[] = [
  { k: "categories", l: "Category circles", hint: "Round photo shortcuts under the hero" },
  { k: "rates", l: "Today's meat rates", hint: "The rate board with ▲/▼" },
  { k: "bestsellers", l: "Bestsellers", hint: "Dishes marked as bestseller in Menu" },
  { k: "heatEat", l: "Heat & eat", hint: "Marinated, ready-to-cook items" },
  { k: "promise", l: "Our promise", hint: "Four short promise cards" },
  { k: "story", l: "Shop photo", hint: "Big photo with your address" },
  { k: "reviews", l: "Reviews", hint: "Customer quotes" },
];

/** Website words, photos and which home sections show. */
export default function WebsitePage() {
  const { catalog, reloadCatalog } = useAdmin();
  const [w, setW] = useState<SiteContent | null>(null);
  const [busy, setBusy] = useState(false);
  const [msg, setMsg] = useState<{ ok: boolean; text: string } | null>(null);
  useEffect(() => {
    if (catalog && !w) setW(catalog.settings.site);
  }, [catalog, w]);
  if (!w) return null;
  const set = <K extends keyof SiteContent>(k: K, v: SiteContent[K]) => setW({ ...w, [k]: v });
  const text = (k: keyof SiteContent, label: string, hint?: string, long = false) => (
    <Field label={label} hint={hint}>
      {long ? (
        <textarea rows={3} value={w[k] as string} onChange={(e) => set(k, e.target.value as never)} className={`${input} resize-none`} />
      ) : (
        <input value={w[k] as string} onChange={(e) => set(k, e.target.value as never)} className={input} />
      )}
    </Field>
  );

  const save = async () => {
    setBusy(true);
    setMsg(null);
    const j = await api<{ settings: Settings }>("/api/admin/settings", "PUT", { settings: { site: w } });
    setBusy(false);
    if (!j.ok) return setMsg({ ok: false, text: j.error ?? "Couldn't save." });
    setW(j.settings.site);
    setMsg({ ok: true, text: "Saved. The website is updated." });
    reloadCatalog();
  };

  return (
    <div className="max-w-3xl">
      <PageTitle
        title="Website"
        sub="Words, photos and sections customers see."
        action={
          <a href="/" target="_blank" rel="noopener noreferrer" className="flex items-center gap-1.5 rounded-xl bg-white px-4 py-2.5 text-sm font-bold ring-1 ring-ink/15">
            <ExternalLink size={15} /> View site
          </a>
        }
      />
      <div className="space-y-5">
        <section className={`${card} space-y-4`}>
          <p className="font-bold">Top of every page</p>
          {text("announcement", "Announcement strip", "A yellow line above the header, e.g. an offer. Leave empty to hide it.")}
          {text("tagline", "Tagline", "Under the logo and in the footer.")}
        </section>

        <section className={`${card} space-y-4`}>
          <p className="font-bold">Home page banner</p>
          <ImageField label="Banner photo" value={w.heroImage} onChange={(v) => set("heroImage", v)} wide />
          {text("heroKicker", "Small label above the title", "e.g. RAW / MARINATION / DELICIOUS. Empty hides it.")}
          <div className="grid gap-4 sm:grid-cols-2">
            {text("heroTitle", "Title (white)")}
            {text("heroHighlight", "Second line (yellow)")}
          </div>
          {text("heroText", "Short description", undefined, true)}
          {text("badge", "Spinning badge text", "Words separated by •. Empty hides the badge.")}
        </section>

        <section className={card}>
          <p className="mb-3 font-bold">Home page sections</p>
          <ul className="divide-y divide-ink/5">
            {SECTIONS.map((x) => (
              <li key={x.k} className="flex items-center justify-between gap-3 py-2.5">
                <span>
                  <span className="block text-sm font-semibold">{x.l}</span>
                  <span className="text-xs text-muted">{x.hint}</span>
                </span>
                <Toggle on={w.sections[x.k]} onChange={(v) => set("sections", { ...w.sections, [x.k]: v })} label={x.l} />
              </li>
            ))}
          </ul>
        </section>

        <section className={`${card} space-y-4`}>
          <p className="font-bold">Heat &amp; eat photo</p>
          <ImageField label="Shown beside the marinated range on computers (empty hides it)" value={w.heatEatImage} onChange={(v) => set("heatEatImage", v)} wide />
        </section>

        <section className={`${card} space-y-4`}>
          <p className="font-bold">Shop photo</p>
          <ImageField label="Photo" value={w.storyImage} onChange={(v) => set("storyImage", v)} wide />
          <div className="grid gap-4 sm:grid-cols-2">
            {text("storyTitle", "Title (white)")}
            {text("storyHighlight", "Second line (yellow)")}
          </div>
        </section>

        <section className={card}>
          <p className="mb-3 font-bold">Our promise (up to 4)</p>
          <div className="space-y-2">
            {w.promises.map((p, i) => (
              <div key={i} className="flex gap-2">
                <input value={p.title} onChange={(e) => set("promises", w.promises.map((x, j) => (j === i ? { ...x, title: e.target.value } : x)))} placeholder="100% halal" className={`${input} w-2/5`} />
                <input value={p.text} onChange={(e) => set("promises", w.promises.map((x, j) => (j === i ? { ...x, text: e.target.value } : x)))} placeholder="Certified, cleaned three times." className={input} />
                <button type="button" onClick={() => set("promises", w.promises.filter((_, j) => j !== i))} className="rounded-xl px-3 text-mirch hover:bg-mirch/10" aria-label="Remove">
                  <Trash2 size={16} />
                </button>
              </div>
            ))}
            {w.promises.length < 4 && (
              <button type="button" onClick={() => set("promises", [...w.promises, { title: "", text: "" }])} className="flex items-center gap-1 text-sm font-bold text-maroon">
                <Plus size={15} /> Add a promise
              </button>
            )}
          </div>
        </section>

        <section className={card}>
          <p className="mb-3 font-bold">Reviews (up to 9)</p>
          <div className="space-y-3">
            {w.reviews.map((r, i) => (
              <div key={i} className="space-y-2 rounded-xl bg-page p-3">
                <div className="flex gap-2">
                  <input value={r.name} onChange={(e) => set("reviews", w.reviews.map((x, j) => (j === i ? { ...x, name: e.target.value } : x)))} placeholder="Customer name" className={input} />
                  <button type="button" onClick={() => set("reviews", w.reviews.filter((_, j) => j !== i))} className="rounded-xl px-3 text-mirch hover:bg-mirch/10" aria-label="Remove review">
                    <Trash2 size={16} />
                  </button>
                </div>
                <textarea rows={2} value={r.text} onChange={(e) => set("reviews", w.reviews.map((x, j) => (j === i ? { ...x, text: e.target.value } : x)))} placeholder="What they said" className={`${input} resize-none`} />
              </div>
            ))}
            {w.reviews.length < 9 && (
              <button type="button" onClick={() => set("reviews", [...w.reviews, { name: "", text: "" }])} className="flex items-center gap-1 text-sm font-bold text-maroon">
                <Plus size={15} /> Add a review
              </button>
            )}
          </div>
        </section>
      </div>

      <div className="sticky bottom-4 mt-5 flex items-center gap-3 rounded-2xl bg-ink p-3 pl-5 text-cream shadow-xl">
        <span className={`flex-1 text-sm ${msg && !msg.ok ? "text-[#FF9C8F]" : ""}`}>{msg?.text ?? "Changes go live when you save."}</span>
        <button onClick={save} disabled={busy} className="flex items-center gap-2 rounded-xl bg-haldi px-5 py-2.5 text-sm font-extrabold text-maroon disabled:opacity-50">
          {busy ? <Loader2 size={15} className="animate-spin" /> : <Check size={15} />} Save website
        </button>
      </div>
    </div>
  );
}

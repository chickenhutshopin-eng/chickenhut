"use client";

import { FormEvent, ReactNode, useEffect, useRef, useState } from "react";
import Image from "next/image";
import { ImagePlus, Link2, Loader2, Plus, Trash2, X } from "lucide-react";
import { api, input, Toggle, useAdmin } from "@/components/admin/AdminShell";
import { OptionsEditor } from "@/components/admin/OptionsEditor";
import { kgLabel } from "@/lib/pricing";
import type { Cut, CutSection, Dish } from "@/lib/types";

export function Modal({ title, onClose, children }: { title: string; onClose: () => void; children: ReactNode }) {
  useEffect(() => {
    const k = (e: KeyboardEvent) => e.key === "Escape" && onClose();
    window.addEventListener("keydown", k);
    return () => window.removeEventListener("keydown", k);
  }, [onClose]);
  return (
    <div className="fixed inset-0 z-50 flex items-end justify-center bg-black/50 sm:items-center sm:p-6" onClick={onClose}>
      <div onClick={(e) => e.stopPropagation()} role="dialog" aria-modal="true" aria-label={title} className="flex max-h-[92svh] w-full flex-col overflow-hidden rounded-t-3xl bg-[#F4F1EC] sm:max-w-xl sm:rounded-3xl">
        <div className="flex items-center justify-between border-b border-ink/10 bg-white px-5 py-4">
          <p className="font-display text-xl font-black uppercase">{title}</p>
          <button onClick={onClose} aria-label="Close" className="rounded-full p-1.5 hover:bg-page">
            <X size={18} />
          </button>
        </div>
        <div className="overflow-y-auto p-5">{children}</div>
      </div>
    </div>
  );
}

export function Field({ label, hint, children }: { label: string; hint?: string; children: ReactNode }) {
  return (
    <label className="block">
      <span className="mb-1 block text-xs font-bold text-muted">{label}</span>
      {children}
      {hint && <span className="mt-1 block text-[11px] text-muted">{hint}</span>}
    </label>
  );
}

const ALLOWED = /^https:\/\/(images\.unsplash\.com|images\.pexels\.com|res\.cloudinary\.com|[a-z0-9-]+\.public\.blob\.vercel-storage\.com)\//;

/** Make big phone photos small before upload (max 1600 px, JPEG). */
async function shrink(file: File): Promise<Blob> {
  try {
    const bmp = await createImageBitmap(file);
    const scale = Math.min(1, 1600 / Math.max(bmp.width, bmp.height));
    if (scale === 1 && file.size < 900_000) return file;
    const canvas = document.createElement("canvas");
    canvas.width = Math.round(bmp.width * scale);
    canvas.height = Math.round(bmp.height * scale);
    canvas.getContext("2d")!.drawImage(bmp, 0, 0, canvas.width, canvas.height);
    return await new Promise<Blob>((res) => canvas.toBlob((b) => res(b ?? file), "image/jpeg", 0.85));
  } catch {
    return file; // e.g. HEIC on some browsers — Cloudinary converts it
  }
}

/** Upload one photo to Cloudinary; returns its https link. */
export async function uploadPhoto(file: File): Promise<{ url?: string; error?: string }> {
  if (!file.type.startsWith("image/") && !/\.heic$/i.test(file.name)) return { error: "Choose a photo (JPG, PNG, WebP or HEIC)." };
  if (file.size > 20_000_000) return { error: "That photo is over 20 MB." };
  const t = await api<{ url: string; fields: Record<string, string | number> }>("/api/admin/upload", "POST", {});
  if (!t.ok) return { error: t.error ?? "Uploads aren't available." };
  const form = new FormData();
  for (const [k, v] of Object.entries(t.fields)) form.append(k, String(v));
  form.append("file", await shrink(file), file.name.replace(/\.\w+$/, "") + ".jpg");
  try {
    const r = await fetch(t.url, { method: "POST", body: form });
    const j = await r.json();
    if (!r.ok || typeof j.secure_url !== "string") return { error: j?.error?.message ?? "Upload failed." };
    return { url: j.secure_url };
  } catch {
    return { error: "Upload failed. Check the internet connection." };
  }
}

export function ImageField({ value, onChange, label = "Photo", wide = false }: { value: string; onChange: (v: string) => void; label?: string; wide?: boolean }) {
  const ok = !value || ALLOWED.test(value);
  const file = useRef<HTMLInputElement>(null);
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState("");
  const [paste, setPaste] = useState(false);
  const pick = async (f?: File) => {
    if (!f) return;
    setBusy(true);
    setErr("");
    const r = await uploadPhoto(f);
    setBusy(false);
    if (r.url) onChange(r.url);
    else setErr(r.error ?? "Upload failed.");
  };
  return (
    <div>
      <span className="mb-1 block text-xs font-bold text-muted">{label}</span>
      <div
        className="flex items-center gap-3"
        onDragOver={(e) => e.preventDefault()}
        onDrop={(e) => {
          e.preventDefault();
          pick(e.dataTransfer.files[0]);
        }}
      >
        <button type="button" onClick={() => file.current?.click()} className={`relative shrink-0 overflow-hidden rounded-xl bg-blush ring-1 ring-ink/10 ${wide ? "h-20 w-32" : "h-20 w-20"}`} aria-label="Upload a photo">
          {value && ok ? <Image src={value} alt="" fill sizes="128px" className="object-cover" /> : <ImagePlus size={20} className="absolute inset-0 m-auto text-maroon/50" />}
          {busy && (
            <span className="absolute inset-0 flex items-center justify-center bg-white/70">
              <Loader2 size={18} className="animate-spin text-maroon" />
            </span>
          )}
        </button>
        <div className="flex flex-wrap gap-2">
          <button type="button" disabled={busy} onClick={() => file.current?.click()} className="flex items-center gap-1.5 rounded-xl bg-maroon px-3 py-2 text-xs font-bold text-cream disabled:opacity-60">
            <ImagePlus size={14} /> {value ? "Change photo" : "Upload photo"}
          </button>
          <button type="button" onClick={() => setPaste((x) => !x)} className="flex items-center gap-1.5 rounded-xl bg-white px-3 py-2 text-xs font-bold ring-1 ring-ink/15">
            <Link2 size={14} /> Paste link
          </button>
          {value && (
            <button type="button" onClick={() => onChange("")} className="rounded-xl px-2 py-2 text-xs font-bold text-mirch">
              Remove
            </button>
          )}
        </div>
        <input ref={file} type="file" accept="image/*,.heic" hidden onChange={(e) => (pick(e.target.files?.[0]), (e.target.value = ""))} />
      </div>
      {paste && <input value={value} onChange={(e) => onChange(e.target.value.trim())} placeholder="https://res.cloudinary.com/… or https://images.unsplash.com/…" className={`${input} mt-2`} />}
      {!ok && <span className="mt-1 block text-[11px] font-semibold text-mirch">That link isn&apos;t from an allowed image site (Cloudinary, Unsplash, Pexels), so it won&apos;t be saved.</span>}
      {err && <span className="mt-1 block text-[11px] font-semibold text-mirch">{err}</span>}
    </div>
  );
}

const numOr = (v: string) => (v.trim() === "" ? null : Number(v));

/* ───────── Dish ───────── */

export function DishEditor({ dish, categories, onClose, onSaved }: { dish: Dish | null; categories: string[]; onClose: () => void; onSaved: () => void }) {
  const [d, setD] = useState(() => ({
    name: dish?.name ?? "",
    category: dish?.category ?? categories[0] ?? "",
    description: dish?.description ?? "",
    price: dish ? String(dish.price) : "",
    priceHalf: dish?.priceHalf ? String(dish.priceHalf) : "",
    priceQtr: dish?.priceQtr ? String(dish.priceQtr) : "",
    spice: dish?.spice ?? 1,
    meat: dish?.meat ?? "chicken",
    image: dish?.image ?? "",
    options: dish?.options ?? [],
    bestseller: dish?.bestseller ?? false,
    available: dish?.available ?? true,
    sort: dish ? String(dish.sort) : "",
  }));
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState("");
  const [confirmDel, setConfirmDel] = useState(false);
  const set = <K extends keyof typeof d>(k: K, v: (typeof d)[K]) => setD((x) => ({ ...x, [k]: v }));
  const templates = useAdmin().catalog?.settings.optionTemplates ?? [];

  const save = async (e: FormEvent) => {
    e.preventDefault();
    setBusy(true);
    setErr("");
    const j = await api("/api/admin/dishes", "POST", {
      dish: { ...d, id: dish?.id, price: Number(d.price), priceHalf: numOr(d.priceHalf), priceQtr: numOr(d.priceQtr), sort: d.sort ? Number(d.sort) : undefined },
    });
    setBusy(false);
    if (!j.ok) return setErr(j.error ?? "Couldn't save.");
    onSaved();
    onClose();
  };
  const remove = async () => {
    setBusy(true);
    const j = await api(`/api/admin/dishes?id=${encodeURIComponent(dish!.id)}`, "DELETE");
    setBusy(false);
    if (!j.ok) return setErr(j.error ?? "Couldn't delete.");
    onSaved();
    onClose();
  };

  return (
    <Modal title={dish ? "Edit dish" : "New dish"} onClose={onClose}>
      <form onSubmit={save} className="space-y-4">
        <Field label="Name">
          <input required value={d.name} onChange={(e) => set("name", e.target.value)} className={input} />
        </Field>
        <div className="grid grid-cols-2 gap-3">
          <Field label="Category">
            <select value={d.category} onChange={(e) => set("category", e.target.value)} className={input}>
              {[...new Set([...categories, d.category])].filter(Boolean).map((c) => (
                <option key={c}>{c}</option>
              ))}
            </select>
          </Field>
          <Field label="Meat">
            <select value={d.meat} onChange={(e) => set("meat", e.target.value as Dish["meat"])} className={input}>
              <option value="chicken">Chicken (non-veg)</option>
              <option value="mutton">Mutton (non-veg)</option>
              <option value="fish">Fish / prawns (non-veg)</option>
              <option value="veg">Veg</option>
            </select>
          </Field>
          <Field label="Full plate price (₹)">
            <input required inputMode="numeric" value={d.price} onChange={(e) => set("price", e.target.value.replace(/\D/g, ""))} className={input} />
          </Field>
          <Field label="Half plate price (₹)" hint="Leave empty if there's no half plate.">
            <input inputMode="numeric" value={d.priceHalf} onChange={(e) => set("priceHalf", e.target.value.replace(/\D/g, ""))} className={input} />
          </Field>
          <Field label="Quarter price (₹)" hint="QTR on the menu. Leave empty if none.">
            <input inputMode="numeric" value={d.priceQtr} onChange={(e) => set("priceQtr", e.target.value.replace(/\D/g, ""))} className={input} />
          </Field>
        </div>
        <Field label="Description">
          <textarea value={d.description} onChange={(e) => set("description", e.target.value)} rows={2} className={`${input} resize-none`} />
        </Field>
        <Field label="Spice level">
          <div className="grid grid-cols-4 gap-2">
            {["None", "Mild", "Medium", "Hot"].map((l, i) => (
              <button key={l} type="button" onClick={() => set("spice", i as Dish["spice"])} className={`rounded-xl py-2 text-sm font-semibold ${d.spice === i ? "bg-maroon text-cream" : "bg-white ring-1 ring-ink/15"}`}>
                {l}
              </button>
            ))}
          </div>
        </Field>
        <ImageField value={d.image} onChange={(v) => set("image", v)} />
        <div>
          <p className="mb-2 text-xs font-bold text-muted">Options customers choose (spice, add-ons…). Extra ₹ is per plate.</p>
          <OptionsEditor value={d.options} onChange={(v) => set("options", v)} perKg={false} templates={templates} />
        </div>
        <div className="space-y-3 rounded-2xl bg-white p-4">
          <div className="flex items-center justify-between text-sm font-semibold">
            In stock <Toggle on={d.available} onChange={(v) => set("available", v)} label="In stock" />
          </div>
          <div className="flex items-center justify-between text-sm font-semibold">
            Show as bestseller <Toggle on={d.bestseller} onChange={(v) => set("bestseller", v)} label="Bestseller" />
          </div>
          <Field label="Position in menu (lower shows first)">
            <input inputMode="numeric" value={d.sort} onChange={(e) => set("sort", e.target.value.replace(/\D/g, ""))} className={input} />
          </Field>
        </div>
        {err && <p className="text-sm font-semibold text-mirch">{err}</p>}
        <div className="flex items-center gap-2">
          <button disabled={busy} className="flex flex-1 items-center justify-center gap-2 rounded-xl bg-maroon py-3 font-bold text-cream disabled:opacity-60">
            {busy && <Loader2 size={16} className="animate-spin" />} Save
          </button>
          {dish &&
            (confirmDel ? (
              <button type="button" onClick={remove} disabled={busy} className="rounded-xl bg-mirch px-4 py-3 text-sm font-bold text-white">
                Delete for good?
              </button>
            ) : (
              <button type="button" onClick={() => setConfirmDel(true)} className="rounded-xl p-3 text-mirch hover:bg-mirch/10" aria-label="Delete dish">
                <Trash2 size={18} />
              </button>
            ))}
        </div>
      </form>
    </Modal>
  );
}

/* ───────── Cut ───────── */

const WEIGHT_CHOICES = [0.25, 0.5, 0.75, 1, 1.5, 2, 3, 5];

export function CutEditor({ cut, onClose, onSaved }: { cut: Cut | null; onClose: () => void; onSaved: () => void }) {
  const [c, setC] = useState(() => ({
    name: cut?.name ?? "",
    section: cut?.section ?? ("chicken" as CutSection),
    rate: cut ? String(cut.rate) : "",
    description: cut?.description ?? "",
    image: cut?.image ?? "",
    weights: cut?.weights ?? [0.5, 1, 1.5, 2],
    options: cut?.options ?? [],
    bestFor: cut?.bestFor ?? "",
    available: cut?.available ?? true,
    sort: cut ? String(cut.sort) : "",
  }));
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState("");
  const [confirmDel, setConfirmDel] = useState(false);
  const set = <K extends keyof typeof c>(k: K, v: (typeof c)[K]) => setC((x) => ({ ...x, [k]: v }));
  const templates = useAdmin().catalog?.settings.optionTemplates ?? [];

  const save = async (e: FormEvent) => {
    e.preventDefault();
    setBusy(true);
    setErr("");
    const j = await api("/api/admin/cuts", "POST", {
      cut: {
        ...c,
        id: cut?.id,
        rate: Number(c.rate),
        sort: c.sort ? Number(c.sort) : undefined,
      },
    });
    setBusy(false);
    if (!j.ok) return setErr(j.error ?? "Couldn't save.");
    onSaved();
    onClose();
  };
  const remove = async () => {
    setBusy(true);
    const j = await api(`/api/admin/cuts?id=${encodeURIComponent(cut!.id)}`, "DELETE");
    setBusy(false);
    if (!j.ok) return setErr(j.error ?? "Couldn't delete.");
    onSaved();
    onClose();
  };

  return (
    <Modal title={cut ? "Edit item" : "New meat item"} onClose={onClose}>
      <form onSubmit={save} className="space-y-4">
        <Field label="Name">
          <input required value={c.name} onChange={(e) => set("name", e.target.value)} placeholder="e.g. Chicken Lollipop (marinated)" className={input} />
        </Field>
        <div className="grid grid-cols-2 gap-3">
          <Field label="Section">
            <select value={c.section} onChange={(e) => set("section", e.target.value as CutSection)} className={input}>
              <option value="chicken">Chicken</option>
              <option value="mutton">Mutton</option>
              <option value="fish">Fish</option>
              <option value="marinated">Heat &amp; eat (marinated)</option>
            </select>
          </Field>
          <Field label="Rate today (₹ per kg)">
            <input required inputMode="numeric" value={c.rate} onChange={(e) => set("rate", e.target.value.replace(/\D/g, ""))} className={input} />
          </Field>
        </div>
        <Field label="Weights customers can choose">
          <div className="flex flex-wrap gap-2">
            {WEIGHT_CHOICES.map((w) => {
              const on = c.weights.includes(w);
              return (
                <button key={w} type="button" onClick={() => set("weights", on ? c.weights.filter((x) => x !== w) : [...c.weights, w].sort((a, b) => a - b))} className={`rounded-xl px-3 py-2 text-sm font-semibold ${on ? "bg-maroon text-cream" : "bg-white ring-1 ring-ink/15"}`}>
                  {kgLabel(w)}
                </button>
              );
            })}
          </div>
        </Field>
        <div>
          <p className="mb-2 text-xs font-bold text-muted">Options customers choose (skin, piece size, cleaning…). Extra ₹ is per kg.</p>
          <OptionsEditor value={c.options} onChange={(v) => set("options", v)} perKg templates={templates} />
        </div>
        <Field label="Description">
          <textarea value={c.description} onChange={(e) => set("description", e.target.value)} rows={2} className={`${input} resize-none`} />
        </Field>
        <Field label="Best for">
          <input value={c.bestFor} onChange={(e) => set("bestFor", e.target.value)} placeholder="e.g. Curries, biryani" className={input} />
        </Field>
        <ImageField value={c.image} onChange={(v) => set("image", v)} />
        <div className="space-y-3 rounded-2xl bg-white p-4">
          <div className="flex items-center justify-between text-sm font-semibold">
            In stock <Toggle on={c.available} onChange={(v) => set("available", v)} label="In stock" />
          </div>
          <Field label="Position (lower shows first)">
            <input inputMode="numeric" value={c.sort} onChange={(e) => set("sort", e.target.value.replace(/\D/g, ""))} className={input} />
          </Field>
        </div>
        {err && <p className="text-sm font-semibold text-mirch">{err}</p>}
        <div className="flex items-center gap-2">
          <button disabled={busy} className="flex flex-1 items-center justify-center gap-2 rounded-xl bg-maroon py-3 font-bold text-cream disabled:opacity-60">
            {busy && <Loader2 size={16} className="animate-spin" />} Save
          </button>
          {cut &&
            (confirmDel ? (
              <button type="button" onClick={remove} disabled={busy} className="rounded-xl bg-mirch px-4 py-3 text-sm font-bold text-white">
                Delete for good?
              </button>
            ) : (
              <button type="button" onClick={() => setConfirmDel(true)} className="rounded-xl p-3 text-mirch hover:bg-mirch/10" aria-label="Delete item">
                <Trash2 size={18} />
              </button>
            ))}
        </div>
      </form>
    </Modal>
  );
}

export function AddButton({ onClick, children }: { onClick: () => void; children: ReactNode }) {
  return (
    <button onClick={onClick} className="flex items-center gap-1.5 rounded-xl bg-maroon px-4 py-2.5 text-sm font-bold text-cream">
      <Plus size={16} /> {children}
    </button>
  );
}

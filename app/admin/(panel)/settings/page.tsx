"use client";

import { useEffect, useState } from "react";
import { AlertTriangle, Check, CheckCircle2, CreditCard, Database, ImagePlus, Loader2, Plus, PlugZap, Trash2, XCircle } from "lucide-react";
import { api, card, input, PageTitle, Toggle, useAdmin } from "@/components/admin/AdminShell";
import { Field } from "@/components/admin/Editors";
import { OptionsEditor } from "@/components/admin/OptionsEditor";
import { starterTemplates } from "@/lib/options";
import Receipt from "@/components/Receipt";
import type { PublicOrder, ReceiptSettings } from "@/lib/types";
import type { Coupon, Settings } from "@/lib/types";

type Status = { payments: "razorpay" | "dummy"; razorpayMode: "live" | "test" | null; webhook: boolean; database: "mongodb" | "local-file"; uploads: boolean; sessionSecret: boolean };
type CheckResult = { ok: boolean; note: string };
type Checks = { database: CheckResult; payments: CheckResult; uploads: CheckResult };

function ListEditor({ items, onChange, placeholder, add }: { items: string[]; onChange: (v: string[]) => void; placeholder: string; add: string }) {
  return (
    <div className="space-y-2">
      {items.map((v, i) => (
        <div key={i} className="flex gap-2">
          <input value={v} onChange={(e) => onChange(items.map((x, j) => (j === i ? e.target.value : x)))} placeholder={placeholder} className={input} />
          <button type="button" onClick={() => onChange(items.filter((_, j) => j !== i))} className="rounded-xl px-3 text-mirch hover:bg-mirch/10" aria-label="Remove">
            <Trash2 size={16} />
          </button>
        </div>
      ))}
      <button type="button" onClick={() => onChange([...items, ""])} className="flex items-center gap-1 text-sm font-bold text-maroon">
        <Plus size={15} /> {add}
      </button>
    </div>
  );
}

const num = (v: string) => (v === "" ? 0 : Number(v));
const GSTIN = /^\d{2}[A-Z]{5}\d{4}[A-Z][1-9A-Z]Z[0-9A-Z]$/;

/** A made-up order so the receipt preview shows every line. */
function sampleOrder(s: Settings): PublicOrder {
  const food = 480;
  const tax = Math.round((food * s.foodTaxPercent) / 100);
  const meat = 260;
  const now = Date.now();
  return {
    id: "preview",
    number: 1042,
    createdAt: now,
    updatedAt: now,
    customer: { name: "Rohit Sharma", phone: "+919876543210", address: "B-42, 2nd floor, Lajpat Nagar IV", landmark: "near park" },
    mode: "delivery",
    slot: s.slots[0] ?? "As soon as possible",
    notes: "",
    items: [
      { kind: "dish", id: "x", name: "Butter Chicken", portion: "full", options: [{ group: "Add on", choice: "Butter naan", price: 0 }], qty: 1, unitPrice: food, total: food },
      { kind: "cut", id: "y", name: "Chicken Curry Cut", weight: 1, options: [{ group: "Skin", choice: "Skinless", price: 0 }], qty: 1, unitPrice: meat, total: meat },
    ],
    foodTotal: food,
    meatTotal: meat,
    subtotal: food + meat,
    deliveryFee: 0,
    packingFee: s.packingFee,
    tax,
    discount: 0,
    coupon: null,
    total: food + meat + s.packingFee + tax,
    payment: { method: "online", status: "paid", provider: "razorpay", reference: "pay_PREVIEW123" },
    status: "delivered",
    history: [],
  };
}

export default function SettingsPage() {
  const { catalog, reloadCatalog } = useAdmin();
  const [s, setS] = useState<Settings | null>(null);
  const [status, setStatus] = useState<Status | null>(null);
  const [busy, setBusy] = useState(false);
  const [msg, setMsg] = useState<{ ok: boolean; text: string } | null>(null);
  const [checks, setChecks] = useState<Checks | null>(null);
  const [checking, setChecking] = useState(false);
  const runChecks = async () => {
    setChecking(true);
    const j = await api<Checks>("/api/admin/status/check", "POST", {});
    setChecking(false);
    if (j.ok) setChecks(j);
  };

  useEffect(() => {
    if (catalog && !s) setS(catalog.settings);
  }, [catalog, s]);
  useEffect(() => {
    api<Status>("/api/admin/status").then((j) => j.ok && setStatus(j));
  }, []);
  if (!s) return null;
  const set = <K extends keyof Settings>(k: K, v: Settings[K]) => setS({ ...s, [k]: v });
  const setReceipt = (patch: Partial<ReceiptSettings>) => set("receipt", { ...s.receipt, ...patch });
  const rtext = (k: keyof ReceiptSettings, label: string, hint?: string, ph?: string) => (
    <Field label={label} hint={hint}>
      <input value={s.receipt[k] as string} placeholder={ph} onChange={(e) => setReceipt({ [k]: e.target.value } as Partial<ReceiptSettings>)} className={input} />
    </Field>
  );
  const setCoupon = (i: number, patch: Partial<Coupon>) =>
    set(
      "coupons",
      s.coupons.map((c, j) => (j === i ? { ...c, ...patch } : c)),
    );

  const save = async () => {
    setBusy(true);
    setMsg(null);
    // Website content is saved from its own page, so it's left out here.
    const { site, ...rest } = s;
    void site;
    const j = await api<{ settings: Settings }>("/api/admin/settings", "PUT", { settings: rest });
    setBusy(false);
    if (!j.ok) return setMsg({ ok: false, text: j.error ?? "Couldn't save." });
    setS(j.settings);
    setMsg({ ok: true, text: "Saved. The website is updated." });
    reloadCatalog();
  };

  const money = (k: "deliveryFee" | "freeDeliveryAbove" | "minOrder" | "packingFee", label: string, hint?: string) => (
    <Field label={label} hint={hint}>
      <input inputMode="numeric" value={String(s[k])} onChange={(e) => set(k, num(e.target.value.replace(/\D/g, "")))} className={input} />
    </Field>
  );

  return (
    <div className="max-w-3xl">
      <PageTitle title="Settings" sub="Shop details, delivery, fees, time slots and coupons." />

      {status && (
        <div className="mb-5 grid gap-3 sm:grid-cols-2">
          <div className={`${card} flex items-start gap-3`}>
            <CreditCard size={20} className={status.payments === "razorpay" ? "text-fresh" : "text-[#b07d00]"} />
            <div className="text-sm">
              <p className="font-bold">{status.payments === "razorpay" ? `Razorpay on (${status.razorpayMode === "live" ? "live keys: real money" : "test keys"})` : "Payments: test mode"}</p>
              <p className="text-xs text-muted">
                {status.payments === "razorpay"
                  ? status.webhook
                    ? "Webhook backup is set up."
                    : "Tip: add RAZORPAY_WEBHOOK_SECRET as a backup for closed tabs."
                  : "Customers see a test payment screen. Add RAZORPAY_KEY_ID and RAZORPAY_KEY_SECRET to go live."}
              </p>
            </div>
          </div>
          <div className={`${card} flex items-start gap-3`}>
            <Database size={20} className={status.database === "mongodb" ? "text-fresh" : "text-[#b07d00]"} />
            <div className="text-sm">
              <p className="font-bold">{status.database === "mongodb" ? "Database: MongoDB" : "Database: local file (testing only)"}</p>
              <p className="text-xs text-muted">{status.database === "mongodb" ? "Orders and menu are stored safely." : "Set MONGODB_URI before going live."}</p>
            </div>
          </div>
          <div className={`${card} flex items-start gap-3`}>
            <ImagePlus size={20} className={status.uploads ? "text-fresh" : "text-[#b07d00]"} />
            <div className="text-sm">
              <p className="font-bold">{status.uploads ? "Photo uploads: Cloudinary" : "Photo uploads: not set up"}</p>
              <p className="text-xs text-muted">{status.uploads ? "Upload photos straight from your phone." : "Add the Cloudinary keys to upload. Pasting photo links works now."}</p>
            </div>
          </div>
          <div className={`${card} flex flex-col justify-center gap-2`}>
            <button onClick={runChecks} disabled={checking} className="flex items-center justify-center gap-2 rounded-xl bg-maroon px-4 py-2.5 text-sm font-bold text-cream disabled:opacity-60">
              {checking ? <Loader2 size={15} className="animate-spin" /> : <PlugZap size={15} />} Test connections
            </button>
            <p className="text-center text-[11px] text-muted">Checks the database, Razorpay and Cloudinary keys.</p>
          </div>
          {checks && (
            <ul className={`${card} space-y-2 sm:col-span-2`}>
              {(
                [
                  ["Database", checks.database],
                  ["Payments", checks.payments],
                  ["Photo uploads", checks.uploads],
                ] as const
              ).map(([l, c]) => (
                <li key={l} className="flex items-start gap-2 text-sm">
                  {c.ok ? <CheckCircle2 size={17} className="mt-0.5 shrink-0 text-fresh" /> : <XCircle size={17} className="mt-0.5 shrink-0 text-mirch" />}
                  <span>
                    <b>{l}:</b> {c.note}
                  </span>
                </li>
              ))}
            </ul>
          )}
          {!status.sessionSecret && (
            <p className="flex items-center gap-2 rounded-2xl bg-haldi/25 px-4 py-3 text-xs font-semibold text-[#6b4f10] sm:col-span-2">
              <AlertTriangle size={15} /> Set a long SESSION_SECRET (32+ characters) on the server for stronger admin logins.
            </p>
          )}
        </div>
      )}

      <div className="space-y-5">
        <section className={`${card} space-y-4`}>
          <div className="flex items-center justify-between">
            <span>
              <p className="font-bold">Shop open for orders</p>
              <p className="text-xs text-muted">When closed, customers can browse but can&apos;t order.</p>
            </span>
            <Toggle on={s.open} onChange={(v) => set("open", v)} label="Shop open" />
          </div>
          <Field label="Message shown when closed">
            <input value={s.closedMessage} onChange={(e) => set("closedMessage", e.target.value)} className={input} />
          </Field>
        </section>

        <section className={`${card} grid gap-4 sm:grid-cols-2`}>
          <Field label="Phone">
            <input value={s.phone} onChange={(e) => set("phone", e.target.value)} className={input} />
          </Field>
          <Field label="WhatsApp number">
            <input value={s.whatsapp} onChange={(e) => set("whatsapp", e.target.value)} className={input} />
          </Field>
          <div className="sm:col-span-2">
            <Field label="Shop address">
              <input value={s.address} onChange={(e) => set("address", e.target.value)} className={input} />
            </Field>
          </div>
          <div className="sm:col-span-2">
            <p className="mb-2 text-xs font-bold text-muted">Opening hours</p>
            <div className="space-y-2">
              {s.hours.map((h, i) => (
                <div key={i} className="flex gap-2">
                  <input
                    value={h.label}
                    onChange={(e) =>
                      set(
                        "hours",
                        s.hours.map((x, j) => (j === i ? { ...x, label: e.target.value } : x)),
                      )
                    }
                    placeholder="Kitchen"
                    className={input}
                  />
                  <input
                    value={h.time}
                    onChange={(e) =>
                      set(
                        "hours",
                        s.hours.map((x, j) => (j === i ? { ...x, time: e.target.value } : x)),
                      )
                    }
                    placeholder="12 pm – 11 pm"
                    className={input}
                  />
                  <button
                    type="button"
                    onClick={() =>
                      set(
                        "hours",
                        s.hours.filter((_, j) => j !== i),
                      )
                    }
                    className="rounded-xl px-3 text-mirch hover:bg-mirch/10"
                    aria-label="Remove"
                  >
                    <Trash2 size={16} />
                  </button>
                </div>
              ))}
              <button type="button" onClick={() => set("hours", [...s.hours, { label: "", time: "" }])} className="flex items-center gap-1 text-sm font-bold text-maroon">
                <Plus size={15} /> Add a line
              </button>
            </div>
          </div>
        </section>

        <section className={`${card} space-y-4`}>
          <div className="grid gap-3 sm:grid-cols-3">
            {(
              [
                ["deliveryEnabled", "Home delivery"],
                ["pickupEnabled", "Take away"],
                ["codEnabled", "Cash on delivery"],
              ] as const
            ).map(([k, l]) => (
              <div key={k} className="flex items-center justify-between rounded-xl bg-page px-3 py-2.5 text-sm font-semibold">
                {l} <Toggle on={s[k]} onChange={(v) => set(k, v)} label={l} />
              </div>
            ))}
          </div>
          <div className="grid gap-4 sm:grid-cols-2">
            {money("deliveryFee", "Delivery fee (₹)")}
            {money("freeDeliveryAbove", "Free delivery above (₹)")}
            {money("minOrder", "Minimum order (₹)")}
            {money("packingFee", "Chilled packing for meat (₹)")}
            <Field label="GST on cooked food (%)" hint="Raw meat has no GST added.">
              <input inputMode="decimal" value={String(s.foodTaxPercent)} onChange={(e) => set("foodTaxPercent", num(e.target.value.replace(/[^\d.]/g, "")))} className={input} />
            </Field>
          </div>
        </section>

        <section className={`${card} grid gap-6 sm:grid-cols-2`}>
          <div>
            <p className="mb-2 font-bold">Delivery / pickup times</p>
            <ListEditor items={s.slots} onChange={(v) => set("slots", v)} placeholder="7:00 – 8:00 pm" add="Add a time" />
          </div>
          <div>
            <p className="mb-2 font-bold">Menu categories (in order)</p>
            <ListEditor items={s.categories} onChange={(v) => set("categories", v)} placeholder="Tandoor" add="Add a category" />
          </div>
        </section>

        <section className={card}>
          <p className="font-bold">Receipt &amp; bill</p>
          <p className="mb-4 mt-0.5 text-xs text-muted">Printed on the order slip and the customer&apos;s e-receipt. The preview updates as you type.</p>
          <div className="grid gap-6 lg:grid-cols-[1fr_auto]">
            <div className="space-y-4">
              <div className="grid gap-4 sm:grid-cols-2">
                {rtext("businessName", "Name on the bill")}
                {rtext("legalName", "Registered / legal name", "Optional, printed small.", "e.g. Chicken Hut Foods Pvt Ltd")}
                <div className="sm:col-span-2">{rtext("address", "Address on the bill", "Empty = the shop address above.", s.address)}</div>
                {rtext("phone", "Phone on the bill", "Empty = the shop phone above.", s.phone)}
                <Field label="GSTIN" hint={s.receipt.gstin && !GSTIN.test(s.receipt.gstin) ? "That doesn't look like a 15-character GSTIN, please check it." : "With a GSTIN the bill becomes a TAX INVOICE."}>
                  <input
                    value={s.receipt.gstin}
                    placeholder="07ABCDE1234F1Z5"
                    onChange={(e) =>
                      setReceipt({
                        gstin: e.target.value
                          .toUpperCase()
                          .replace(/[^0-9A-Z]/g, "")
                          .slice(0, 15),
                      })
                    }
                    className={`${input} uppercase tracking-wider ${s.receipt.gstin && !GSTIN.test(s.receipt.gstin) ? "ring-2 ring-mirch" : ""}`}
                  />
                </Field>
                <Field label="FSSAI licence no." hint={s.receipt.fssai && s.receipt.fssai.length !== 14 ? "FSSAI numbers are 14 digits." : undefined}>
                  <input inputMode="numeric" value={s.receipt.fssai} placeholder="14 digits" onChange={(e) => setReceipt({ fssai: e.target.value.replace(/\D/g, "").slice(0, 14) })} className={input} />
                </Field>
                {rtext("billPrefix", "Bill number prefix", `Bills read ${s.receipt.billPrefix || ""}1042, ${s.receipt.billPrefix || ""}1043…`, "CH-")}
                {rtext("sacCode", "SAC code (restaurant)", "996331 is restaurant service. Empty hides it.", "996331")}
                <Field label="GST on cooked food (%)" hint="Change it in Fees above.">
                  <input disabled value={`${s.foodTaxPercent}%`} className={`${input} opacity-60`} />
                </Field>
              </div>
              <Field label="Message at the bottom">
                <textarea rows={2} value={s.receipt.footer} onChange={(e) => setReceipt({ footer: e.target.value })} className={`${input} resize-none`} />
              </Field>
              <div>
                <p className="mb-2 text-xs font-bold text-muted">Printer paper (shop slip)</p>
                <div className="grid grid-cols-3 gap-2">
                  {(["58mm", "80mm", "A4"] as const).map((p) => (
                    <button key={p} type="button" onClick={() => setReceipt({ paper: p })} className={`rounded-xl py-2.5 text-sm font-bold ${s.receipt.paper === p ? "bg-maroon text-cream" : "bg-page ring-1 ring-ink/10"}`}>
                      {p === "A4" ? "A4 sheet" : `${p} roll`}
                    </button>
                  ))}
                </div>
              </div>
              <div className="space-y-2">
                {(
                  [
                    ["gstSplit", "Show GST as CGST + SGST", "Half each, as on most restaurant bills"],
                    ["autoPrint", "Open the print dialog straight away", "When you tap Print slip on an order"],
                    ["customerCopy", "Customers can download their receipt", "Adds a receipt button to their order page"],
                  ] as const
                ).map(([k, l, h]) => (
                  <div key={k} className="flex items-center justify-between gap-3 rounded-xl bg-page px-3 py-2.5">
                    <span>
                      <span className="block text-sm font-semibold">{l}</span>
                      <span className="text-[11px] text-muted">{h}</span>
                    </span>
                    <Toggle on={s.receipt[k]} onChange={(v) => setReceipt({ [k]: v })} label={l} />
                  </div>
                ))}
              </div>
            </div>
            <div className="lg:w-[80mm]">
              <p className="mb-2 text-xs font-bold text-muted">Preview (sample order)</p>
              <div className="overflow-hidden rounded-xl shadow-sm ring-1 ring-ink/10">
                <Receipt order={sampleOrder(s)} settings={{ ...s, receipt: { ...s.receipt, paper: s.receipt.paper === "A4" ? "80mm" : s.receipt.paper } }} copy="customer" />
              </div>
            </div>
          </div>
        </section>

        <section className={card}>
          <p className="font-bold">Option templates</p>
          <p className="mb-3 mt-0.5 text-xs text-muted">Ready-made options (Skin, Piece size, Extras…) you can add to any item in one tap from its editor. Changing a template doesn&apos;t change items that already use it.</p>
          <OptionsEditor value={s.optionTemplates} onChange={(v) => set("optionTemplates", v)} perKg={false} templates={starterTemplates} />
        </section>

        <section className={card}>
          <p className="mb-3 font-bold">Coupons</p>
          <div className="space-y-3">
            {s.coupons.map((c, i) => (
              <div key={i} className="grid grid-cols-2 gap-2 rounded-xl bg-page p-3 sm:grid-cols-[1.2fr_1fr_0.8fr_1fr_1fr_auto]">
                <Field label="Code">
                  <input value={c.code} onChange={(e) => setCoupon(i, { code: e.target.value.toUpperCase() })} className={`${input} uppercase`} />
                </Field>
                <Field label="Type">
                  <select value={c.type} onChange={(e) => setCoupon(i, { type: e.target.value as Coupon["type"] })} className={input}>
                    <option value="flat">₹ off</option>
                    <option value="percent">% off</option>
                  </select>
                </Field>
                <Field label={c.type === "flat" ? "₹" : "%"}>
                  <input inputMode="numeric" value={String(c.value)} onChange={(e) => setCoupon(i, { value: num(e.target.value.replace(/\D/g, "")) })} className={input} />
                </Field>
                <Field label="Min order ₹">
                  <input inputMode="numeric" value={String(c.minOrder)} onChange={(e) => setCoupon(i, { minOrder: num(e.target.value.replace(/\D/g, "")) })} className={input} />
                </Field>
                <Field label="Max off ₹ (0 = no cap)">
                  <input inputMode="numeric" value={String(c.maxDiscount)} onChange={(e) => setCoupon(i, { maxDiscount: num(e.target.value.replace(/\D/g, "")) })} className={input} />
                </Field>
                <div className="col-span-2 flex items-center justify-between gap-3 sm:col-span-1 sm:flex-col sm:justify-end">
                  <Toggle on={c.active} onChange={(v) => setCoupon(i, { active: v })} label={`${c.code} active`} />
                  <button
                    type="button"
                    onClick={() =>
                      set(
                        "coupons",
                        s.coupons.filter((_, j) => j !== i),
                      )
                    }
                    className="text-mirch"
                    aria-label="Delete coupon"
                  >
                    <Trash2 size={16} />
                  </button>
                </div>
              </div>
            ))}
            <button type="button" onClick={() => set("coupons", [...s.coupons, { code: "", type: "flat", value: 50, minOrder: 499, maxDiscount: 0, active: true }])} className="flex items-center gap-1 text-sm font-bold text-maroon">
              <Plus size={15} /> Add a coupon
            </button>
          </div>
        </section>
      </div>

      <div className="sticky bottom-4 mt-5 flex items-center gap-3 rounded-2xl bg-ink p-3 pl-5 text-cream shadow-xl">
        <span className={`flex-1 text-sm ${msg && !msg.ok ? "text-[#FF9C8F]" : ""}`}>{msg?.text ?? "Changes go live when you save."}</span>
        <button onClick={save} disabled={busy} className="flex items-center gap-2 rounded-xl bg-haldi px-5 py-2.5 text-sm font-extrabold text-maroon disabled:opacity-50">
          {busy ? <Loader2 size={15} className="animate-spin" /> : <Check size={15} />} Save settings
        </button>
      </div>
    </div>
  );
}

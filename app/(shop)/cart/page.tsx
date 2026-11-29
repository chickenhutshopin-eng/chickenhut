"use client";

import { FormEvent, useEffect, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { AlertTriangle, BadgePercent, Bike, Check, Flame, Loader2, Plus, ShoppingBag, Snowflake, Store, Wallet, Smartphone } from "lucide-react";
import { FoodMark } from "@/components/brand";
import { Qty } from "@/components/shop/Sheets";
import { useShop } from "@/components/shop/ShopProvider";
import { inr, itemDetail, priceCart } from "@/lib/pricing";

const CUSTOMER_KEY = "hut-customer-v1";
const field = "w-full rounded-xl bg-page px-3.5 py-3 outline-none ring-1 ring-ink/10 transition-shadow placeholder:text-ink/35 focus:bg-white focus:ring-2 focus:ring-maroon";

export default function CartPage() {
  const shop = useShop();
  const router = useRouter();
  const s = shop.catalog.settings;
  const [mode, setMode] = useState<"delivery" | "pickup">(s.deliveryEnabled ? "delivery" : "pickup");
  const [couponInput, setCouponInput] = useState("");
  const [coupon, setCoupon] = useState<string | null>(null);
  const [c, setC] = useState({ name: "", phone: "", address: "", landmark: "" });
  const [slot, setSlot] = useState(s.slots[0] ?? "");
  const [notes, setNotes] = useState("");
  const [payment, setPayment] = useState<"online" | "cod">("online");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<{ msg: string; field?: string } | null>(null);

  useEffect(() => {
    try {
      const v = JSON.parse(localStorage.getItem(CUSTOMER_KEY) ?? "null");
      if (v && typeof v === "object") setC((x) => ({ ...x, ...v }));
    } catch {}
  }, []);

  const bill = shop.bill(mode, coupon);
  const lineOf = (i: number) => shop.lines[i];

  const place = async (e: FormEvent) => {
    e.preventDefault();
    setError(null);
    if (!s.open) return setError({ msg: s.closedMessage });
    if (bill.subtotal < s.minOrder) return setError({ msg: `The minimum order is ${inr(s.minOrder)}.`, field: "cart" });
    setBusy(true);
    try {
      const r = await fetch("/api/orders", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ items: shop.lines, mode, slot, notes, coupon, payment, customer: c }),
      });
      const j = await r.json();
      if (!j.ok) {
        setError({ msg: j.error ?? "Couldn't place the order.", field: j.field });
        if (j.field === "cart") shop.refresh();
        return;
      }
      try {
        localStorage.setItem(CUSTOMER_KEY, JSON.stringify(c));
      } catch {}
      shop.saveOrder({ id: j.order.id, token: j.token, number: j.order.number, at: j.order.createdAt, total: j.order.total });
      shop.clear();
      router.push(`/order/${j.order.id}?t=${encodeURIComponent(j.token)}`);
    } catch {
      setError({ msg: "No connection. Check your internet and try again." });
    } finally {
      setBusy(false);
    }
  };

  if (shop.ready && shop.lines.length === 0)
    return (
      <div className="mx-auto flex max-w-md flex-col items-center px-6 py-20 text-center">
        <span className="flex h-24 w-24 items-center justify-center rounded-full bg-blush">
          <ShoppingBag size={40} className="text-maroon" />
        </span>
        <h1 className="mt-5 font-display text-3xl font-black uppercase">Your cart is empty</h1>
        <p className="mt-2 text-sm text-muted">Something hot from the tandoor, or something fresh from the counter?</p>
        <div className="mt-6 flex gap-2">
          <Link href="/menu" className="rounded-xl bg-maroon px-5 py-3 text-sm font-bold text-cream">
            Browse menu
          </Link>
          <Link href="/fresh-meat" className="rounded-xl bg-haldi px-5 py-3 text-sm font-bold text-maroon">
            Fresh meat
          </Link>
        </div>
      </div>
    );

  const food = shop.lines.map((l, i) => ({ l, i })).filter(({ l }) => l.kind === "dish");
  const meat = shop.lines.map((l, i) => ({ l, i })).filter(({ l }) => l.kind === "cut");
  // Each line priced on its own (same rules as the bill).
  const priced = (i: number) => priceCart([lineOf(i)], shop.catalog, { mode: "pickup" }).items[0];

  const lineList = (rows: { i: number }[], title: string, icon: React.ReactNode) => (
    <div>
      <p className="flex items-center gap-1.5 text-[0.6875rem] font-bold uppercase tracking-[0.14em] text-muted">
        {icon} {title}
      </p>
      <ul className="mt-2 space-y-3">
        {rows.map(({ i }) => {
          const it = priced(i);
          const l = lineOf(i);
          const name = it?.name ?? (l.kind === "dish" ? shop.catalog.dishes.find((d) => d.id === l.id)?.name : shop.catalog.cuts.find((x) => x.id === l.id)?.name) ?? "Item";
          return (
            <li key={i} className={`flex items-center gap-3 ${it ? "" : "opacity-50"}`}>
              <FoodMark veg={it?.kind === "dish" && !!it.veg} />
              <span className="min-w-0 flex-1">
                <span className="block truncate text-sm font-semibold">{name}</span>
                <span className="text-xs text-muted">{it ? itemDetail(it) : "No longer available"}</span>
              </span>
              <Qty q={l.qty} min={0} onChange={(n) => shop.setQty(i, n)} />
              <span className="w-16 text-right text-sm font-semibold">{it ? inr(it.total) : "—"}</span>
            </li>
          );
        })}
      </ul>
    </div>
  );

  return (
    <form onSubmit={place} className="mx-auto grid max-w-7xl xl:px-10 2xl:max-w-[86rem] gap-6 px-4 pb-32 pt-8 sm:px-6 md:pb-12 lg:grid-cols-[1.3fr_1fr]">
      <div className="space-y-4">
        <h1 className="font-display text-4xl font-black uppercase leading-none sm:text-5xl">Your cart</h1>

        <section className="space-y-5 rounded-3xl bg-white p-5 ring-1 ring-ink/5">
          {food.length > 0 && lineList(food, "Hot bag · kitchen", <Flame size={13} className="text-mirch" />)}
          {meat.length > 0 && lineList(meat, "Chilled box · meat counter", <Snowflake size={13} className="text-[#2F6B8A]" />)}
          {bill.dropped > 0 && (
            <p className="flex items-center gap-2 rounded-xl bg-haldi/25 px-3 py-2 text-xs font-semibold text-[#6b4f10]">
              <AlertTriangle size={14} /> Some items are sold out or changed. Remove them to continue.
            </p>
          )}
          <div className="flex gap-4 border-t border-ink/10 pt-3 text-sm font-bold text-maroon">
            <Link href="/menu" className="flex items-center gap-1">
              <Plus size={14} /> Add food
            </Link>
            <Link href="/fresh-meat" className="flex items-center gap-1">
              <Plus size={14} /> Add meat
            </Link>
          </div>
        </section>

        {/* Delivery details */}
        <section className="rounded-3xl bg-white p-5 ring-1 ring-ink/5">
          <div className="grid grid-cols-2 gap-1 rounded-2xl bg-page p-1">
            {(["delivery", "pickup"] as const).map((m) => {
              const enabled = m === "delivery" ? s.deliveryEnabled : s.pickupEnabled;
              return (
                <button key={m} type="button" disabled={!enabled} onClick={() => setMode(m)} className={`flex items-center justify-center gap-2 rounded-xl py-2.5 text-sm font-bold capitalize transition-colors disabled:opacity-40 ${mode === m ? "bg-maroon text-cream" : "text-ink/70"}`}>
                  {m === "delivery" ? <Bike size={16} /> : <Store size={16} />} {m === "delivery" ? "Home delivery" : "Take away"}
                </button>
              );
            })}
          </div>
          <div className="mt-4 grid gap-3 sm:grid-cols-2">
            <label className="block">
              <span className="mb-1 block text-xs font-bold text-muted">Name</span>
              <input required value={c.name} onChange={(e) => setC({ ...c, name: e.target.value })} autoComplete="name" className={`${field} ${error?.field === "name" ? "ring-mirch" : ""}`} />
            </label>
            <label className="block">
              <span className="mb-1 block text-xs font-bold text-muted">Mobile number</span>
              <input required inputMode="tel" value={c.phone} onChange={(e) => setC({ ...c, phone: e.target.value })} autoComplete="tel" placeholder="98xxxxxxxx" className={`${field} ${error?.field === "phone" ? "ring-mirch" : ""}`} />
            </label>
            {mode === "delivery" && (
              <>
                <label className="block sm:col-span-2">
                  <span className="mb-1 block text-xs font-bold text-muted">Full address</span>
                  <textarea required value={c.address} onChange={(e) => setC({ ...c, address: e.target.value })} rows={2} autoComplete="street-address" placeholder="House / flat, floor, street, area" className={`${field} resize-none ${error?.field === "address" ? "ring-mirch" : ""}`} />
                </label>
                <label className="block sm:col-span-2">
                  <span className="mb-1 block text-xs font-bold text-muted">Landmark (optional)</span>
                  <input value={c.landmark} onChange={(e) => setC({ ...c, landmark: e.target.value })} className={field} />
                </label>
              </>
            )}
          </div>
          {mode === "pickup" && <p className="mt-3 rounded-xl bg-blush px-3 py-2 text-xs font-semibold text-maroon">Pick up from: {s.address}</p>}
          <p className="mb-2 mt-4 text-xs font-bold text-muted">When?</p>
          <div className="flex flex-wrap gap-2">
            {s.slots.map((x) => (
              <button key={x} type="button" onClick={() => setSlot(x)} className={`rounded-xl border px-3 py-2 text-xs font-semibold ${slot === x ? "border-maroon bg-maroon/[0.06] text-maroon" : "border-ink/15"}`}>
                {x}
              </button>
            ))}
          </div>
          <label className="mt-4 block">
            <span className="mb-1 block text-xs font-bold text-muted">Notes for the kitchen / counter (optional)</span>
            <input value={notes} onChange={(e) => setNotes(e.target.value)} maxLength={300} placeholder="e.g. less spicy, extra onions, cut curry pieces small" className={field} />
          </label>
        </section>
      </div>

      {/* Bill + pay */}
      <aside className="h-fit space-y-4 lg:sticky lg:top-24">
        <section className="rounded-3xl bg-white p-5 ring-1 ring-ink/5">
          <p className="flex items-center gap-1.5 text-xs font-bold uppercase tracking-[0.14em] text-muted">
            <BadgePercent size={14} className="text-mirch" /> Offers
          </p>
          {coupon && bill.coupon ? (
            <div className="mt-2 flex items-center justify-between rounded-xl bg-fresh/10 px-3 py-2.5 text-sm font-semibold text-fresh">
              <span className="flex items-center gap-1.5">
                <Check size={15} /> {bill.couponMessage}
              </span>
              <button type="button" onClick={() => setCoupon(null)} className="text-xs font-bold text-mirch">
                Remove
              </button>
            </div>
          ) : (
            <>
              <div className="mt-2 flex gap-2">
                <input value={couponInput} onChange={(e) => setCouponInput(e.target.value.toUpperCase())} placeholder="Coupon code" className={`${field} py-2.5 uppercase`} />
                <button type="button" onClick={() => setCoupon(couponInput.trim() || null)} className="rounded-xl bg-ink px-4 text-sm font-bold text-cream">
                  Apply
                </button>
              </div>
              {coupon && bill.couponMessage && <p className="mt-2 text-xs font-semibold text-mirch">{bill.couponMessage}</p>}
              {s.coupons
                .filter((x) => x.active)
                .slice(0, 2)
                .map((x) => (
                  <button key={x.code} type="button" onClick={() => (setCouponInput(x.code), setCoupon(x.code))} className="mt-2 block text-left text-xs text-muted">
                    <b className="text-maroon">{x.code}</b>: {x.type === "flat" ? inr(x.value) : `${x.value}%`} off on orders above {inr(x.minOrder)}
                  </button>
                ))}
            </>
          )}
        </section>

        <section className="rounded-3xl bg-white p-5 text-sm ring-1 ring-ink/5">
          <p className="text-xs font-bold uppercase tracking-[0.14em] text-muted">Bill</p>
          <div className="mt-3 space-y-1.5">
            <Row l="Item total" v={inr(bill.subtotal)} />
            {mode === "delivery" && <Row l="Delivery" v={bill.deliveryFee ? inr(bill.deliveryFee) : "FREE"} good={!bill.deliveryFee} />}
            {bill.packingFee > 0 && <Row l="Chilled packing" v={inr(bill.packingFee)} />}
            {bill.tax > 0 && <Row l={`GST on food (${s.foodTaxPercent}%)`} v={inr(bill.tax)} />}
            {bill.discount > 0 && <Row l={`Coupon ${bill.coupon}`} v={`−${inr(bill.discount)}`} good />}
          </div>
          <div className="mt-3 flex justify-between border-t border-dashed border-ink/20 pt-3 text-lg font-extrabold">
            <span>To pay</span>
            <span>{inr(bill.total)}</span>
          </div>
          {mode === "delivery" && bill.deliveryFee > 0 && <p className="mt-1 text-xs text-muted">Add {inr(s.freeDeliveryAbove - bill.subtotal)} more for free delivery.</p>}
        </section>

        <section className="rounded-3xl bg-white p-5 ring-1 ring-ink/5">
          <p className="text-xs font-bold uppercase tracking-[0.14em] text-muted">Pay with</p>
          <div className="mt-2 grid gap-2">
            <button type="button" onClick={() => setPayment("online")} className={`flex items-center gap-3 rounded-xl border px-3 py-3 text-left text-sm font-semibold ${payment === "online" ? "border-maroon bg-maroon/[0.06]" : "border-ink/15"}`}>
              <Smartphone size={18} className="text-maroon" /> UPI / Card / Netbanking
            </button>
            {s.codEnabled && (
              <button type="button" onClick={() => setPayment("cod")} className={`flex items-center gap-3 rounded-xl border px-3 py-3 text-left text-sm font-semibold ${payment === "cod" ? "border-maroon bg-maroon/[0.06]" : "border-ink/15"}`}>
                <Wallet size={18} className="text-maroon" /> {mode === "delivery" ? "Cash on delivery" : "Pay at the shop"}
              </button>
            )}
          </div>
        </section>

        {error && (
          <p role="alert" className="flex items-start gap-2 rounded-2xl bg-mirch/10 px-4 py-3 text-sm font-semibold text-mirch">
            <AlertTriangle size={16} className="mt-0.5 shrink-0" /> {error.msg}
          </p>
        )}

        <div className="fixed inset-x-0 bottom-[3.9rem] z-30 bg-white/95 p-3 backdrop-blur md:static md:bg-transparent md:p-0">
          <button
            type="submit"
            disabled={busy || !shop.ready || bill.dropped > 0 || !s.open}
            className="flex w-full items-center justify-between rounded-2xl bg-maroon px-5 py-4 text-cream shadow-[0_18px_40px_-16px_rgba(90,16,28,0.9)] transition-colors hover:bg-maroon-deep disabled:opacity-50"
          >
            <span className="text-left text-sm font-bold">
              {inr(bill.total)}
              <span className="block text-[0.625rem] font-semibold opacity-70">TOTAL</span>
            </span>
            <span className="flex items-center gap-2 font-display text-lg font-black uppercase">
              {busy && <Loader2 size={18} className="animate-spin" />}
              {!s.open ? "Closed now" : payment === "online" ? "Pay & place order" : "Place order"}
            </span>
          </button>
        </div>
      </aside>
    </form>
  );
}

function Row({ l, v, good = false }: { l: string; v: string; good?: boolean }) {
  return (
    <p className="flex justify-between">
      <span className="text-muted">{l}</span>
      <span className={`font-semibold ${good ? "text-fresh" : ""}`}>{v}</span>
    </p>
  );
}

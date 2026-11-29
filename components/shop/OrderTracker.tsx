"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import Link from "next/link";
import { AnimatePresence, motion } from "framer-motion";
import { AlertTriangle, Bike, Check, ChefHat, CreditCard, FileText, Loader2, MessageCircle, Package, Phone, Smartphone, Store, Wallet, X } from "lucide-react";
import { FoodMark } from "@/components/brand";
import { useShop } from "@/components/shop/ShopProvider";
import { inr, itemDetail, statusLabel } from "@/lib/pricing";
import type { OrderStatus, PublicOrder } from "@/lib/types";

declare global {
  interface Window {
    Razorpay?: new (opts: Record<string, unknown>) => { open: () => void; on: (ev: string, fn: (r: unknown) => void) => void };
  }
}

const post = async (url: string, data: unknown) => {
  const r = await fetch(url, { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify(data) });
  return r.json();
};

function loadRazorpay() {
  return new Promise<boolean>((resolve) => {
    if (window.Razorpay) return resolve(true);
    const s = document.createElement("script");
    s.src = "https://checkout.razorpay.com/v1/checkout.js";
    s.onload = () => resolve(true);
    s.onerror = () => resolve(false);
    document.body.appendChild(s);
  });
}

const flow = (mode: "delivery" | "pickup"): { s: OrderStatus; l: string; icon: typeof Check }[] =>
  mode === "delivery"
    ? [
        { s: "placed", l: "Order placed", icon: Check },
        { s: "accepted", l: "Accepted by the shop", icon: Store },
        { s: "preparing", l: "Cutting & cooking", icon: ChefHat },
        { s: "out_for_delivery", l: "Out for delivery", icon: Bike },
        { s: "delivered", l: "Delivered", icon: Package },
      ]
    : [
        { s: "placed", l: "Order placed", icon: Check },
        { s: "accepted", l: "Accepted by the shop", icon: Store },
        { s: "preparing", l: "Cutting & cooking", icon: ChefHat },
        { s: "ready", l: "Ready to pick up", icon: Package },
        { s: "delivered", l: "Picked up", icon: Check },
      ];

export default function OrderTracker({ id, token }: { id: string; token: string }) {
  const { catalog } = useShop();
  const s = catalog.settings;
  const [order, setOrder] = useState<PublicOrder | null>(null);
  const [missing, setMissing] = useState(false);
  const [paying, setPaying] = useState(false);
  const [dummy, setDummy] = useState<number | null>(null);
  const [payError, setPayError] = useState("");
  const autoStarted = useRef(false);

  const load = useCallback(async () => {
    try {
      const r = await fetch(`/api/orders/${id}?t=${encodeURIComponent(token)}`, { cache: "no-store" });
      if (r.status === 404) return setMissing(true);
      const j = await r.json();
      if (j.ok) setOrder(j.order);
    } catch {}
  }, [id, token]);

  useEffect(() => {
    load();
  }, [load]);
  // Live updates until the order is finished.
  useEffect(() => {
    if (!order || order.status === "delivered" || order.status === "cancelled") return;
    const t = setInterval(load, order.status === "awaiting_payment" ? 15000 : 8000);
    return () => clearInterval(t);
  }, [order, load]);

  const startPayment = useCallback(async () => {
    setPayError("");
    setPaying(true);
    try {
      const j = await post("/api/pay/start", { id, token });
      if (!j.ok) return setPayError(j.error ?? "Couldn't start the payment.");
      if (j.paid) return load();
      if (j.provider === "dummy") return setDummy(j.amount);
      if (!(await loadRazorpay()) || !window.Razorpay) return setPayError("Couldn't load the payment window. Check your connection and try again.");
      const rzp = new window.Razorpay({
        key: j.keyId,
        amount: j.amount,
        currency: j.currency,
        order_id: j.providerOrderId,
        name: "Chicken Hut",
        description: j.description,
        prefill: j.prefill,
        theme: { color: "#8A1C2B" },
        handler: async (resp: Record<string, string>) => {
          setPaying(true);
          const v = await post("/api/pay/verify", { id, token, ...resp });
          if (v.ok) setOrder(v.order);
          else setPayError(v.error ?? "We couldn't confirm the payment.");
          setPaying(false);
        },
        modal: { ondismiss: () => setPaying(false) },
      });
      rzp.on("payment.failed", () => setPayError("The payment didn't go through. You can try again or pay cash instead."));
      rzp.open();
      return;
    } catch {
      setPayError("No connection. Try again.");
    } finally {
      setPaying(false);
    }
  }, [id, token, load]);

  // Coming straight from checkout: open the payment right away (once).
  useEffect(() => {
    if (order?.status === "awaiting_payment" && order.payment.status === "pending" && !autoStarted.current) {
      autoStarted.current = true;
      startPayment();
    }
  }, [order, startPayment]);

  const payDummy = async (outcome: "success" | "failure") => {
    setPaying(true);
    const j = await post("/api/pay/dummy", { id, token, outcome });
    setPaying(false);
    setDummy(null);
    if (j.ok && j.order) setOrder(j.order);
    else {
      setPayError(j.error ?? "Payment failed.");
      load();
    }
  };

  const payCash = async () => {
    setPaying(true);
    const j = await post("/api/pay/cod", { id, token });
    setPaying(false);
    if (j.ok) setOrder(j.order);
    else setPayError(j.error ?? "Couldn't switch to cash.");
  };

  if (missing)
    return (
      <div className="mx-auto max-w-md px-6 py-20 text-center">
        <h1 className="font-display text-3xl font-black uppercase">Order not found</h1>
        <p className="mt-2 text-sm text-muted">This link may be incomplete. Open your orders on this phone, or call us.</p>
        <Link href="/orders" className="mt-6 inline-block rounded-xl bg-maroon px-5 py-3 text-sm font-bold text-cream">
          My orders
        </Link>
      </div>
    );
  if (!order)
    return (
      <div className="flex justify-center py-28">
        <Loader2 className="animate-spin text-maroon" />
      </div>
    );

  const steps = flow(order.mode);
  const reached = order.status === "cancelled" ? -1 : steps.findIndex((x) => x.s === order.status);
  // "ready" isn't on the delivery flow: treat it like "preparing done".
  const at = reached >= 0 ? reached : order.status === "ready" ? 2 : order.status === "out_for_delivery" ? 3 : -1;
  const awaiting = order.status === "awaiting_payment";
  const phone = s.phone.replace(/\s/g, "");
  const wa = s.whatsapp.replace(/\D/g, "");

  return (
    <div className="mx-auto max-w-3xl px-4 pb-16 pt-8 sm:px-6">
      <p className="text-xs font-bold uppercase tracking-[0.18em] text-muted">Order #{order.number}</p>
      <h1 className="mt-1 font-display text-4xl font-black uppercase leading-none sm:text-5xl">
        {awaiting ? "Almost there" : order.status === "cancelled" ? "Order cancelled" : order.status === "delivered" ? (order.mode === "delivery" ? "Delivered. Enjoy!" : "Picked up. Enjoy!") : "Thank you!"}
      </h1>
      <p className="mt-2 text-sm text-muted">
        {awaiting
          ? "Complete the payment to send your order to the shop."
          : order.status === "cancelled"
            ? "If you paid online, the refund goes back to your account. Call us with any questions."
            : `${order.mode === "delivery" ? "Delivery" : "Pickup"} · ${order.slot}. This page updates by itself.`}
      </p>

      {/* Pay */}
      {awaiting && (
        <section className="mt-6 rounded-3xl bg-maroon p-5 text-cream">
          <p className="font-display text-2xl font-black uppercase">Pay {inr(order.total)}</p>
          {payError && (
            <p className="mt-2 flex items-start gap-2 rounded-xl bg-white/10 px-3 py-2 text-sm">
              <AlertTriangle size={15} className="mt-0.5 shrink-0 text-haldi" /> {payError}
            </p>
          )}
          <div className="mt-4 flex flex-wrap gap-2">
            <button onClick={startPayment} disabled={paying} className="flex items-center gap-2 rounded-xl bg-haldi px-5 py-3 text-sm font-extrabold text-maroon disabled:opacity-60">
              {paying ? <Loader2 size={16} className="animate-spin" /> : <CreditCard size={16} />} {order.payment.status === "failed" ? "Try again" : "Pay now"}
            </button>
            {s.codEnabled && (
              <button onClick={payCash} disabled={paying} className="flex items-center gap-2 rounded-xl border border-cream/40 px-5 py-3 text-sm font-bold disabled:opacity-60">
                <Wallet size={16} /> {order.mode === "delivery" ? "Pay cash on delivery instead" : "Pay at the shop instead"}
              </button>
            )}
          </div>
        </section>
      )}

      {/* Progress */}
      {!awaiting && order.status !== "cancelled" && (
        <section className="mt-6 rounded-3xl bg-white p-5 ring-1 ring-ink/5">
          <div className="grid grid-cols-5 gap-1.5">
            {steps.map((x, i) => (
              <span key={x.s} className="h-1.5 overflow-hidden rounded-full bg-maroon/10">
                <motion.span className="block h-full rounded-full bg-maroon" initial={false} animate={{ width: i <= at ? "100%" : "0%" }} transition={{ duration: 0.6 }} />
              </span>
            ))}
          </div>
          <ol className="mt-5 space-y-3">
            {steps.map((x, i) => {
              const done = i <= at;
              const when = order.history.find((h) => h.status === x.s)?.at;
              return (
                <li key={x.s} className="flex items-center gap-3">
                  <motion.span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full" animate={{ backgroundColor: done ? "#8A1C2B" : "#EEE6E2", scale: i === at ? 1.1 : 1 }}>
                    <x.icon size={15} className={done ? "text-cream" : "text-ink/35"} />
                  </motion.span>
                  <span className={`flex-1 text-sm ${done ? "font-bold" : "text-muted"}`}>{x.l}</span>
                  {when && <span className="text-xs text-muted">{new Date(when).toLocaleTimeString("en-IN", { hour: "numeric", minute: "2-digit" })}</span>}
                </li>
              );
            })}
          </ol>
        </section>
      )}

      {/* Items + bill */}
      <section className="mt-4 rounded-3xl bg-white p-5 ring-1 ring-ink/5">
        <ul className="space-y-3">
          {order.items.map((it, i) => (
            <li key={i} className="flex items-center gap-3 text-sm">
              <FoodMark veg={it?.kind === "dish" && !!it.veg} />
              <span className="min-w-0 flex-1">
                <span className="block font-semibold">
                  {it.qty} × {it.name}
                </span>
                <span className="text-xs text-muted">{itemDetail(it)}</span>
              </span>
              <span className="font-semibold">{inr(it.total)}</span>
            </li>
          ))}
        </ul>
        <div className="mt-4 space-y-1 border-t border-dashed border-ink/20 pt-3 text-sm">
          {order.deliveryFee > 0 && <Line l="Delivery" v={inr(order.deliveryFee)} />}
          {order.packingFee > 0 && <Line l="Chilled packing" v={inr(order.packingFee)} />}
          {order.tax > 0 && <Line l="GST on food" v={inr(order.tax)} />}
          {order.discount > 0 && <Line l={`Coupon ${order.coupon}`} v={`−${inr(order.discount)}`} />}
          <p className="flex justify-between pt-1 text-base font-extrabold">
            <span>Total</span>
            <span>{inr(order.total)}</span>
          </p>
          <p className="text-xs text-muted">
            {order.payment.status === "paid" ? `Paid online${order.payment.reference?.startsWith("TEST") ? " (test payment)" : ""}` : order.payment.method === "cod" ? (order.mode === "delivery" ? "Cash on delivery" : "Pay at the shop") : statusLabel[order.status]}
          </p>
        </div>
        {order.mode === "delivery" && (
          <p className="mt-3 rounded-xl bg-page px-3 py-2 text-xs text-muted">
            <b className="text-ink">{order.customer.name}</b> · {order.customer.address}
            {order.customer.landmark ? ` (${order.customer.landmark})` : ""}
          </p>
        )}
      </section>

      <div className="mt-4 grid grid-cols-2 gap-2">
        <a href={`tel:${phone}`} className="flex items-center justify-center gap-2 rounded-2xl bg-white py-3 text-sm font-bold text-maroon ring-1 ring-ink/10">
          <Phone size={16} /> Call the shop
        </a>
        {wa && (
          <a href={`https://wa.me/${wa}?text=${encodeURIComponent(`Hi, about my order #${order.number}`)}`} target="_blank" rel="noopener noreferrer" className="flex items-center justify-center gap-2 rounded-2xl bg-white py-3 text-sm font-bold text-fresh ring-1 ring-ink/10">
            <MessageCircle size={16} /> WhatsApp
          </a>
        )}
        {!awaiting && order.status !== "cancelled" && catalog.settings.receipt.customerCopy && (
          <a href={`/receipt/${order.id}?t=${encodeURIComponent(token)}`} target="_blank" rel="noopener noreferrer" className="col-span-2 flex items-center justify-center gap-2 rounded-2xl bg-white py-3 text-sm font-bold text-ink ring-1 ring-ink/10">
            <FileText size={16} /> View / download receipt
          </a>
        )}
      </div>

      {/* Test payment screen (no Razorpay keys yet) */}
      <AnimatePresence>
        {dummy !== null && (
          <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} className="fixed inset-0 z-[60] flex items-end justify-center bg-black/55 sm:items-center sm:p-6">
            <motion.div initial={{ y: 60 }} animate={{ y: 0 }} exit={{ y: 60 }} className="pb-safe w-full overflow-hidden rounded-t-3xl bg-white [--pb:0.5rem] sm:[--pb:0px] sm:max-w-sm sm:rounded-3xl" role="dialog" aria-modal="true" aria-label="Test payment">
              <div className="flex items-center justify-between bg-[#0F2A4A] px-5 py-4 text-white">
                <span>
                  <span className="block text-xs opacity-70">Chicken Hut</span>
                  <span className="text-xl font-bold">{inr(dummy)}</span>
                </span>
                <button onClick={() => setDummy(null)} aria-label="Close" className="rounded-full p-1 hover:bg-white/10">
                  <X size={18} />
                </button>
              </div>
              <div className="p-5">
                <p className="rounded-xl bg-haldi/30 px-3 py-2 text-xs font-semibold text-[#6b4f10]">Test mode: no money is taken. Real payments switch on when Razorpay keys are added.</p>
                <div className="mt-4 space-y-2">
                  {[
                    { icon: Smartphone, l: "UPI (GPay, PhonePe, Paytm)" },
                    { icon: CreditCard, l: "Card" },
                  ].map((m, i) => (
                    <div key={m.l} className={`flex items-center gap-3 rounded-xl border px-3 py-3 text-sm font-semibold ${i === 0 ? "border-[#0F2A4A] bg-[#0F2A4A]/5" : "border-ink/15"}`}>
                      <m.icon size={18} /> {m.l}
                    </div>
                  ))}
                </div>
                <button onClick={() => payDummy("success")} disabled={paying} className="mt-4 flex w-full items-center justify-center gap-2 rounded-xl bg-[#0F2A4A] py-3.5 font-bold text-white disabled:opacity-60">
                  {paying && <Loader2 size={16} className="animate-spin" />} Pay {inr(dummy)}
                </button>
                <button onClick={() => payDummy("failure")} disabled={paying} className="mt-2 w-full py-2 text-xs font-semibold text-mirch">
                  Simulate a failed payment
                </button>
              </div>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}

function Line({ l, v }: { l: string; v: string }) {
  return (
    <p className="flex justify-between">
      <span className="text-muted">{l}</span>
      <span className="font-semibold">{v}</span>
    </p>
  );
}

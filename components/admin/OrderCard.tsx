"use client";

import { useState } from "react";
import { Bike, Check, Clock, Flame, MapPin, MessageCircle, Phone, Printer, Snowflake, Store, Wallet, X } from "lucide-react";
import { api, useAdmin } from "@/components/admin/AdminShell";
import { inr, itemDetail, statusLabel } from "@/lib/pricing";
import type { OrderStatus, PublicOrder } from "@/lib/types";

/** The main button for each status, and what it moves the order to. */
export const nextAction = (o: PublicOrder): { to: OrderStatus; label: string } | null => {
  switch (o.status) {
    case "placed":
      return { to: "accepted", label: "Accept order" };
    case "accepted":
      return { to: "preparing", label: "Start cutting / cooking" };
    case "preparing":
      return o.mode === "delivery" ? { to: "out_for_delivery", label: "Send out for delivery" } : { to: "ready", label: "Mark ready for pickup" };
    case "ready":
      return o.mode === "delivery" ? { to: "out_for_delivery", label: "Send out for delivery" } : { to: "delivered", label: "Picked up" };
    case "out_for_delivery":
      return { to: "delivered", label: "Mark delivered" };
    default:
      return null;
  }
};

export const ago = (t: number) => {
  const m = Math.round((Date.now() - t) / 60000);
  if (m < 1) return "just now";
  if (m < 60) return `${m} min ago`;
  const h = Math.round(m / 60);
  return h < 24 ? `${h} h ago` : new Date(t).toLocaleDateString("en-IN", { day: "numeric", month: "short" });
};

export function PaymentBadge({ o }: { o: PublicOrder }) {
  const p = o.payment;
  const [cls, label] =
    p.status === "paid"
      ? ["bg-fresh/10 text-fresh", p.provider === "cash" || p.reference === "Cash" ? "Cash received" : p.reference?.startsWith("TEST") ? "Paid (test)" : "Paid online"]
      : p.status === "cod"
        ? ["bg-haldi/30 text-[#6b4f10]", o.mode === "delivery" ? "Cash on delivery" : "Pay at shop"]
        : p.status === "failed"
          ? ["bg-mirch/10 text-mirch", "Payment failed"]
          : ["bg-ink/5 text-muted", "Not paid yet"];
  return <span className={`rounded-full px-2.5 py-1 text-[11px] font-bold ${cls}`}>{label}</span>;
}

export function OrderCard({ o }: { o: PublicOrder }) {
  const { setOrder } = useAdmin();
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState("");
  const [confirmCancel, setConfirmCancel] = useState(false);
  const act = async (data: Record<string, unknown>) => {
    setBusy(true);
    setErr("");
    const j = await api<{ order: PublicOrder }>(`/api/admin/orders/${o.id}`, "PATCH", data);
    setBusy(false);
    if (j.ok) setOrder(j.order);
    else setErr(j.error ?? "Couldn't update.");
  };
  const next = nextAction(o);
  const food = o.items.filter((i) => i.kind === "dish");
  const meat = o.items.filter((i) => i.kind === "cut");
  const tel = o.customer.phone;
  const wa = tel.replace(/\D/g, "");
  const canCancel = !["delivered", "cancelled"].includes(o.status);

  return (
    <article className={`rounded-2xl bg-white ring-1 ${o.status === "placed" ? "ring-2 ring-haldi" : "ring-ink/5"}`}>
      <header className="flex flex-wrap items-center gap-2 border-b border-ink/5 px-4 py-3">
        <span className="font-display text-2xl font-black">#{o.number}</span>
        <span className={`rounded-full px-2.5 py-1 text-[11px] font-bold ${o.status === "placed" ? "bg-haldi text-maroon" : o.status === "cancelled" ? "bg-ink/5 text-muted" : o.status === "delivered" ? "bg-fresh/10 text-fresh" : "bg-maroon/10 text-maroon"}`}>{statusLabel[o.status]}</span>
        <PaymentBadge o={o} />
        <span className="ml-auto flex items-center gap-1 text-xs text-muted">
          <Clock size={12} /> {ago(o.createdAt)}
        </span>
      </header>
      <div className="grid gap-4 p-4 md:grid-cols-[1fr_1.2fr]">
        <div className="text-sm">
          <p className="font-semibold">{o.customer.name}</p>
          <div className="mt-1.5 flex flex-wrap gap-2">
            <a href={`tel:${tel}`} className="flex items-center gap-1.5 rounded-lg bg-page px-2.5 py-1.5 text-xs font-bold text-maroon">
              <Phone size={13} /> {tel.replace("+91", "")}
            </a>
            <a href={`https://wa.me/${wa}?text=${encodeURIComponent(`Hi ${o.customer.name.split(" ")[0]}, this is Chicken Hut about your order #${o.number}.`)}`} target="_blank" rel="noopener noreferrer" className="flex items-center gap-1.5 rounded-lg bg-page px-2.5 py-1.5 text-xs font-bold text-fresh">
              <MessageCircle size={13} /> WhatsApp
            </a>
          </div>
          <p className="mt-3 flex items-start gap-1.5 text-xs">
            {o.mode === "delivery" ? <Bike size={14} className="mt-0.5 shrink-0 text-maroon" /> : <Store size={14} className="mt-0.5 shrink-0 text-maroon" />}
            <span>
              <b>{o.mode === "delivery" ? "Delivery" : "Take away"}</b> · {o.slot}
            </span>
          </p>
          {o.mode === "delivery" && (
            <p className="mt-1.5 flex items-start gap-1.5 text-xs">
              <MapPin size={14} className="mt-0.5 shrink-0 text-maroon" />
              <span>
                {o.customer.address}
                {o.customer.landmark && <span className="text-muted"> · near {o.customer.landmark}</span>}{" "}
                <a href={`https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(o.customer.address)}`} target="_blank" rel="noopener noreferrer" className="font-bold text-maroon underline">
                  map
                </a>
              </span>
            </p>
          )}
          {o.notes && <p className="mt-2 rounded-lg bg-haldi/20 px-2.5 py-1.5 text-xs font-semibold text-[#6b4f10]">Note: {o.notes}</p>}
        </div>
        <div className="space-y-3 text-sm">
          {meat.length > 0 && (
            <div>
              <p className="flex items-center gap-1 text-[10px] font-bold uppercase tracking-[0.14em] text-[#2F6B8A]">
                <Snowflake size={11} /> Counter · cut
              </p>
              {meat.map((i, k) => (
                <p key={k} className="flex justify-between gap-2">
                  <span>
                    <b>{i.qty}×</b> {i.name} <span className="text-muted">· {itemDetail(i)}</span>
                  </span>
                  <span className="shrink-0">{inr(i.total)}</span>
                </p>
              ))}
            </div>
          )}
          {food.length > 0 && (
            <div>
              <p className="flex items-center gap-1 text-[10px] font-bold uppercase tracking-[0.14em] text-mirch">
                <Flame size={11} /> Kitchen
              </p>
              {food.map((i, k) => (
                <p key={k} className="flex justify-between gap-2">
                  <span>
                    <b>{i.qty}×</b> {i.name} <span className="text-muted">· {itemDetail(i)}</span>
                  </span>
                  <span className="shrink-0">{inr(i.total)}</span>
                </p>
              ))}
            </div>
          )}
          <p className="flex justify-between border-t border-dashed border-ink/15 pt-2 font-extrabold">
            <span>Total{o.discount ? ` (after ${o.coupon})` : ""}</span>
            <span>{inr(o.total)}</span>
          </p>
        </div>
      </div>
      <footer className="flex flex-wrap items-center gap-2 border-t border-ink/5 px-4 py-3">
        {next && (
          <button onClick={() => act({ action: "status", status: next.to })} disabled={busy} className="flex items-center gap-1.5 rounded-xl bg-maroon px-4 py-2.5 text-sm font-bold text-cream disabled:opacity-60">
            <Check size={15} /> {next.label}
          </button>
        )}
        {o.payment.status === "cod" && ["out_for_delivery", "ready", "delivered"].includes(o.status) && (
          <button onClick={() => act({ action: "cashReceived" })} disabled={busy} className="flex items-center gap-1.5 rounded-xl bg-haldi px-4 py-2.5 text-sm font-bold text-maroon disabled:opacity-60">
            <Wallet size={15} /> Cash received
          </button>
        )}
        <a href={`/admin/print/${o.id}`} target="_blank" rel="noopener noreferrer" className="flex items-center gap-1.5 rounded-xl bg-page px-3 py-2.5 text-sm font-semibold">
          <Printer size={15} /> Slip
        </a>
        {canCancel &&
          (confirmCancel ? (
            <span className="ml-auto flex items-center gap-2 text-xs">
              <span className="font-semibold text-mirch">Cancel #{o.number}?{o.payment.status === "paid" ? " Refund it from Razorpay." : ""}</span>
              <button onClick={() => act({ action: "status", status: "cancelled" })} disabled={busy} className="rounded-lg bg-mirch px-3 py-1.5 font-bold text-white">
                Yes, cancel
              </button>
              <button onClick={() => setConfirmCancel(false)} className="font-semibold text-muted">
                No
              </button>
            </span>
          ) : (
            <button onClick={() => setConfirmCancel(true)} className="ml-auto flex items-center gap-1 rounded-xl px-3 py-2.5 text-xs font-semibold text-mirch hover:bg-mirch/5">
              <X size={14} /> Cancel
            </button>
          ))}
        {err && <p className="w-full text-xs font-semibold text-mirch">{err}</p>}
      </footer>
    </article>
  );
}

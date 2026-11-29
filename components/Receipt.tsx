import { inr, itemDetail } from "@/lib/pricing";
import type { OrderItem, PublicOrder, Settings } from "@/lib/types";

/** ₹ with paise only when needed (GST halves like ₹12.50). */
const money = (n: number) => (Number.isInteger(n) ? inr(n) : `₹${n.toLocaleString("en-IN", { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`);
const pct = (n: number) => `${Math.round(n * 100) / 100}%`;

const SIZE = {
  "58mm": { wrap: "max-w-[58mm] text-[11px]", big: "text-sm" },
  "80mm": { wrap: "max-w-[80mm] text-[12px]", big: "text-base" },
  A4: { wrap: "max-w-[190mm] text-[14px]", big: "text-2xl" },
} as const;

function Lines({ items, title }: { items: OrderItem[]; title?: string }) {
  if (!items.length) return null;
  return (
    <div className="mt-2">
      {title && <p className="font-bold">{title}</p>}
      {items.map((i, k) => (
        <div key={k} className="flex justify-between gap-2">
          <span>
            {i.qty} × {i.name}
            <span className="block pl-3 opacity-80">{itemDetail(i)}</span>
          </span>
          <span className="shrink-0">{inr(i.total)}</span>
        </div>
      ))}
    </div>
  );
}

const Row = ({ l, v, bold = false }: { l: string; v: string; bold?: boolean }) => (
  <p className={`flex justify-between gap-2 ${bold ? "font-bold" : ""}`}>
    <span>{l}</span>
    <span>{v}</span>
  </p>
);

/**
 * The order slip (shop copy: grouped for the counter and the kitchen, with
 * delivery details) or the customer's e-receipt. Everything in the header and
 * footer comes from Admin → Settings → Receipt.
 */
export default function Receipt({ order: o, settings: s, copy }: { order: PublicOrder; settings: Settings; copy: "shop" | "customer" }) {
  const r = s.receipt;
  const size = SIZE[r.paper] ?? SIZE["80mm"];
  const address = r.address || s.address;
  const phone = r.phone || s.phone;
  const taxInvoice = !!r.gstin && o.tax > 0;
  // GST rate as charged on this order (settings may have changed since).
  const rate = o.foodTotal > 0 ? (o.tax / o.foodTotal) * 100 : 0;
  const half = o.tax / 2;
  const meat = o.items.filter((i) => i.kind === "cut");
  const food = o.items.filter((i) => i.kind === "dish");
  const paid = o.payment.status === "paid";
  const pay = paid
    ? `PAID ${o.payment.method === "cod" ? "(CASH)" : "ONLINE"}${o.payment.reference ? ` · ${o.payment.reference}` : ""}`
    : o.payment.status === "cod"
      ? `${copy === "shop" ? "COLLECT" : "TO PAY"} ${inr(o.total)} ${o.mode === "delivery" ? "ON DELIVERY" : "AT PICKUP"}`
      : o.status === "cancelled"
        ? "CANCELLED"
        : "NOT PAID";
  const dash = "border-dashed border-black/70";

  return (
    <div className={`mx-auto w-full bg-white p-3 font-mono leading-snug text-black ${size.wrap}`}>
      <div className="text-center">
        <p className={`font-bold uppercase ${size.big}`}>{r.businessName}</p>
        {r.legalName && <p>{r.legalName}</p>}
        {address && <p>{address}</p>}
        {phone && <p>Ph: {phone}</p>}
        {r.gstin && <p>GSTIN: {r.gstin}</p>}
        {r.fssai && <p>FSSAI Lic. No: {r.fssai}</p>}
      </div>

      <p className={`mt-2 border-y py-1 text-center font-bold ${dash}`}>{taxInvoice ? "TAX INVOICE" : "RECEIPT"}{copy === "shop" ? " · SHOP COPY" : ""}</p>

      <div className="mt-1">
        <Row l={`Bill: ${r.billPrefix}${o.number}`} v={new Date(o.createdAt).toLocaleString("en-IN", { day: "2-digit", month: "short", year: "numeric", hour: "numeric", minute: "2-digit" })} />
        <p>
          {o.mode === "delivery" ? "Home delivery" : "Take away"} · {o.slot}
        </p>
        <p className="mt-1 font-bold">{o.customer.name}</p>
        {copy === "shop" && <p>{o.customer.phone}</p>}
        {o.mode === "delivery" && copy === "shop" && (
          <p>
            {o.customer.address}
            {o.customer.landmark ? ` (near ${o.customer.landmark})` : ""}
          </p>
        )}
        {o.notes && copy === "shop" && <p className="mt-1 font-bold">NOTE: {o.notes}</p>}
      </div>

      <div className={`mt-2 border-t pt-1 ${dash}`}>
        {copy === "shop" ? (
          <>
            <Lines items={meat} title="— COUNTER (CUT) —" />
            <Lines items={food} title="— KITCHEN —" />
          </>
        ) : (
          <Lines items={[...food, ...meat]} />
        )}
      </div>

      <div className={`mt-2 border-t pt-1 ${dash}`}>
        <Row l="Subtotal" v={inr(o.subtotal)} />
        {o.tax > 0 &&
          (r.gstSplit ? (
            <>
              <Row l={`CGST @${pct(rate / 2)}`} v={money(half)} />
              <Row l={`SGST @${pct(rate / 2)}`} v={money(half)} />
            </>
          ) : (
            <Row l={`GST @${pct(rate)}`} v={money(o.tax)} />
          ))}
        {o.packingFee > 0 && <Row l="Chilled packing" v={inr(o.packingFee)} />}
        {o.deliveryFee > 0 && <Row l="Delivery" v={inr(o.deliveryFee)} />}
        {o.discount > 0 && <Row l={`Discount${o.coupon ? ` (${o.coupon})` : ""}`} v={`-${inr(o.discount)}`} />}
        <div className={`mt-1 border-t pt-1 ${dash} ${size.big}`}>
          <Row l="TOTAL" v={inr(o.total)} bold />
        </div>
        {o.tax > 0 && (
          <p className="mt-1 text-[0.9em] opacity-80">
            GST on cooked food only{r.sacCode ? ` (SAC ${r.sacCode})` : ""}.{meat.length ? " Fresh meat: nil-rated." : ""}
          </p>
        )}
      </div>

      <p className={`mt-2 border-y py-1 text-center font-bold ${dash}`}>{pay}</p>
      {r.footer && <p className="mt-2 whitespace-pre-line text-center">{r.footer}</p>}
      <p className="mt-1 text-center text-[0.85em] opacity-60">Order #{o.number}</p>
    </div>
  );
}

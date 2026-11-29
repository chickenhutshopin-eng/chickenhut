import type { Metadata } from "next";
import OrderTracker from "@/components/shop/OrderTracker";

export const metadata: Metadata = { title: "Your order", robots: { index: false, follow: false } };

/** /order/:id?t=token — the customer's order: pay (if needed) and track. */
export default async function OrderPage({ params, searchParams }: { params: Promise<{ id: string }>; searchParams: Promise<{ t?: string | string[] }> }) {
  const { id } = await params;
  const { t } = await searchParams;
  return <OrderTracker id={id} token={typeof t === "string" ? t : ""} />;
}

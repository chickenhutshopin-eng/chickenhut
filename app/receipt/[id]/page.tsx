import type { Metadata } from "next";
import Link from "next/link";
import AutoPrint from "@/components/admin/AutoPrint";
import Receipt from "@/components/Receipt";
import { orderForCustomer, publicOrder } from "@/lib/server/orders";
import { store } from "@/lib/server/store";

export const dynamic = "force-dynamic";
export const metadata: Metadata = { title: "Receipt", robots: { index: false, follow: false } };

/** /receipt/:id?t=token — the customer's e-receipt (print or save as PDF). */
export default async function CustomerReceipt({ params, searchParams }: { params: Promise<{ id: string }>; searchParams: Promise<{ t?: string | string[] }> }) {
  const { id } = await params;
  const { t } = await searchParams;
  const [o, cat] = await Promise.all([orderForCustomer(id, typeof t === "string" ? t : ""), store().getCatalog()]);
  const ok = o && cat.settings.receipt.customerCopy && o.status !== "awaiting_payment";
  return (
    <div className="min-h-screen bg-page py-6 print:bg-white print:py-0">
      <style>{`@page { size: A4; margin: 12mm; }`}</style>
      {ok ? (
        <>
          <AutoPrint label="Download / print receipt" />
          <div className="mx-auto w-fit rounded-xl shadow-sm ring-1 ring-ink/10 print:shadow-none print:ring-0">
            <Receipt order={publicOrder(o)} settings={{ ...cat.settings, receipt: { ...cat.settings.receipt, paper: "80mm" } }} copy="customer" />
          </div>
          <p className="no-print mt-4 text-center text-sm">
            <Link href={`/order/${o.id}?t=${encodeURIComponent(o.token)}`} className="font-bold text-maroon">
              ← Back to your order
            </Link>
          </p>
        </>
      ) : (
        <p className="p-10 text-center text-sm text-muted">This receipt isn&apos;t available. Check the link from your order page.</p>
      )}
    </div>
  );
}

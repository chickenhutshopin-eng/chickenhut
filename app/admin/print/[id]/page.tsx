import { notFound, redirect } from "next/navigation";
import AutoPrint from "@/components/admin/AutoPrint";
import Receipt from "@/components/Receipt";
import { isAdmin } from "@/lib/server/auth";
import { publicOrder } from "@/lib/server/orders";
import { store } from "@/lib/server/store";

export const dynamic = "force-dynamic";

/** /admin/print/:id — shop copy of the order slip (paper size etc. from Settings → Receipt). */
export default async function PrintSlip({ params }: { params: Promise<{ id: string }> }) {
  if (!(await isAdmin())) redirect("/admin/login");
  const { id } = await params;
  const [o, cat] = await Promise.all([store().getOrder(id), store().getCatalog()]);
  if (!o) notFound();
  const paper = cat.settings.receipt.paper;
  return (
    <div className="min-h-screen bg-white py-4">
      <style>{`@page { size: ${paper === "A4" ? "A4" : `${paper} auto`}; margin: ${paper === "A4" ? "12mm" : "3mm"}; }`}</style>
      <AutoPrint auto={cat.settings.receipt.autoPrint} />
      <Receipt order={publicOrder(o)} settings={cat.settings} copy="shop" />
    </div>
  );
}

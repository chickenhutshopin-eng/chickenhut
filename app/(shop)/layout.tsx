import { CartBar, Footer, Header, MobileNav } from "@/components/shop/Chrome";
import { ShopProvider } from "@/components/shop/ShopProvider";
import { store } from "@/lib/server/store";

// Rates and availability change during the day — always render fresh.
export const dynamic = "force-dynamic";

export default async function ShopLayout({ children }: { children: React.ReactNode }) {
  const catalog = await store().getCatalog();
  return (
    <ShopProvider initial={catalog}>
      <Header />
      <main className="min-h-[60vh]">{children}</main>
      <Footer />
      <CartBar />
      <MobileNav />
    </ShopProvider>
  );
}

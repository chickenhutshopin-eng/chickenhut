import type { Metadata, Viewport } from "next";
import { Caveat, DM_Sans, Rokkitt, Young_Serif } from "next/font/google";
import "./globals.css";

const display = Rokkitt({ subsets: ["latin"], weight: ["500", "700", "800", "900"], variable: "--font-display", display: "swap" });
const body = DM_Sans({ subsets: ["latin"], variable: "--font-body", display: "swap" });
const serif = Young_Serif({ subsets: ["latin"], weight: "400", variable: "--font-serif", display: "swap" });
const script = Caveat({ subsets: ["latin"], variable: "--font-script", display: "swap" });

// Share previews (WhatsApp etc.) need the real public address. If the env var is
// missing or still says localhost on Vercel, fall back to Vercel's production domain.
const envSite = process.env.NEXT_PUBLIC_SITE_URL;
const vercelSite = process.env.VERCEL_PROJECT_PRODUCTION_URL ? `https://${process.env.VERCEL_PROJECT_PRODUCTION_URL}` : "";
const site = envSite && !(process.env.VERCEL && envSite.includes("localhost")) ? envSite : vercelSite || "http://localhost:3200";

export const metadata: Metadata = {
  metadataBase: new URL(site),
  title: { default: "Chicken Hut · Fresh chicken & mutton, tandoor & biryani", template: "%s · Chicken Hut" },
  description: "Fresh chicken and mutton cut to order, ready-to-cook marinated kebabs, and hot tandoori, curries and biryani. Order for home delivery or take away.",
  openGraph: { type: "website", locale: "en_IN", siteName: "Chicken Hut", title: "Chicken Hut · The Best Bite In Every Piece", description: "Raw · Marinated · Delicious. Order fresh meat and hot food online." },
  twitter: { card: "summary_large_image", title: "Chicken Hut · The Best Bite In Every Piece", description: "Raw · Marinated · Delicious. Order fresh meat and hot food online." },
};

export const viewport: Viewport = { themeColor: "#8A1C2B", width: "device-width", initialScale: 1, viewportFit: "cover" };

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en" className={`${display.variable} ${body.variable} ${serif.variable} ${script.variable}`}>
      <body className="min-h-screen bg-page font-sans text-ink antialiased">{children}</body>
    </html>
  );
}

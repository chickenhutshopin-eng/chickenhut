import Link from "next/link";
import { Wordmark } from "@/components/brand";

export default function NotFound() {
  return (
    <div className="flex min-h-screen flex-col items-center justify-center bg-maroon p-6 text-center text-cream">
      <Wordmark size="md" />
      <h1 className="mt-6 font-display text-4xl font-black uppercase">Page not found</h1>
      <p className="mt-2 text-sm opacity-80">That page has gone off the menu.</p>
      <Link href="/" className="mt-6 rounded-full bg-haldi px-6 py-3 text-sm font-bold text-maroon">
        Back to Chicken Hut
      </Link>
    </div>
  );
}

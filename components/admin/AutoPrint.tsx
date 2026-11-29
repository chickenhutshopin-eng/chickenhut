"use client";

import { useEffect } from "react";

/** A Print / Download button; with `auto`, opens the print dialog once loaded. */
export default function AutoPrint({ auto = false, label = "Print" }: { auto?: boolean; label?: string }) {
  useEffect(() => {
    if (!auto) return;
    const t = setTimeout(() => window.print(), 400);
    return () => clearTimeout(t);
  }, [auto]);
  return (
    <button onClick={() => window.print()} className="no-print mx-auto mb-3 block w-full max-w-[80mm] rounded-lg bg-black py-2.5 font-sans text-sm font-bold text-white">
      {label}
    </button>
  );
}

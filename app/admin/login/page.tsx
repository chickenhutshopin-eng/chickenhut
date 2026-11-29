"use client";

import { FormEvent, useState } from "react";
import { useRouter } from "next/navigation";
import { Loader2, Lock } from "lucide-react";
import { Wordmark } from "@/components/brand";

export default function AdminLogin() {
  const router = useRouter();
  const [password, setPassword] = useState("");
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);
  const submit = async (e: FormEvent) => {
    e.preventDefault();
    setBusy(true);
    setError("");
    try {
      const r = await fetch("/api/admin/login", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ password }) });
      const j = await r.json();
      if (j.ok) router.replace("/admin");
      else setError(j.error ?? "Couldn't sign in.");
    } catch {
      setError("No connection.");
    } finally {
      setBusy(false);
    }
  };
  return (
    <div className="flex min-h-screen items-center justify-center bg-maroon p-4">
      <form onSubmit={submit} className="w-full max-w-sm rounded-3xl bg-white p-7 shadow-2xl">
        <span className="text-maroon">
          <Wordmark size="sm" />
        </span>
        <h1 className="mt-5 font-display text-3xl font-black uppercase">Shop admin</h1>
        <p className="mt-1 text-sm text-muted">Orders, menu, rates and settings.</p>
        <label className="mt-6 block">
          <span className="mb-1 block text-xs font-bold text-muted">Password</span>
          <span className="flex items-center gap-2 rounded-xl bg-page px-3 ring-1 ring-ink/10 focus-within:ring-2 focus-within:ring-maroon">
            <Lock size={16} className="text-muted" />
            <input type="password" autoFocus required autoComplete="current-password" value={password} onChange={(e) => setPassword(e.target.value)} className="w-full bg-transparent py-3 outline-none" />
          </span>
        </label>
        {error && <p className="mt-3 text-sm font-semibold text-mirch">{error}</p>}
        <button disabled={busy} className="mt-5 flex w-full items-center justify-center gap-2 rounded-xl bg-maroon py-3.5 font-bold text-cream disabled:opacity-60">
          {busy && <Loader2 size={16} className="animate-spin" />} Sign in
        </button>
      </form>
    </div>
  );
}

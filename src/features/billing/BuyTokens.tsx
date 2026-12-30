import { useEffect, useState } from "react";
import { PACKS, buyPack } from "./service";

export default function BuyTokens({ balance, reason, onClose }: { balance: number | null; reason: string; onClose: () => void }) {
  const [busy, setBusy] = useState<string | null>(null);
  const [error, setError] = useState("");

  useEffect(() => {
    const esc = (e: KeyboardEvent) => e.key === "Escape" && onClose();
    window.addEventListener("keydown", esc);
    return () => window.removeEventListener("keydown", esc);
  }, [onClose]);

  async function buy(id: string) {
    setBusy(id);
    setError("");
    try {
      await buyPack(id);
    } catch (e) {
      setError((e as Error).message);
      setBusy(null);
    }
  }

  return (
    <div className="fixed inset-0 z-30 grid place-items-center bg-ink/40 p-4" onClick={onClose}>
      <div role="dialog" aria-modal="true" aria-labelledby="buy-title" onClick={(e) => e.stopPropagation()} className="max-h-full w-full max-w-[440px] overflow-auto rounded-3xl bg-dash-surface p-6 shadow-dash-card">
        <h2 id="buy-title" className="font-serif text-[26px] leading-tight">Buy tokens</h2>
        <p className="mb-4 mt-1 text-muted">{reason || "A short contract check costs 30 tokens and a question costs 5."}{balance !== null && ` You have ${balance}.`}</p>
        <div className="flex flex-col gap-2.5">
          {PACKS.map((p) => (
            <button key={p.id} autoFocus={p.id === "starter"} disabled={busy !== null} onClick={() => void buy(p.id)} className="flex items-center justify-between gap-3 rounded-2xl border border-line px-4 py-3 text-left transition hover:border-pen hover:bg-pen-soft disabled:opacity-60">
              <span><b className="block font-serif text-[18px] font-medium">{p.tokens} tokens</b><span className="text-[13px] text-muted">{p.name}</span></span>
              <span className="font-medium text-pen">{busy === p.id ? "Opening Paystack…" : `₦${p.naira.toLocaleString("en-NG")}`}</span>
            </button>
          ))}
        </div>
        {error && <p role="alert" className="mt-3 text-[13.5px] text-flag">{error}</p>}
        <p className="mt-4 text-[12.5px] text-muted">You pay on Paystack. Tokens don’t expire.</p>
        <button onClick={onClose} className="mt-3 w-full rounded-full border border-line py-2 text-[13px] font-medium text-muted transition hover:border-pen hover:text-pen">Close</button>
      </div>
    </div>
  );
}

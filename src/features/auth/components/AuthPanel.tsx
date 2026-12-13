const POINTS = ["What it says", "What's risky", "What to ask before you sign"];

/** The blue brand side of the sign-in / sign-up card. Hidden on small screens. */
export default function AuthPanel() {
  return (
    <aside
      aria-hidden="true"
      className="relative hidden overflow-hidden rounded-2xl bg-pen text-white lg:flex lg:flex-col lg:justify-between lg:p-10"
    >
      {/* Soft background glow + doodles */}
      <div className="pointer-events-none absolute inset-0 bg-[radial-gradient(420px_300px_at_85%_-5%,rgba(255,255,255,0.18),transparent_70%),radial-gradient(360px_280px_at_-10%_105%,rgba(255,224,102,0.16),transparent_70%)]" />
      <svg className="pointer-events-none absolute top-8 right-8 opacity-30" width="86" height="22" viewBox="0 0 86 22" fill="none" stroke="#fff" strokeWidth="2.2" strokeLinecap="round">
        <path d="M2 11c7-12 14 12 21 0s14 12 21 0 14 12 21 0 14 12 19 0" />
      </svg>
      <svg className="pointer-events-none absolute top-9 left-9 opacity-30" width="46" height="46" viewBox="0 0 46 46" fill="none" stroke="#fff" strokeWidth="2.2" strokeLinecap="round">
        <circle cx="23" cy="23" r="19" />
        <path d="M23 12v11l7 5" />
      </svg>

      {/* Illustration: a contract with one clause flagged */}
      <div className="relative flex flex-1 items-center py-10">
      <div className="relative mx-auto w-full max-w-[330px] pb-16">
        <div className="rounded-xl bg-white p-5 text-ink shadow-[0_30px_60px_-24px_rgba(8,16,70,0.6)]">
          <div className="mb-4 flex items-center justify-between">
            <span className="text-[0.8125rem] font-medium text-muted">Tenancy agreement</span>
            <span className="rounded-full bg-mark px-2.5 py-1 text-[0.6875rem] font-semibold">Ask for changes</span>
          </div>
          <div className="space-y-2.5">
            <i className="block h-2 w-full rounded-full bg-line" />
            <i className="block h-2 w-[88%] rounded-full bg-line" />
            <p className="py-1 font-serif text-[0.9375rem] leading-[1.6]">
              <span className="mr-1.5 font-sans text-[0.6875rem] font-medium text-muted">10.2</span>
              <span className="mark-sweep">The caution deposit is forfeited in full.</span>
            </p>
            <i className="block h-2 w-[94%] rounded-full bg-line" />
            <i className="block h-2 w-[62%] rounded-full bg-line" />
          </div>
        </div>

        <div className="note-in-a absolute right-[-10px] bottom-0 left-10 rounded-lg border-l-[3px] border-pen bg-white p-3.5 text-[0.8125rem] leading-snug font-medium text-pen shadow-[0_20px_40px_-18px_rgba(8,16,70,0.65)]">
          <strong className="font-semibold">Red flag.</strong> You'd lose the whole deposit for leaving early. Ask for a refund minus the landlord's actual loss.
        </div>
      </div>
      </div>

      <div className="relative">
        <h2 className="font-serif text-[1.75rem] leading-[1.15] font-medium tracking-tight text-balance">
          Don't sign it until you understand it.
        </h2>
        <ul className="mt-5 space-y-2.5 text-[0.9375rem] text-white/85">
          {POINTS.map((p) => (
            <li key={p} className="flex items-center gap-2.5">
              <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="#ffe066" strokeWidth="2.6" strokeLinecap="round" strokeLinejoin="round">
                <path d="M5 12.5l4.5 4.5L19 7.5" />
              </svg>
              {p}
            </li>
          ))}
        </ul>
      </div>
    </aside>
  );
}

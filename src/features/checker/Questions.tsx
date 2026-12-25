import { MAX_QUESTIONS, type Exchange } from "./service";

const SUGGESTED = ["What happens if I leave early?", "What money could I lose?", "What should I ask them to change?"];

export default function Questions({ items, asking, onAsk }: { items: Exchange[]; asking: string | null; onAsk: (question: string) => void }) {
  return (
    <section aria-live="polite" className="flex flex-col gap-3 break-words">
      <h2 className="text-[10.5px] font-semibold uppercase tracking-[.1em] text-pen">Ask about this contract</h2>

      {items.length === 0 && !asking && (
        <div className="flex flex-wrap gap-2">
          {SUGGESTED.map((q) => (
            <button key={q} onClick={() => onAsk(q)} className="rounded-full border border-line bg-dash-surface px-3.5 py-2 text-[13px] text-muted transition hover:border-pen hover:text-pen">
              {q}
            </button>
          ))}
        </div>
      )}

      {items.map((x, i) => (
        <div key={i} className="flex flex-col gap-3">
          <p className="max-w-[85%] self-end rounded-[20px] rounded-br-md bg-pen px-4 py-2.5 text-dash-on-pen">{x.question}</p>
          <div className="rounded-[20px] border border-line bg-dash-surface px-4 py-4 shadow-dash-card md:px-5">
            <p className="whitespace-pre-wrap">{x.answer}</p>
            {x.quotes.map((q) => (
              <blockquote key={q} className="mt-3 rounded-xl bg-dash-paper px-3.5 py-3 font-serif leading-[1.7]">“{q}”</blockquote>
            ))}
            {x.needs_lawyer && <p className="mt-3 text-[13px] font-medium text-flag">This depends on local law. Ask a lawyer before relying on it.</p>}
          </div>
        </div>
      ))}

      {asking && (
        <>
          <p className="max-w-[85%] self-end rounded-[20px] rounded-br-md bg-pen px-4 py-2.5 text-dash-on-pen">{asking}</p>
          <div role="status" aria-label="Looking through your contract" className="flex gap-1.5 py-2">
            {[0, 150, 300].map((d) => <i key={d} className="size-[7px] animate-bounce rounded-full bg-pen" style={{ animationDelay: `${d}ms` }} />)}
          </div>
        </>
      )}

      {items.length >= MAX_QUESTIONS && <p className="text-[13px] text-muted">That’s the {MAX_QUESTIONS}-question limit for this contract.</p>}
    </section>
  );
}

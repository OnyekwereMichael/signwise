import type { ReactNode } from "react";
import { DISCLAIMER, VERDICTS, type Analysis, type Severity, type Verdict } from "./service";

const BANNER: Record<Verdict, string> = {
  fair: "border-dash-ok bg-dash-ok-soft text-dash-ok",
  ask_for_changes: "border-mark bg-dash-mark-soft text-ink",
  get_a_lawyer: "border-flag bg-dash-flag-soft text-flag",
};
const EDGE: Record<Severity, string> = { high: "border-l-flag", medium: "border-l-mark", low: "border-l-pen" };
const TAG: Record<Severity, string> = {
  high: "bg-dash-flag-soft text-flag",
  medium: "bg-dash-mark-soft text-ink",
  low: "bg-pen-soft text-pen",
};
const card = "rounded-[20px] border border-line bg-dash-surface px-4 py-4 shadow-dash-card md:px-6 md:py-5";

function Section({ title, action, children }: { title: string; action?: ReactNode; children: ReactNode }) {
  return (
    <section>
      <div className="mb-2.5 flex items-center justify-between gap-3">
        <h2 className="text-[10.5px] font-semibold uppercase tracking-[.1em] text-pen">{title}</h2>
        {action}
      </div>
      {children}
    </section>
  );
}

const Bullets = ({ items }: { items: string[] }) => (
  <ul className={`${card} m-0 list-disc space-y-1.5 pl-9 md:pl-11`}>
    {items.map((s) => <li key={s}>{s}</li>)}
  </ul>
);

export default function Report({ title, analysis: a, onCopy, onDelete }: { title: string; analysis: Analysis; onCopy: (text: string) => void; onDelete: () => void }) {
  const dropped = a.dropped.red_flags + a.dropped.key_terms;
  return (
    <article className="flex flex-col gap-6 break-words">
      <div className={`rounded-[22px] border-[1.5px] px-5 py-5 ${BANNER[a.verdict]}`}>
        <div className="flex items-start justify-between gap-3">
          <p className="min-w-0 text-[12px] font-medium text-muted">{title} · {a.contract_type}</p>
          <button onClick={onDelete} className="shrink-0 rounded-full border border-line bg-dash-surface px-3 py-1 text-[12.5px] font-medium text-muted transition hover:border-flag hover:text-flag">Delete</button>
        </div>
        <h1 className="my-1 font-serif text-[clamp(28px,4vw,38px)] leading-tight">{VERDICTS[a.verdict]}</h1>
        <p className="text-ink">{a.verdict_reason}</p>
        <p className="mt-2 text-[12.5px] text-muted">Confidence: {a.confidence}. {DISCLAIMER}</p>
      </div>

      <Section title="Summary">
        <div className={`${card} space-y-1.5`}>{a.summary.map((s) => <p key={s}>{s}</p>)}</div>
      </Section>

      <Section title={`Red flags (${a.red_flags.length})`}>
        {a.red_flags.length === 0 && <p className={card}>No red flags found. Still read it yourself before signing.</p>}
        <div className="flex flex-col gap-3">
          {a.red_flags.map((f) => (
            <div key={f.title + f.quote} className={`${card} border-l-4 ${EDGE[f.severity]}`}>
              <div className="mb-3 flex flex-wrap items-center gap-2">
                <h3 className="font-serif text-lg font-medium">{f.title}</h3>
                <span className={`rounded-full px-2.5 py-0.5 text-[11px] font-semibold capitalize ${TAG[f.severity]}`}>{f.severity}</span>
              </div>
              <div className="grid gap-3 md:grid-cols-2">
                <blockquote className="rounded-xl bg-dash-paper px-3.5 py-3 font-serif leading-[1.7]">“{f.quote}”</blockquote>
                <p className="text-muted">{f.explanation}</p>
              </div>
            </div>
          ))}
        </div>
        {dropped > 0 && (
          <p className="mt-2 text-[12.5px] text-muted">
            {dropped} {dropped === 1 ? "point was" : "points were"} left out because the wording couldn’t be found in your document.
          </p>
        )}
      </Section>

      {a.key_terms.length > 0 && (
        <Section title="Key terms">
          <dl className={`${card} m-0 divide-y divide-line !py-1`}>
            {a.key_terms.map((t) => (
              <div key={t.label + t.quote} className="grid gap-1 py-3 md:grid-cols-[170px_1fr] md:gap-4">
                <dt className="font-semibold">{t.label}</dt>
                <dd className="m-0">
                  {t.value}
                  <span className="mt-1 block font-serif text-[13px] text-muted">“{t.quote}”</span>
                </dd>
              </div>
            ))}
          </dl>
        </Section>
      )}

      {a.not_mentioned.length > 0 && <Section title="Not mentioned in your document"><Bullets items={a.not_mentioned} /></Section>}

      {a.hard_words.length > 0 && (
        <Section title="Hard words">
          <dl className={`${card} m-0 space-y-2`}>
            {a.hard_words.map((w) => (
              <div key={w.term}><dt className="inline font-semibold">{w.term}: </dt><dd className="m-0 inline text-muted">{w.meaning}</dd></div>
            ))}
          </dl>
        </Section>
      )}

      {a.questions_to_ask.length > 0 && (
        <Section
          title="Questions to ask before you sign"
          action={
            <button onClick={() => onCopy(a.questions_to_ask.join("\n"))} className="rounded-full border border-line bg-dash-surface px-3 py-1 text-[12.5px] font-medium text-muted transition hover:border-pen hover:text-pen">
              Copy questions
            </button>
          }
        >
          <Bullets items={a.questions_to_ask} />
        </Section>
      )}

      <p className="border-t border-line pt-4 text-[12.5px] text-muted">{a.country_assumption} {DISCLAIMER}</p>
    </article>
  );
}

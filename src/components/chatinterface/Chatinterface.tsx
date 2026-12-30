import { useEffect, useRef, useState } from "react";
import UserMenu from "../../features/auth/components/UserMenu";
import { ACCEPT, TYPES_LABEL, readDocument } from "../../features/checker/files";
import Report from "../../features/checker/Report";
import Questions from "../../features/checker/Questions";
import BuyTokens from "../../features/billing/BuyTokens";
import { PAGE_READ_COST, checkCost, confirmPayment, getBalance, questionCost } from "../../features/billing/service";
import { MAX_QUESTIONS, MAX_QUESTION_CHARS, analyzeContract, askContract, deleteReport, listReports, reportAsText, type SavedReport } from "../../features/checker/service";

/* ───────── Types ───────── */
interface Run { title: string; text: string; error?: string } // the contract being checked, not saved yet
interface Draft { name: string; text: string; fromImage: boolean } // an uploaded file, waiting to be checked

const EXAMPLE = `TENANCY AGREEMENT (made-up example)

This agreement is made between Mr. A. Landlord ("the Landlord") and Ms. B. Tenant ("the Tenant") for a flat in Lagos.

1. Term. The tenancy runs for one year from 1 January.
2. Rent. The rent is N1,200,000 per year, payable in advance. The Landlord may increase the rent at any time by giving seven days' notice.
3. Deposit. The Tenant shall pay a caution deposit of N150,000. The caution deposit is forfeited in full if the Tenant leaves before the end of the term for any reason.
4. Repairs. The Tenant shall bear the cost of all repairs, including structural repairs and repairs to the roof.
5. Entry. The Landlord may enter the premises at any time without notice.`;

const words = (t: string) => t.trim().split(/\s+/).filter(Boolean).length;

/* ───────── Styles ───────── */
const pill = "inline-flex items-center gap-1.5 rounded-full border border-transparent px-3.5 py-2 text-[13px] font-medium text-dash-faint transition hover:bg-pen-soft hover:text-pen";
const navItem = "w-full rounded-xl px-2.5 py-2 text-left text-[13.5px] font-medium text-white/85 transition hover:bg-white/10 hover:text-white focus-visible:outline-white";
const pillLine = "inline-flex items-center rounded-full border border-line px-3.5 py-2 text-[13px] font-medium text-muted transition hover:border-pen hover:text-pen";
const pillSolid = "inline-flex items-center rounded-full bg-pen px-4 py-2 text-[13px] font-medium text-dash-on-pen shadow-[0_6px_16px_-6px_var(--color-pen)] transition hover:bg-pen-dark disabled:cursor-progress disabled:opacity-60";
const Icon = ({ d, s = 16 }: { d: string; s?: number }) => <svg width={s} height={s} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.9" strokeLinecap="round" strokeLinejoin="round"><path d={d} /></svg>;
const UP = "M12 16V4M6 10l6-6 6 6M5 20h14", CLIP = "M21 11l-8.5 8.5a5 5 0 01-7-7L14 4a3.5 3.5 0 015 5l-8.5 8.5a2 2 0 01-3-3L15 7";

/* ───────── Main ───────── */
export default function ChatInterface() {
  const [reports, setReports] = useState<SavedReport[]>([]);
  const [cur, setCur] = useState<string | null>(null); // null is the "new check" screen
  const [pending, setPending] = useState<Run | null>(null);
  const [balance, setBalance] = useState<number | null>(null);
  const [buying, setBuying] = useState<string | null>(null); // why the Buy tokens box is open
  const [draft, setDraft] = useState<Draft | null>(null);
  const [reading, setReading] = useState<string | null>(null); // name of the file being read
  const [input, setInput] = useState("");
  const [open, setOpen] = useState(false);
  const [drag, setDrag] = useState(false);
  const [busy, setBusy] = useState(false); // a contract is being checked
  const [toast, setToast] = useState("");
  const [asking, setAsking] = useState<{ id: string; question: string } | null>(null);
  const fileRef = useRef<HTMLInputElement>(null), scrollRef = useRef<HTMLDivElement>(null), depth = useRef(0);
  const report = reports.find((r) => r.id === cur);
  const asked = report?.qa.length ?? 0;
  const question = asking && asking.id === report?.id ? asking.question : null;

  useEffect(() => {
    listReports()
      // keep anything checked while the list was still loading
      .then((saved) => setReports((now) => [...now, ...saved.filter((s) => !now.some((r) => r.id === s.id))]))
      .catch((e: Error) => { setToast(e.message); setTimeout(() => setToast(""), 6000); });
  }, []);
  useEffect(() => {
    const say = (m: string) => { setToast(m); setTimeout(() => setToast(""), 6000); };
    const reference = new URLSearchParams(window.location.search).get("reference"); // back from Paystack
    if (!reference) return void getBalance().then(setBalance).catch(() => {});
    window.history.replaceState(null, "", window.location.pathname);
    confirmPayment(reference)
      .then((r) => { setBalance(r.balance); say(r.paid ? "Payment received. Your tokens are in." : "That payment didn’t go through."); })
      .catch((e: Error) => say(e.message));
  }, []);
  useEffect(() => { scrollRef.current?.scrollTo({ top: 0 }); }, [cur]);

  // keep the newest question or answer in view (not when just opening a saved report)
  const endRef = useRef<HTMLDivElement>(null), seen = useRef("");
  useEffect(() => {
    const now = `${cur}:${asked}:${question ?? ""}`;
    if (seen.current.startsWith(`${cur}:`) && seen.current !== now) endRef.current?.scrollIntoView({ behavior: "smooth", block: "end" });
    seen.current = now;
  }, [cur, asked, question]);

  const flash = (m: string, ms = 2200) => { setToast(m); setTimeout(() => setToast(""), ms); };
  const copy = async (t: string) => { try { await navigator.clipboard.writeText(t); flash("Copied"); } catch { flash("Copy failed"); } };

  const startCheck = () => {
    setCur(null); setDraft(null); setInput("");
    if (!busy) setPending(null);
  };
  const refreshBalance = () => void getBalance().then(setBalance).catch(() => {});
  /** True if the failure was an empty wallet, which opens the Buy tokens box. */
  const outOfTokens = (e: unknown) => {
    const short = (e as { code?: string }).code === "no_tokens";
    if (short) setBuying((e as Error).message);
    return short;
  };
  const copyReport = () => (report ? copy(reportAsText(report.title, report.analysis)) : flash("Open a report first"));

  async function run(title: string, text: string) {
    setBusy(true);
    setPending({ title, text });
    try {
      const saved = await analyzeContract(text, title);
      setReports((all) => [{ ...saved, title, chars: text.length, qa: [] }, ...all]);
      setPending(null);
      setCur((now) => now ?? saved.id); // don't pull someone away from a report they opened meanwhile
    } catch (e) { outOfTokens(e); setPending({ title, text, error: (e as Error).message }); }
    finally { setBusy(false); refreshBalance(); }
  }

  async function ask(text: string) {
    const q = text.trim();
    if (!q || !report) return;
    if (asking) return flash("Still answering the last question");
    if (asked >= MAX_QUESTIONS) return flash(`You’ve used all ${MAX_QUESTIONS} questions for this contract`);
    if (q.length > MAX_QUESTION_CHARS) return flash("That’s long for a question. To check another contract, press New check.", 5000);
    const { id } = report;
    setAsking({ id, question: q }); setInput("");
    try {
      const reply = await askContract(id, q);
      setReports((all) => all.map((r) => (r.id === id ? { ...r, qa: [...r.qa, reply] } : r)));
    } catch (e) { if (!outOfTokens(e)) flash((e as Error).message, 6000); setInput(q); }
    finally { setAsking(null); refreshBalance(); }
  }

  async function remove(target: SavedReport) {
    if (!window.confirm(`Delete “${target.title}”? The report, your questions and the contract text are removed for good.`)) return;
    try {
      await deleteReport(target.id);
      setReports((all) => all.filter((r) => r.id !== target.id));
      setCur(null);
      flash("Deleted");
    } catch (e) { flash((e as Error).message, 6000); }
  }

  async function addFiles(list: File[]) {
    const f = list[0];
    if (!f) return;
    if (reading) return flash("Still reading the last one");
    setOpen(false); setReading(f.name); setDraft(null);
    try {
      setDraft({ name: f.name, ...(await readDocument(f)) });
      if (list.length > 1) flash("One contract at a time. Took the first.");
    } catch (e) { if (!outOfTokens(e)) flash((e as Error).message, 6000); }
    finally { setReading(null); refreshBalance(); }
  }

  function start(title: string, text: string) {
    if (busy) return flash("Still reading the last one");
    setCur(null); setDraft(null); setInput("");
    void run(title, text);
  }

  function submit(e: React.FormEvent) {
    e.preventDefault();
    const text = input.trim();
    if (report) return void ask(text); // under a report, the box asks questions
    if (text) start(text.split("\n")[0].slice(0, 32), text);
  }

  return (
    <div data-theme="light" className="dash h-dvh bg-dash-backdrop text-[15px] leading-[1.55] text-ink antialiased">
      <div className="relative grid h-full grid-rows-[minmax(0,1fr)] overflow-hidden bg-[radial-gradient(1200px_400px_at_50%_-10%,var(--color-pen-soft),transparent_70%)] bg-dash-surface">
        <div className="grid min-h-0 grid-rows-[auto_minmax(0,1fr)] md:grid-cols-[240px_minmax(0,1fr)]">
          {/* Sidebar */}
          <aside className={`md:row-span-2 fixed inset-y-0 left-0 z-10 flex min-h-0 w-[72%] flex-col bg-pen p-4 pt-5 text-white shadow-dash-card transition-transform md:static md:w-auto md:translate-x-0 md:py-[18px] md:pl-[22px] md:pr-4 md:shadow-none ${open ? "translate-x-0" : "-translate-x-full"}`}>
            <div className="mb-5 flex items-center gap-2.5 px-2.5 font-serif text-[22px] font-medium tracking-tight">
              <i className="size-[9px] rounded-full bg-white shadow-[0_0_0_4px_rgba(255,255,255,0.2)]" />Signwise
            </div>
            <nav className="mb-4 flex flex-col gap-0.5 border-b border-white/20 pb-4 md:hidden">
              <button className={navItem} onClick={() => { setOpen(false); startCheck(); }}>New check</button>
              <button className={navItem} onClick={() => { setOpen(false); startCheck(); setInput(EXAMPLE); }}>Example</button>
              <button className={navItem} onClick={() => { setOpen(false); void copyReport(); }}>Copy report</button>
            </nav>
            <div className="min-h-0 flex-1 overflow-auto">
              <h6 className="mb-2 text-[10.5px] font-semibold uppercase tracking-[.1em] text-white/70">Your checks</h6>
              {[{ id: null as string | null, title: pending?.title ?? "New check" }, ...reports].map((r) => (
                <button key={r.id ?? "new"} onClick={() => { setCur(r.id); setDraft(null); setOpen(false); }} className={`block w-full truncate rounded-xl px-2.5 py-2 text-left text-[13.5px] transition focus-visible:outline-white ${r.id === (report?.id ?? null) ? "bg-white font-medium text-pen shadow-sm" : "text-white/85 hover:bg-white/10 hover:text-white"}`}>{r.title}</button>
              ))}
            </div>
            <div className="mt-3 flex items-center justify-between gap-2 px-2.5">
              <span className="text-[13px] text-white/85">{balance === null ? "Tokens" : `${balance} tokens`}</span>
              <button onClick={() => { setOpen(false); setBuying(""); }} className="rounded-full bg-white px-3 py-1.5 text-[12.5px] font-medium text-pen focus-visible:outline-white">Buy tokens</button>
            </div>
            <UserMenu />
          </aside>

          {/* Nav bar */}
          <header className="flex items-center justify-between gap-3 px-3 py-3 md:col-start-2 md:row-start-1 md:px-6">
            <div className="flex items-center gap-2.5 font-serif text-[22px] font-medium tracking-tight md:hidden">
              <button className={pillLine} onClick={() => setOpen((o) => !o)}>Menu</button>
              <i className="size-[9px] rounded-full bg-pen shadow-[0_0_0_4px_var(--color-pen-soft)]" />Signwise
            </div>
            <nav className="hidden gap-0.5 md:flex">
              <button className={pill} onClick={startCheck}>New check</button>
              <button className={pill} onClick={() => { startCheck(); setInput(EXAMPLE); }}>Example</button>
              <button className={pill} onClick={() => void copyReport()}>Copy report</button>
            </nav>
            <button onClick={() => fileRef.current?.click()} className="inline-flex items-center gap-1.5 rounded-full border border-pen bg-pen-soft px-3.5 py-2 text-[13px] font-medium text-pen transition hover:bg-dash-surface"><Icon d={UP} s={15} />Upload document</button>
          </header>

          {/* Main */}
          <main className="relative grid min-h-0 grid-rows-[1fr_auto] border-t border-line bg-pen-soft/30"
            onDragEnter={(e) => { e.preventDefault(); depth.current++; setDrag(true); }} onDragOver={(e) => e.preventDefault()}
            onDragLeave={() => { if (--depth.current <= 0) { depth.current = 0; setDrag(false); } }}
            onDrop={(e) => { e.preventDefault(); depth.current = 0; setDrag(false); addFiles([...e.dataTransfer.files]); }}>
            {drag && <div className="absolute inset-2 z-10 grid place-items-center rounded-3xl border-2 border-dashed border-pen bg-pen-soft font-serif text-[22px] text-pen">Drop your contract here</div>}
            <div ref={scrollRef} className="overflow-auto px-3.5 pb-7 pt-3.5 md:px-6">
              <div className="mx-auto flex max-w-[980px] flex-col gap-[26px]">
                {reading ? (
                  <div role="status" className="pt-[12vh] text-center">
                    <div className="mb-4 flex justify-center gap-1.5">{[0, 150, 300].map((d) => <i key={d} className="size-[9px] animate-bounce rounded-full bg-pen" style={{ animationDelay: `${d}ms` }} />)}</div>
                    <h1 className="mb-2 font-serif text-[28px]">Reading your file…</h1>
                    <p className="break-words text-muted">{reading}. Photos and scans can take a minute.</p>
                  </div>
                ) : draft ? (
                  <div>
                    <h1 className="mb-1 font-serif text-[28px]">Check the text</h1>
                    <p className="mb-3 break-words text-muted">
                      {draft.name} · {words(draft.text)} words. {draft.fromImage ? "This was read from a picture, so compare names, amounts and dates with your paper and fix any mistakes." : "Make sure nothing is missing or jumbled."} Wrong text means wrong flags.
                    </p>
                    <textarea aria-label="Extracted contract text" value={draft.text} onChange={(e) => setDraft({ ...draft, text: e.target.value })} className="h-[46vh] w-full resize-y rounded-[20px] border border-field bg-dash-surface px-4 py-3.5 font-serif text-[15px] leading-[1.7] text-ink outline-none focus:border-pen" />
                    <div className="mt-3 flex gap-2">
                      <button className={pillSolid} disabled={busy} onClick={() => start(draft.name, draft.text.trim())}>Check contract · {checkCost(draft.text.trim().length)} tokens</button>
                      <button className={pillLine} onClick={() => setDraft(null)}>Cancel</button>
                    </div>
                  </div>
                ) : report ? (
                  <>
                    <Report title={report.title} analysis={report.analysis} onCopy={copy} onDelete={() => void remove(report)} />
                    <Questions items={report.qa} asking={question} onAsk={(q) => void ask(q)} />
                    <div ref={endRef} />
                  </>
                ) : busy ? (
                  <div role="status" className="pt-[12vh] text-center">
                    <div className="mb-4 flex justify-center gap-1.5">{[0, 150, 300].map((d) => <i key={d} className="size-[9px] animate-bounce rounded-full bg-pen" style={{ animationDelay: `${d}ms` }} />)}</div>
                    <h1 className="mb-2 font-serif text-[28px]">Reading your contract…</h1>
                    <p className="text-muted">This usually takes under a minute. Keep this page open.</p>
                  </div>
                ) : pending ? (
                  <div className="mx-auto mt-[8vh] max-w-[480px] rounded-[20px] border border-line bg-dash-surface px-6 py-6 text-center shadow-dash-card">
                    <h1 className="mb-2 font-serif text-[24px]">{pending.title}</h1>
                    <p role="alert" className="mb-4 text-muted">{pending.error}</p>
                    <button className={pillSolid} onClick={() => void run(pending.title, pending.text)}>Try again</button>
                  </div>
                ) : (
                  <div className="pt-[5vh] text-center">
                    <h1 className="mb-3.5 font-serif text-[clamp(34px,5vw,54px)] font-normal leading-[1.08] tracking-tight">Don’t sign it until you <em className="bg-[linear-gradient(transparent_62%,var(--color-mark)_62%_92%,transparent_92%)] px-[.08em]">understand</em> it.</h1>
                    <p className="mx-auto mb-6 max-w-[470px] text-muted">Upload or paste your contract. You’ll get the red flags with the clause beside each, and what to ask before you sign.</p>
                    <button onClick={() => fileRef.current?.click()} className="mx-auto mb-4 block w-full max-w-[560px] rounded-3xl border-[1.5px] border-dashed border-pen bg-pen-soft px-5 py-[30px] transition hover:-translate-y-0.5 hover:shadow-dash-card">
                      <span className="inline-grid size-10 place-items-center rounded-[14px] bg-dash-surface text-pen shadow-dash-card"><Icon d={UP} s={19} /></span>
                      <b className="mt-1.5 block font-serif text-lg font-medium text-pen">Drop your contract here</b>
                      <span className="text-[13px] text-muted">or tap to browse · {TYPES_LABEL}</span>
                      <span className="block text-[12px] text-muted">Photos and scans cost {PAGE_READ_COST} tokens a page to read</span></button>
                    <button className={pillLine} onClick={() => setInput(EXAMPLE)}>Try an example</button>
                  </div>
                )}
              </div>
            </div>

            {!draft && !reading && <form onSubmit={submit} className="px-3 pb-3 md:px-6 md:pb-5">
              <div className="mx-auto max-w-[760px]">
                <div className="flex items-end gap-1.5 rounded-[28px] border border-field bg-dash-surface p-2 shadow-dash-card transition focus-within:border-pen focus-within:shadow-[0_0_0_4px_var(--color-pen-soft)]">
                  <button type="button" title="Attach document" onClick={() => fileRef.current?.click()} className="grid size-[38px] place-items-center rounded-full text-muted transition hover:bg-pen-soft hover:text-pen"><Icon d={CLIP} s={19} /></button>
                  <textarea rows={1} value={input} onChange={(e) => setInput(e.target.value)} ref={(el) => { if (el) { el.style.height = "auto"; el.style.height = `${el.scrollHeight}px`; } }}
                    onKeyDown={(e) => { if (e.key === "Enter" && !e.shiftKey) { e.preventDefault(); e.currentTarget.form?.requestSubmit(); } }}
                    aria-label={report ? "Your question" : "Contract text"} placeholder={report ? "Ask about this contract" : "Paste your contract, or attach a file"}
                    className="max-h-[180px] flex-1 resize-none self-center bg-transparent py-2 text-[15px] leading-normal text-ink outline-none placeholder:text-dash-faint" />
                  <button type="submit" disabled={report ? Boolean(asking) : busy} className={pillSolid}>{report ? "Ask" : "Check contract"}</button>
                </div>
                <p className="mt-2 text-center text-[11.5px] text-dash-faint">{report
                  ? `Each question costs ${questionCost(report.chars)} tokens · Answers come only from this contract and aren’t legal advice`
                  : `${input.trim() ? `This check costs ${checkCost(input.trim().length)} tokens` : "PDF, Word, photo or text"} · Your contract is sent to OpenAI to be read and analysed`}</p>
              </div>
            </form>}
          </main>
        </div>
      </div>
      {buying !== null && <BuyTokens balance={balance} reason={buying} onClose={() => setBuying(null)} />}
      <input ref={fileRef} type="file" hidden accept={ACCEPT} onChange={(e) => { addFiles([...(e.target.files ?? [])]); e.target.value = ""; }} />
      <div className={`pointer-events-none fixed bottom-7 left-1/2 z-20 -translate-x-1/2 rounded-full bg-ink px-4 py-2 text-[13px] text-page transition-opacity ${toast ? "opacity-100" : "opacity-0"}`}>{toast}</div>
    </div>
  );
}
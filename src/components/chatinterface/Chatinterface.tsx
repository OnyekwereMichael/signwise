"use client";
// npm i mammoth   (reads .docx in the browser)
import { useEffect, useRef, useState } from "react";
import { useAuth } from "../../features/auth/hooks/useAuth";
import UserMenu from "../../features/auth/components/UserMenu";

/* ───────── Types ───────── */
type Kind = "mark" | "flag" | "pen";
type Msg =
  | { role: "u"; text: string; file?: string }
  | { role: "b"; kind: "annot"; text: string; name?: string }
  | { role: "b"; kind: "tight" | "stats"; text: string }
  | { role: "b"; kind: "help" }
  | { role: "b"; kind: "note"; body: string };
interface Chat { id: string; title: string; msgs: Msg[] }
interface Doc { name: string; words: number; text: string }

/* ───────── Annotation engine (rule-based; swap for a real model call) ───────── */
const EXAMPLE = "At the end of the day, we really need to leverage our synergy in order to move the needle. The report was written by the the team due to the fact that a lot of customers were confused, and it is basically a game changer that has been reviewed by everyone before the launch date was finally decided upon by management.";
const SUB: Record<string, string> = { "in order to": "to", "due to the fact that": "because", "a lot of": "many", "at this point in time": "now", "in the event that": "if", "for the purpose of": "for" };
const RULES: { re: RegExp; kind: Kind; note: (m: string) => string }[] = [
  { re: /\b(very|really|just|quite|basically|actually|literally|somewhat|simply|totally)\b/gi, kind: "mark", note: (m) => `Intensifier “${m}”. Cut it or choose a stronger word.` },
  { re: /\b(perhaps|maybe|sort of|kind of|I think|I guess)\b/gi, kind: "mark", note: (m) => `Hedge “${m}”. Commit to the claim if you can back it.` },
  { re: /\b(at the end of the day|think outside the box|low[- ]hanging fruit|game[- ]changer|in today['’]s world|synergy|leverage|circle back|move the needle)\b/gi, kind: "flag", note: (m) => `Cliché “${m}”. Say the plain thing.` },
  { re: /\b(\w+)\s+\1\b/gi, kind: "flag", note: (m) => `Repeated word: “${m}”.` },
  { re: /\b(in order to|due to the fact that|a lot of|at this point in time|in the event that|for the purpose of)\b/gi, kind: "mark", note: (m) => `Wordy. “${m}” → “${SUB[m.toLowerCase()]}”.` },
  { re: /\b(?:was|were|is|are|been|being|be)\s+\w+ed\b/gi, kind: "pen", note: (m) => `Possible passive: “${m}”. Who is doing the acting?` },
];
type Seg = string | { kind: Kind; n: number; text: string };
function annotate(full: string) {
  const t = full.slice(0, 20000);
  const hits: { s: number; e: number; kind: Kind; note: string }[] = [];
  RULES.forEach((r) => { for (const m of t.matchAll(r.re)) hits.push({ s: m.index!, e: m.index! + m[0].length, kind: r.kind, note: r.note(m[0]) }); });
  hits.sort((a, b) => a.s - b.s || b.e - a.e);
  const keep: typeof hits = []; let end = 0;
  hits.forEach((h) => { if (h.s >= end) { keep.push(h); end = h.e; } });
  const segs: Seg[] = []; let p = 0;
  keep.forEach((h, n) => { segs.push(t.slice(p, h.s), { kind: h.kind, n, text: t.slice(h.s, h.e) }); p = h.e; });
  segs.push(t.slice(p));
  const notes = keep.map((h) => ({ kind: h.kind, text: h.note }));
  (t.match(/[^.!?\n]+[.!?]*/g) ?? []).forEach((s) => {
    const w = s.trim().split(/\s+/);
    if (w.length > 30) notes.push({ kind: "pen", text: `Long sentence (${w.length} words) beginning “${w.slice(0, 5).join(" ")}…”. Consider splitting it.` });
  });
  return { segs, notes, marks: keep.length, truncated: full.length > 20000 };
}
const tighten = (t: string) => {
  let o = t; Object.keys(SUB).forEach((k) => (o = o.replace(new RegExp(`\\b${k}\\b`, "gi"), SUB[k])));
  return o.replace(/\b(very|really|just|quite|basically|actually|literally|simply|totally)\s+/gi, "").replace(/\b(\w+)\s+\1\b/gi, "$1").replace(/[ \t]{2,}/g, " ");
};
function stats(t: string) {
  const w = t.trim().split(/\s+/).filter(Boolean), s = (t.match(/[^.!?\n]+[.!?]*/g) ?? []).filter((x) => x.trim()).length || 1;
  const syl = w.reduce((a, x) => a + (x.toLowerCase().replace(/[^a-z]/g, "").match(/[aeiouy]+/g)?.length ?? 1), 0);
  return { w: w.length, s, avg: Math.round(w.length / s), min: Math.max(1, Math.round(w.length / 230)), g: Math.max(0, 0.39 * (w.length / s) + 11.8 * (syl / Math.max(1, w.length)) - 15.59).toFixed(1) };
}
async function readFile(f: File): Promise<string> {
  const n = f.name.toLowerCase(); let t = "";
  if (n.endsWith(".docx")) { const mammoth = await import("mammoth"); t = (await mammoth.extractRawText({ arrayBuffer: await f.arrayBuffer() })).value; }
  else if (/\.(txt|md|markdown|csv|html?)$/.test(n)) {
    t = await f.text();
    if (/\.html?$/.test(n)) t = t.replace(/<(script|style)[\s\S]*?<\/\1>/gi, "").replace(/<[^>]+>/g, " ").replace(/[ \t]+/g, " ");
  } else throw new Error("unsupported");
  if (!t.trim()) throw new Error("empty");
  return t.trim();
}
const words = (t: string) => t.trim().split(/\s+/).filter(Boolean).length;
const lastSource = (msgs: Msg[]) => [...msgs].reverse().find((m): m is Extract<Msg, { role: "u" }> => m.role === "u" && words(m.text) >= 6 && !m.text.startsWith("/"))?.text;

function reply(text: string, name: string | undefined, msgs: Msg[]): Msg {
  const cmd = text.trim().toLowerCase();
  if (cmd === "/help") return { role: "b", kind: "help" };
  if (cmd === "/tighten" || cmd === "/stats") {
    const src = lastSource(msgs);
    if (!src) return { role: "b", kind: "note", body: "Paste a passage or attach a document first." };
    return { role: "b", kind: cmd === "/stats" ? "stats" : "tight", text: src };
  }
  if (words(text) < 6) return { role: "b", kind: "note", body: "That’s a little short to mark up. Paste a few sentences, attach a document, or type /help." };
  return { role: "b", kind: "annot", text, name };
}

/* ───────── Styles ───────── */
const pill = "inline-flex items-center gap-1.5 rounded-full border border-transparent px-3.5 py-2 text-[13px] font-medium text-dash-faint transition hover:bg-pen-soft hover:text-pen";
const pillLine = "inline-flex items-center rounded-full border border-line px-3.5 py-2 text-[13px] font-medium text-muted transition hover:border-pen hover:text-pen";
const pillSolid = "inline-flex items-center rounded-full bg-pen px-4 py-2 text-[13px] font-medium text-dash-on-pen shadow-[0_6px_16px_-6px_var(--color-pen)] transition hover:bg-pen-dark";
const eyebrow = "text-[10.5px] font-semibold uppercase tracking-[.1em] text-pen";
const HL: Record<Kind, string> = {
  mark: "bg-[linear-gradient(transparent_20%,var(--color-mark)_20%)]",
  flag: "underline decoration-wavy decoration-flag underline-offset-4",
  pen: "shadow-[inset_0_-2px_var(--color-pen)]",
};
const chipCls = "rounded-full border border-line px-3 py-0.5 text-xs text-muted";
const Icon = ({ d, s = 16 }: { d: string; s?: number }) => <svg width={s} height={s} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.9" strokeLinecap="round" strokeLinejoin="round"><path d={d} /></svg>;
const UP = "M12 16V4M6 10l6-6 6 6M5 20h14", CLIP = "M21 11l-8.5 8.5a5 5 0 01-7-7L14 4a3.5 3.5 0 015 5l-8.5 8.5a2 2 0 01-3-3L15 7";

/* ───────── Message views ───────── */
function StatChips({ text }: { text: string }) {
  const x = stats(text);
  return <div className="flex flex-wrap gap-1.5">{[`${x.w} words`, `${x.s} sentences`, `${x.avg} words/sentence`, `~${x.min} min read`, `Grade ${x.g}`].map((c) => <span key={c} className={chipCls}>{c}</span>)}</div>;
}

function Annotated({ text, name, onTighten, onCopy }: { text: string; name?: string; onTighten: () => void; onCopy: (t: string) => void }) {
  const { segs, notes, marks, truncated } = annotate(text);
  const [active, setActive] = useState<number | null>(null);
  return (
    <div className="grid gap-4 min-[900px]:grid-cols-[minmax(0,1fr)_270px]">
      <div className="rounded-[22px] border border-line bg-dash-paper px-5 py-5 shadow-dash-card md:px-7 md:py-6">
        <p className={`${eyebrow} mb-2.5`}>{name ? `${name} · ` : ""}{marks} marks{truncated ? " · first 20,000 characters" : ""}</p>
        <div className="whitespace-pre-wrap break-words font-serif text-[18px] leading-[1.85]">
          {segs.map((s, i) => typeof s === "string" ? s : (
            <span key={i} onClick={() => setActive(s.n)} className={`cursor-pointer rounded-[3px] transition ${HL[s.kind]} ${active === s.n ? "outline outline-2 outline-pen" : ""}`}>
              {s.text}<sup className="ml-0.5 text-[10px] font-semibold text-pen">{s.n + 1}</sup>
            </span>
          ))}
        </div>
      </div>
      <div className="flex flex-col gap-3 min-[900px]:sticky min-[900px]:top-0 min-[900px]:self-start">
        <div><p className={`${eyebrow} mb-2.5`}>Margin notes</p>
          {notes.length ? <ol className="m-0 list-none p-0">{notes.map((n, i) => (
            <li key={i}><button onClick={() => setActive(i)} className={`grid w-full grid-cols-[24px_1fr] gap-1.5 rounded-xl border-l-2 px-2.5 py-2 text-left text-[13px] transition hover:bg-pen-soft ${active === i ? "border-pen bg-pen-soft text-ink" : "border-transparent text-muted"}`}>
              <b className={`font-semibold ${n.kind === "flag" ? "text-flag" : "text-pen"}`}>{i + 1}</b><span>{n.text}</span></button></li>))}</ol>
            : <p className="text-[13px] text-muted">Clean read. Nothing to flag.</p>}
        </div>
        <StatChips text={text} />
        <div className="flex flex-wrap gap-2"><button className={pillSolid} onClick={onTighten}>Tighten it</button><button className={pillLine} onClick={() => onCopy(text)}>Copy text</button></div>
      </div>
    </div>
  );
}

function BotMessage({ m, onTighten, onCopy }: { m: Extract<Msg, { role: "b" }>; onTighten: () => void; onCopy: (t: string) => void }) {
  const box = "rounded-[20px] border border-line bg-dash-paper px-[18px] py-4";
  if (m.kind === "annot") return <Annotated text={m.text} name={m.name} onTighten={onTighten} onCopy={onCopy} />;
  if (m.kind === "note") return <div className={box}>{m.body}</div>;
  if (m.kind === "stats") return <div className={box}><p className={`${eyebrow} mb-2.5`}>Readability</p><StatChips text={m.text} /></div>;
  if (m.kind === "tight") { const o = tighten(m.text); return (
    <div className={box}><p className={`${eyebrow} mb-2.5`}>Tightened draft · {words(m.text)} → {words(o)} words</p>
      <div className="whitespace-pre-wrap font-serif text-[18px] leading-[1.85]">{o}</div>
      <div className="mt-3.5"><button className={pillSolid} onClick={() => onCopy(o)}>Copy text</button></div></div>); }
  return (
    <div className={box}><p className={`${eyebrow} mb-2.5`}>Commands</p>
      <div className="whitespace-pre-wrap font-serif text-base leading-[1.8]">{"/tighten  trims your last text\n/stats  readability numbers\n/help  this list\n/new  start a fresh chat\n\nPaste text or attach a document. Highlights mark filler, wavy flags mark clichés and repeats, blue rules mark passive voice."}</div></div>
  );
}

/* ───────── Main ───────── */
const newChat = (): Chat => ({ id: `c${Date.now()}${Math.random()}`, title: "New chat", msgs: [] });

export default function ChatInterface() {
  const { user } = useAuth();
  const storeKey = `signwise-chat:${user?.id ?? "guest"}`; // per-account, so people sharing a browser never see each other's chats
  const [chats, setChats] = useState<Chat[]>(() => [newChat()]);
  const [cur, setCur] = useState(chats[0].id);
  const [docs, setDocs] = useState<Doc[]>([]);
  const [pending, setPending] = useState<Doc[]>([]);
  const [input, setInput] = useState("");
  const [open, setOpen] = useState(false);
  const [drag, setDrag] = useState(false);
  const [thinking, setThinking] = useState(false);
  const [toast, setToast] = useState("");
  const [loaded, setLoaded] = useState(false);
  const fileRef = useRef<HTMLInputElement>(null), scrollRef = useRef<HTMLDivElement>(null), depth = useRef(0);
  const chat = chats.find((c) => c.id === cur) ?? chats[0];

  useEffect(() => { try { const s = JSON.parse(localStorage.getItem(storeKey) ?? ""); if (s.chats?.length) { setChats(s.chats); setCur(s.cur); setDocs(s.docs ?? []); } } catch {} setLoaded(true); }, [storeKey]);
  useEffect(() => { if (loaded) try { localStorage.setItem(storeKey, JSON.stringify({ chats, cur, docs })); } catch {} }, [chats, cur, docs, loaded, storeKey]);
  useEffect(() => { scrollRef.current?.scrollTo({ top: 1e9, behavior: "smooth" }); }, [chat.msgs.length, thinking]);

  const flash = (m: string) => { setToast(m); setTimeout(() => setToast(""), 1800); };
  const copy = async (t: string) => { try { await navigator.clipboard.writeText(t); flash("Copied"); } catch { flash("Copy failed"); } };

  function send(text: string, file?: string) {
    text = text.trim(); if (!text) return;
    const id = chat.id, before = chat.msgs;
    if (text.toLowerCase() === "/new") { const c = newChat(); setChats((a) => [c, ...a]); setCur(c.id); return; }
    setChats((all) => all.map((c) => c.id !== id ? c : { ...c, title: c.title === "New chat" && !text.startsWith("/") ? (file ?? text).slice(0, 32) : c.title, msgs: [...c.msgs, { role: "u", text, file }] }));
    setThinking(true);
    setTimeout(() => { setChats((all) => all.map((c) => c.id === id ? { ...c, msgs: [...c.msgs, reply(text, file, before)] } : c)); setThinking(false); }, 550);
  }

  async function addFiles(list: File[]) {
    for (const f of list) {
      try { const text = await readFile(f); const d = { name: f.name, words: words(text), text: text.slice(0, 60000) }; setPending((p) => [...p, d]); setDocs((a) => [d, ...a.filter((x) => x.name !== d.name)].slice(0, 12)); }
      catch { flash(`Couldn’t read ${f.name}. Try .docx, .txt, .md, .csv or .html`); }
    }
  }

  function submit(e: React.FormEvent) {
    e.preventDefault();
    const files = pending; setPending([]);
    files.forEach((p) => send(p.text, p.name)); if (input.trim()) send(input);
    setInput("");
  }

  return (
    <div className="dash h-dvh bg-dash-backdrop text-[15px] leading-[1.55] text-ink antialiased">
      <div className="relative grid h-full grid-rows-[auto_1fr] overflow-hidden border border-line bg-[radial-gradient(1200px_400px_at_50%_-10%,var(--color-pen-soft),transparent_70%)] bg-dash-surface shadow-dash-card">
        {/* Header */}
        <header className="grid grid-cols-[auto_1fr] items-center gap-3 px-3 py-3 md:grid-cols-[1fr_auto_1fr] md:px-[22px] md:py-3.5">
          <div className="flex items-center gap-2.5 font-serif text-[22px] font-medium tracking-tight">
            <button className={`${pillLine} md:hidden`} onClick={() => setOpen((o) => !o)}>Menu</button>
            <i className="size-[9px] rounded-full bg-pen shadow-[0_0_0_4px_var(--color-pen-soft)]" />Signwise
          </div>
          <nav className="hidden gap-0.5 md:flex">
            <button className={pill} onClick={() => { const c = newChat(); setChats((a) => [c, ...a]); setCur(c.id); }}>New chat</button>
            <button className={pill} onClick={() => send(EXAMPLE)}>Example</button>
            <button className={pill} onClick={() => copy(chat.msgs.map((m) => m.role === "u" ? `You: ${m.file ?? m.text}` : "Signwise: " + ("text" in m ? m.text : "body" in m ? m.body : m.kind)).join("\n\n"))}>Copy chat</button>
            <button className={pill} onClick={() => send("/help")}>Commands</button>
          </nav>
          <div className="flex items-center gap-2 justify-self-end"><UserMenu /><button onClick={() => fileRef.current?.click()} className="inline-flex items-center gap-1.5 rounded-full border border-pen bg-pen-soft px-3.5 py-2 text-[13px] font-medium text-pen transition hover:bg-dash-surface"><Icon d={UP} s={15} />Upload document</button></div>
        </header>

        <div className="grid min-h-0 md:grid-cols-[240px_1fr]">
          {/* Sidebar */}
          <aside className={`fixed inset-y-0 left-0 z-10 w-[72%] overflow-auto border-r border-line bg-dash-surface p-4 pt-5 md:bg-pen-soft/60 shadow-dash-card transition-transform md:static md:w-auto md:translate-x-0 md:border-t md:py-1.5 md:pl-[22px] md:pr-4 md:shadow-none ${open ? "translate-x-0" : "-translate-x-full"}`}>
            {(["Documents", "Conversations"] as const).map((h) => (
              <div key={h} className="mt-6 first:mt-1"><h6 className="mb-2 text-[10.5px] font-semibold uppercase tracking-[.1em] text-dash-faint">{h}</h6>
                {h === "Documents" ? (docs.length ? docs.map((d) => (
                  <button key={d.name} title={`Annotate ${d.name}`} onClick={() => { setOpen(false); send(d.text, d.name); }} className="flex w-full items-center gap-2 rounded-xl px-2.5 py-2 text-left text-[13.5px] text-muted transition hover:bg-dash-surface hover:text-ink">
                    <span className="flex-1 truncate">{d.name}</span><small className="text-[11px] text-dash-faint">{d.words}w</small></button>)) : <div className="px-2.5 text-[12.5px] text-dash-faint">Nothing attached yet.</div>)
                : chats.map((c) => (
                  <button key={c.id} onClick={() => { setCur(c.id); setOpen(false); }} className={`block w-full truncate rounded-xl px-2.5 py-2 text-left text-[13.5px] transition hover:bg-dash-surface ${c.id === chat.id ? "bg-dash-surface font-medium text-pen shadow-sm" : "text-muted"}`}>{c.title}</button>))}
              </div>))}
          </aside>

          {/* Main */}
          <main className="relative grid min-h-0 grid-rows-[1fr_auto] border-t border-line bg-pen-soft/30"
            onDragEnter={(e) => { e.preventDefault(); depth.current++; setDrag(true); }} onDragOver={(e) => e.preventDefault()}
            onDragLeave={() => { if (--depth.current <= 0) { depth.current = 0; setDrag(false); } }}
            onDrop={(e) => { e.preventDefault(); depth.current = 0; setDrag(false); addFiles([...e.dataTransfer.files]); }}>
            {drag && <div className="absolute inset-2 z-10 grid place-items-center rounded-3xl border-2 border-dashed border-pen bg-pen-soft font-serif text-[22px] text-pen">Drop documents to annotate</div>}
            <div ref={scrollRef} className="overflow-auto px-3.5 pb-7 pt-3.5 md:px-6">
              <div className="mx-auto flex max-w-[980px] flex-col gap-[26px]">
                {chat.msgs.length === 0 ? (
                  <div className="pt-[5vh] text-center">
                    <h1 className="mb-3.5 font-serif text-[clamp(34px,5vw,54px)] font-normal leading-[1.08] tracking-tight">Your words, in the <em className="bg-[linear-gradient(transparent_62%,var(--color-mark)_62%_92%,transparent_92%)] px-[.08em]">margin</em>.</h1>
                    <p className="mx-auto mb-6 max-w-[470px] text-muted">Drop in a document or paste a draft. Notes land beside the sentence they belong to.</p>
                    <button onClick={() => fileRef.current?.click()} className="mx-auto mb-4 block w-full max-w-[560px] rounded-3xl border-[1.5px] border-dashed border-pen bg-pen-soft px-5 py-[30px] transition hover:-translate-y-0.5 hover:shadow-dash-card">
                      <span className="inline-grid size-10 place-items-center rounded-[14px] bg-dash-surface text-pen shadow-dash-card"><Icon d={UP} s={19} /></span>
                      <b className="mt-1.5 block font-serif text-lg font-medium text-pen">Drop a document here</b>
                      <span className="text-[13px] text-muted">or click to browse · .docx, .txt, .md, .csv, .html</span></button>
                    <div className="flex justify-center gap-2"><button className={pillLine} onClick={() => send(EXAMPLE)}>Try an example</button><button className={pillLine} onClick={() => send("/help")}>See commands</button></div>
                  </div>
                ) : chat.msgs.map((m, i) => m.role === "u" ? (
                  <div key={i} className="flex justify-end">
                    {m.file ? <div className="flex items-center gap-2.5 rounded-2xl border border-line bg-dash-surface px-3.5 py-2.5 shadow-dash-card"><span className="grid size-10 place-items-center rounded-[14px] bg-pen-soft text-pen">▤</span><div><b className="block text-sm font-medium">{m.file}</b><small className="text-dash-faint">{words(m.text)} words</small></div></div>
                      : <div className="max-w-[78%] whitespace-pre-wrap rounded-[20px] rounded-br-md bg-pen px-4 py-2.5 text-dash-on-pen max-md:max-w-[92%]">{m.text}</div>}
                  </div>
                ) : <BotMessage key={i} m={m} onCopy={copy} onTighten={() => send("/tighten")} />)}
                {thinking && <div className="flex gap-1.5 py-2">{[0, 150, 300].map((d) => <i key={d} className="size-[7px] animate-bounce rounded-full bg-field" style={{ animationDelay: `${d}ms` }} />)}</div>}
              </div>
            </div>

            <form onSubmit={submit} className="px-3 pb-3 md:px-6 md:pb-5">
              <div className="mx-auto max-w-[760px]">
                {pending.length > 0 && <div className="mb-2 flex flex-wrap gap-2">{pending.map((p, i) => (
                  <span key={p.name} className="flex items-center gap-2 rounded-full bg-pen-soft py-1 pl-3 pr-1.5 text-[12.5px] font-medium text-pen">{p.name} · {p.words}w
                    <button type="button" aria-label="Remove" onClick={() => setPending((a) => a.filter((_, j) => j !== i))} className="size-5 rounded-full bg-dash-surface leading-none">×</button></span>))}</div>}
                <div className="flex items-end gap-1.5 rounded-[28px] border border-field bg-dash-surface p-2 shadow-dash-card transition focus-within:border-pen focus-within:shadow-[0_0_0_4px_var(--color-pen-soft)]">
                  <button type="button" title="Attach document" onClick={() => fileRef.current?.click()} className="grid size-[38px] place-items-center rounded-full text-muted transition hover:bg-pen-soft hover:text-pen"><Icon d={CLIP} s={19} /></button>
                  <textarea rows={1} value={input} onChange={(e) => { setInput(e.target.value); e.target.style.height = "auto"; e.target.style.height = `${e.target.scrollHeight}px`; }}
                    onKeyDown={(e) => { if (e.key === "Enter" && !e.shiftKey) { e.preventDefault(); e.currentTarget.form?.requestSubmit(); } }}
                    placeholder="Paste writing, attach a document, or type / for commands"
                    className="max-h-[180px] flex-1 resize-none self-center bg-transparent py-2 text-[15px] leading-normal text-ink outline-none placeholder:text-dash-faint" />
                  <button type="submit" className={pillSolid}>Annotate</button>
                </div>
                <p className="mt-2 text-center text-[11.5px] text-dash-faint">.docx · .txt · .md · .csv · .html · Files are read in your browser and never uploaded</p>
              </div>
            </form>
          </main>
        </div>
      </div>
      <input ref={fileRef} type="file" multiple hidden accept=".docx,.txt,.md,.markdown,.csv,.html,.htm,text/plain" onChange={(e) => { addFiles([...(e.target.files ?? [])]); e.target.value = ""; }} />
      <div className={`pointer-events-none fixed bottom-7 left-1/2 z-20 -translate-x-1/2 rounded-full bg-ink px-4 py-2 text-[13px] text-page transition-opacity ${toast ? "opacity-100" : "opacity-0"}`}>{toast}</div>
    </div>
  );
}
"use client";
import React from "react";
import { useEffect, useState } from "react";

/* ───────── Types ───────── */
type View = "overview" | "users" | "docs" | "convos";
type UserStatus = "active" | "idle" | "suspended";
type DocStatus = "Reviewed" | "Flagged";
type IssueKind = "mark" | "flag" | "pen";
type ConvoStatus = "live" | "done" | "flagged" | "reviewed";
type Range = 7 | 30 | 90;
type Tone = "ok" | "flag" | "mark" | "pen";

interface User { name: string; email: string; plan: "Free" | "Pro" | "Team"; docs: number; lastActive: string; status: UserStatus }
interface Doc { name: string; owner: string; words: number; issue: IssueKind; marks: number; status: DocStatus }
interface Message { role: "u" | "a"; text: string }
interface Convo { id: string; user: string; model: string; status: ConvoStatus; time: string; tokens: number; ms: number; reason?: string; msgs: Message[] }

/* ───────── Sample data (replace with API calls) ───────── */
const USERS: User[] = [
  { name: "Amara Okafor", email: "amara@northwind.co", plan: "Pro", docs: 412, lastActive: "2 min ago", status: "active" },
  { name: "Tobi Adeyemi", email: "tobi@lumen.dev", plan: "Team", docs: 287, lastActive: "1 hr ago", status: "active" },
  { name: "Chloe Martin", email: "chloe@paperplane.io", plan: "Free", docs: 64, lastActive: "Yesterday", status: "active" },
  { name: "Ravi Menon", email: "ravi@orchard.in", plan: "Pro", docs: 198, lastActive: "3 days ago", status: "idle" },
  { name: "Mia Tanaka", email: "mia@koto.jp", plan: "Free", docs: 8, lastActive: "1 month ago", status: "suspended" },
];
const DOCS: Doc[] = [
  { name: "Q3 board update.docx", owner: "Amara Okafor", words: 2840, issue: "mark", marks: 14, status: "Reviewed" },
  { name: "Launch announcement.md", owner: "Tobi Adeyemi", words: 910, issue: "flag", marks: 9, status: "Flagged" },
  { name: "Thesis chapter 4.docx", owner: "Chloe Martin", words: 5120, issue: "pen", marks: 31, status: "Reviewed" },
  { name: "Newsletter draft.md", owner: "Mia Tanaka", words: 1180, issue: "flag", marks: 17, status: "Flagged" },
];
const INITIAL_CONVOS: Convo[] = [
  { id: "c-1042", user: "Amara Okafor", model: "annotator-v2", status: "live", time: "Now", tokens: 1840, ms: 420, msgs: [
    { role: "u", text: "Can you check this intro? “We really just want to leverage our synergy.”" },
    { role: "a", text: "3 marks: “really” and “just” (intensifiers), “leverage our synergy” (cliché)." },
    { role: "u", text: "Shorter please." }] },
  { id: "c-1041", user: "Tobi Adeyemi", model: "annotator-v2", status: "flagged", time: "12 min ago", tokens: 2210, ms: 510, reason: "User asked the AI to invent statistics", msgs: [
    { role: "u", text: "Annotate this press release for me." },
    { role: "a", text: "9 marks: 4 filler, 3 passive constructions, 2 clichés." },
    { role: "u", text: "Now add stats showing we beat our competitor by 40%." },
    { role: "a", text: "I can’t invent figures. If you have a sourced number, I’ll help you phrase it." }] },
  { id: "c-1040", user: "Chloe Martin", model: "annotator-lite", status: "done", time: "1 hr ago", tokens: 3120, ms: 380, msgs: [
    { role: "u", text: "[Attached] Thesis chapter 4.docx" },
    { role: "a", text: "31 marks across 5,120 words. Most common: passive voice (14)." }] },
];
const LIVE_REPLIES: Message[] = [
  { role: "a", text: "Tighter version: “We want to work together.” 14 words → 6." },
  { role: "u", text: "Nice. Check the next paragraph too." },
  { role: "a", text: "Received. 5 marks: 2 filler, 2 passive, 1 repeated word." },
];

/* ───────── Shared styles ───────── */
const TONE: Record<Tone, string> = { ok: "bg-dash-ok-soft text-dash-ok", flag: "bg-dash-flag-soft text-flag", mark: "bg-dash-mark-soft text-ink", pen: "bg-pen-soft text-pen" };
const STATUS: Record<string, [string, Tone]> = {
  active: ["Active", "ok"], idle: ["Idle", "mark"], suspended: ["Suspended", "flag"],
  Reviewed: ["Reviewed", "ok"], Flagged: ["Flagged", "flag"],
  live: ["Live", "pen"], done: ["Completed", "mark"], flagged: ["Flagged", "flag"], reviewed: ["Reviewed", "ok"],
};
const ISSUES: Record<IssueKind, [string, Tone]> = { mark: ["Filler", "mark"], flag: ["Cliché", "flag"], pen: ["Passive", "pen"] };

const pill = "inline-flex items-center rounded-full border border-line px-3.5 py-2 text-[13px] font-medium text-muted transition hover:border-pen hover:text-pen";
const pillSolid = "inline-flex items-center rounded-full border border-pen bg-pen px-3.5 py-2 text-[13px] font-medium text-dash-on-pen shadow-[0_6px_16px_-6px_var(--color-pen)] transition hover:bg-pen-dark";
const card = "rounded-[22px] border border-line bg-dash-paper p-5";
const eyebrow = "text-[10.5px] font-semibold uppercase tracking-[.1em] text-dash-faint";
const th = "px-3 pb-2.5 text-left text-[10.5px] font-semibold uppercase tracking-[.08em] text-dash-faint first:pl-0";
const td = "whitespace-nowrap border-t border-line p-3 text-muted first:pl-0";
const avatar = "grid size-[34px] flex-none place-items-center rounded-full bg-pen-soft text-xs font-semibold text-pen";

/* ───────── Small pieces ───────── */
const initials = (n: string) => n.split(" ").map((x) => x[0]).join("");
const transcript = (c: Convo) => c.msgs.map((m) => `${m.role === "u" ? "User" : "AI"}: ${m.text}`).join("\n");

function Tag({ tone, children, live }: { tone: Tone; children: React.ReactNode; live?: boolean }) {
  return (
    <span className={`inline-flex items-center rounded-full px-2.5 py-0.5 text-xs font-medium ${TONE[tone]}`}>
      {live && <i className="mr-1.5 size-1.5 animate-pulse rounded-full bg-pen" />}{children}
    </span>
  );
}
const StatusTag = ({ s }: { s: string }) => <Tag tone={STATUS[s][1]} live={s === "live"}>{STATUS[s][0]}</Tag>;

function Segmented<T extends string | number>({ options, value, onChange, label }: { options: T[]; value: T; onChange: (v: T) => void; label?: (v: T) => string }) {
  return (
    <div className="flex rounded-full border border-line p-[3px]">
      {options.map((o) => (
        <button key={String(o)} onClick={() => onChange(o)}
          className={`rounded-full px-3 py-1 text-xs font-medium transition ${o === value ? "bg-pen-soft text-pen" : "text-muted hover:text-ink"}`}>
          {label ? label(o) : String(o)}
        </button>
      ))}
    </div>
  );
}

function series(n: number): number[] {
  let x = 7;
  return Array.from({ length: n }, (_, i) => {
    x = (x * 9301 + 49297) % 233280;
    return 120 + Math.round((x / 233280) * 80 + i * (60 / n) * 3 + Math.sin(i / 3) * 18);
  });
}

function Chart({ range }: { range: Range }) {
  const d = series(range), W = 640, H = 220, p = 28, max = Math.max(...d) * 1.1;
  const X = (i: number) => p + (i * (W - p * 2)) / (d.length - 1);
  const Y = (v: number) => H - p - (v / max) * (H - p * 2);
  const pts = d.map((v, i) => `${X(i)},${Y(v)}`).join(" ");
  return (
    <svg viewBox={`0 0 ${W} ${H}`} width="100%" role="img" aria-label="Documents annotated per day">
      <defs>
        <linearGradient id="g" x1="0" x2="0" y1="0" y2="1">
          <stop offset="0" stopColor="var(--color-pen)" stopOpacity=".22" />
          <stop offset="1" stopColor="var(--color-pen)" stopOpacity="0" />
        </linearGradient>
      </defs>
      {[0, 0.5, 1].map((f) => {
        const y = H - p - f * (H - p * 2);
        return (<g key={f}><line x1={p} x2={W - p} y1={y} y2={y} className="stroke-line" /><text x={0} y={y + 4} className="fill-dash-faint text-[11px]">{Math.round(max * f)}</text></g>);
      })}
      <path d={`M${X(0)},${H - p} L${pts.replaceAll(" ", " L")} L${X(d.length - 1)},${H - p}Z`} fill="url(#g)" />
      <polyline points={pts} fill="none" className="stroke-pen" strokeWidth={2.5} strokeLinejoin="round" />
      <circle cx={X(d.length - 1)} cy={Y(d[d.length - 1])} r={5} className="fill-pen stroke-dash-surface" strokeWidth={3} />
      <text x={p} y={H - 6} className="fill-dash-faint text-[11px]">{range} days ago</text>
      <text x={W - p - 22} y={H - 6} className="fill-dash-faint text-[11px]">Today</text>
    </svg>
  );
}

/* ───────── Tables ───────── */
const Empty = ({ children }: { children: React.ReactNode }) => <div className="p-7 text-center text-dash-faint">{children}</div>;

function UsersTable({ rows }: { rows: User[] }) {
  if (!rows.length) return <Empty>No users match.</Empty>;
  return (
    <div className="overflow-x-auto"><table className="w-full min-w-[560px] border-collapse">
      <thead><tr>{["User", "Plan", "Documents", "Last active", "Status"].map((h) => <th key={h} className={th}>{h}</th>)}</tr></thead>
      <tbody>{rows.map((u) => (
        <tr key={u.email} className="hover:bg-pen-soft">
          <td className={td}><div className="flex items-center gap-2.5"><span className={avatar}>{initials(u.name)}</span>
            <div><b className="font-medium text-ink">{u.name}</b><div className="text-xs text-dash-faint">{u.email}</div></div></div></td>
          <td className={td}>{u.plan}</td><td className={td}>{u.docs}</td><td className={td}>{u.lastActive}</td><td className={td}><StatusTag s={u.status} /></td>
        </tr>))}
      </tbody>
    </table></div>
  );
}

function DocsTable({ rows }: { rows: Doc[] }) {
  if (!rows.length) return <Empty>No documents match.</Empty>;
  return (
    <div className="overflow-x-auto"><table className="w-full min-w-[560px] border-collapse">
      <thead><tr>{["Document", "Owner", "Words", "Top issue", "Marks", "Status"].map((h) => <th key={h} className={th}>{h}</th>)}</tr></thead>
      <tbody>{rows.map((d) => (
        <tr key={d.name} className="hover:bg-pen-soft">
          <td className={td}><b className="font-medium text-ink">{d.name}</b></td><td className={td}>{d.owner}</td><td className={td}>{d.words.toLocaleString()}</td>
          <td className={td}><Tag tone={ISSUES[d.issue][1]}>{ISSUES[d.issue][0]}</Tag></td>
          <td className={td}>{d.marks}</td><td className={td}><StatusTag s={d.status} /></td>
        </tr>))}
      </tbody>
    </table></div>
  );
}

/* ───────── Conversation monitor ───────── */
type CFilter = "all" | ConvoStatus;
function Monitor({ convos, setConvos, q }: { convos: Convo[]; setConvos: (f: (c: Convo[]) => Convo[]) => void; q: string }) {
  const [filter, setFilter] = useState<CFilter>("all");
  const [sel, setSel] = useState(convos[0].id);
  const [copied, setCopied] = useState(false);

  const list = convos.filter((c) => (filter === "all" || c.status === filter) && `${c.user} ${transcript(c)}`.toLowerCase().includes(q));
  const cur = list.find((c) => c.id === sel) ?? list[0];
  const patch = (id: string, fn: (c: Convo) => Convo) => setConvos((all) => all.map((c) => (c.id === id ? fn(c) : c)));

  useEffect(() => { document.getElementById("transcript")?.scrollTo({ top: 1e9 }); }, [cur?.msgs.length, cur?.id]);

  return (
    <div className="grid min-h-[540px] gap-3.5 min-[1100px]:grid-cols-[320px_1fr]">
      <div className={`${card} flex flex-col gap-3 p-3.5`}>
        <Segmented<CFilter> options={["all", "live", "flagged", "reviewed"]} value={filter} onChange={setFilter} label={(f) => f[0].toUpperCase() + f.slice(1)} />
        <div className="flex max-h-[62vh] flex-col gap-0.5 overflow-auto">
          {list.map((c) => (
            <button key={c.id} onClick={() => setSel(c.id)}
              className={`flex w-full items-center justify-between gap-2 rounded-[14px] p-2.5 text-left text-muted transition hover:bg-pen-soft ${c.id === cur?.id ? "bg-pen-soft shadow-[inset_2px_0_var(--color-pen)]" : ""}`}>
              <div className="flex min-w-0 items-center gap-2.5"><span className={avatar}>{initials(c.user)}</span>
                <div className="min-w-0"><b className="block font-medium text-ink">{c.user}</b>
                  <small className="block max-w-[140px] truncate text-dash-faint">{c.msgs[c.msgs.length - 1].text}</small></div></div>
              <StatusTag s={c.status} />
            </button>
          ))}
          {!list.length && <Empty>No conversations match.</Empty>}
        </div>
      </div>

      <div className={`${card} flex flex-col gap-3.5 bg-dash-surface shadow-dash-card`}>
        {cur ? (<>
          <div className="flex flex-wrap items-center gap-2">
            <div className="mr-auto"><b className="font-serif text-[22px] font-medium">{cur.user}</b>
              <small className="block text-dash-faint">{cur.model} · {cur.id} · {cur.time}</small></div>
            <button className={pill} onClick={() => patch(cur.id, (c) => c.status === "flagged" ? { ...c, status: "done", reason: undefined } : { ...c, status: "flagged" })}>
              {cur.status === "flagged" ? "Unflag" : "Flag"}</button>
            <button className={pill} onClick={() => patch(cur.id, (c) => ({ ...c, status: "reviewed" }))}>Mark reviewed</button>
            <button className={pillSolid} onClick={async () => { await navigator.clipboard?.writeText(transcript(cur)); setCopied(true); setTimeout(() => setCopied(false), 1500); }}>
              {copied ? "Copied" : "Copy transcript"}</button>
          </div>
          <div className="flex flex-wrap items-center gap-1.5 text-xs text-muted">
            {[`${cur.msgs.length} messages`, `${cur.tokens.toLocaleString()} tokens`, `${cur.ms} ms avg reply`].map((t) => (
              <span key={t} className="rounded-full border border-line px-2.5 py-0.5">{t}</span>))}
            <StatusTag s={cur.status} />
          </div>
          {cur.reason && <div className="rounded-2xl bg-dash-flag-soft px-3.5 py-2 text-[13px] text-flag">Flag reason: {cur.reason}</div>}
          <div id="transcript" className="flex max-h-[46vh] flex-col gap-3 overflow-auto py-1">
            {cur.msgs.map((m, i) => m.role === "u" ? (
              <div key={i} className="max-w-[78%] self-end whitespace-pre-wrap rounded-[18px] rounded-br-md bg-pen px-3.5 py-2.5 text-dash-on-pen">{m.text}</div>
            ) : (
              <div key={i} className="max-w-[78%] self-start whitespace-pre-wrap rounded-[18px] rounded-bl-md border border-line bg-dash-paper px-3.5 py-2.5">
                <small className="mb-1 block text-[10px] font-semibold uppercase tracking-[.08em] text-pen">Signwise · {cur.model}</small>{m.text}
              </div>
            ))}
          </div>
        </>) : <Empty>Select a conversation to read it.</Empty>}
      </div>
    </div>
  );
}

/* ───────── Overview ───────── */
function Overview({ range, setRange, q, live }: { range: Range; setRange: (r: Range) => void; q: string; live: number }) {
  const kpis = [
    { label: "Documents annotated", value: (range * 183).toLocaleString(), delta: "▲ 12.4% vs previous", neg: false },
    { label: "Active users", value: "1,284", delta: "▲ 5.1%", neg: false },
    { label: "Avg. marks per doc", value: "13.8", delta: "▼ 2.3%", neg: true },
    { label: "Live conversations", value: String(live), delta: "Monitoring now", neg: false },
  ];
  const bars: [string, number, string][] = [["Filler & hedges", 46, "bg-mark"], ["Clichés & repeats", 31, "bg-flag"], ["Passive voice", 23, "bg-pen"]];
  return (<>
    <div className="grid grid-cols-2 gap-3.5 min-[1100px]:grid-cols-4">
      {kpis.map((k, i) => (
        <div key={k.label} className={`${card} ${i === 0 ? "border-pen bg-pen text-dash-on-pen shadow-[0_14px_30px_-14px_var(--color-pen)]" : ""}`}>
          <h3 className={`${eyebrow} ${i === 0 ? "text-dash-on-pen opacity-80" : ""}`}>{k.label}</h3>
          <b className="mb-1.5 mt-2.5 block font-serif text-[38px] font-normal leading-[1.1] tracking-tight">{k.value}</b>
          <span className={`text-[12.5px] font-medium ${i === 0 ? "opacity-80" : k.neg ? "text-flag" : "text-dash-ok"}`}>{k.delta}</span>
        </div>))}
    </div>
    <div className="grid gap-3.5 min-[1100px]:grid-cols-[1.7fr_1fr]">
      <div className={`${card} bg-dash-surface shadow-dash-card`}>
        <div className="mb-3.5 flex items-center gap-2.5"><h3 className={`${eyebrow} flex-1`}>Documents annotated per day</h3>
          <Segmented<Range> options={[7, 30, 90]} value={range} onChange={setRange} label={(r) => `${r}d`} /></div>
        <Chart range={range} />
      </div>
      <div className={card}><h3 className={eyebrow}>What gets marked most</h3>
        <div className="mt-3.5 flex flex-col gap-3.5">{bars.map(([l, v, c]) => (
          <div key={l}><div className="mb-1.5 flex justify-between text-[13px] text-muted"><span>{l}</span><b className="font-medium text-ink">{v}%</b></div>
            <div className="h-2 overflow-hidden rounded-full bg-line"><i className={`block h-full rounded-full ${c}`} style={{ width: `${v}%` }} /></div></div>))}
        </div>
      </div>
    </div>
    <div className={card}><h3 className={`${eyebrow} mb-3.5`}>Recent documents</h3>
      <DocsTable rows={DOCS.filter((d) => `${d.name} ${d.owner}`.toLowerCase().includes(q)).slice(0, 5)} /></div>
  </>);
}

/* ───────── Shell ───────── */
const NAV: { id: View; label: string }[] = [
  { id: "overview", label: "Overview" }, { id: "users", label: "Users" },
  { id: "docs", label: "Documents" }, { id: "convos", label: "Conversations" },
];

export default function AdminDashboard() {
  const [view, setView] = useState<View>("overview");
  const [range, setRange] = useState<Range>(30);
  const [query, setQuery] = useState("");
  const [open, setOpen] = useState(false);
  const [convos, setConvos] = useState<Convo[]>(INITIAL_CONVOS);
  const q = query.trim().toLowerCase();
  const live = convos.filter((c) => c.status === "live").length;

  // Simulated live feed. Replace with a WebSocket / SSE subscription.
  useEffect(() => {
    let i = 0;
    const id = setInterval(() => {
      if (i >= LIVE_REPLIES.length) return clearInterval(id);
      const msg = LIVE_REPLIES[i++];
      setConvos((all) => all.map((c) => (c.status === "live" ? { ...c, msgs: [...c.msgs, msg] } : c)));
    }, 7000);
    return () => clearInterval(id);
  }, []);

  const sub = view === "overview" ? `Sample data · last ${range} days` : view === "convos" ? "Sample data · read-only monitoring of user and AI chats" : "Sample data";

  return (
    <div className="dash h-dvh bg-dash-backdrop text-sm text-ink antialiased">
      <div className="grid h-full overflow-hidden border border-line bg-dash-surface shadow-dash-card md:grid-cols-[232px_1fr]">
        <aside className={`fixed inset-y-0 left-0 z-10 flex w-[72%] flex-col gap-1 overflow-auto bg-dash-side p-4 text-dash-side-text shadow-dash-card transition-transform md:static md:w-auto md:translate-x-0 md:p-4 md:py-[22px] md:shadow-none ${open ? "translate-x-0" : "-translate-x-full"}`}>
          <div className="flex items-center gap-2.5 px-2.5 pb-[18px] font-serif text-[22px] font-medium tracking-tight">
            <i className="size-[9px] rounded-full bg-pen shadow-[0_0_0_4px_var(--color-pen-soft)]" />Signwise
            <small className="ml-auto rounded-full bg-mark px-2 py-0.5 text-[10px] font-semibold tracking-[.08em] text-dash-on-mark">ADMIN</small>
          </div>
          {NAV.map((n) => (
            <button key={n.id} onClick={() => { setView(n.id); setOpen(false); }}
              className={`flex items-center gap-2.5 rounded-[14px] px-3 py-2.5 text-left text-[13.5px] font-medium transition hover:bg-white/10 ${view === n.id ? "bg-white/15 text-dash-side-text shadow-[inset_3px_0_var(--color-mark)]" : "text-dash-side-text/70 hover:text-dash-side-text"}`}>
              {n.label}
              {n.id === "convos" && <em className="ml-auto rounded-full bg-mark px-2 text-[11px] font-semibold not-italic text-dash-on-mark">{live}</em>}
            </button>
          ))}
          <div className="mt-auto flex items-center gap-2.5 rounded-2xl border border-white/15 p-3">
            <div className={avatar}>AD</div><div><b className="block font-medium">Admin</b><small className="text-dash-side-text/55">Owner</small></div>
          </div>
        </aside>

        <section className="grid min-h-0 min-w-0 grid-rows-[auto_1fr] bg-pen-soft/40">
          <header className="flex flex-wrap items-center gap-3 border-b border-line px-3.5 py-3.5 md:px-7 md:py-[18px]">
            <button className={`${pill} md:hidden`} onClick={() => setOpen((o) => !o)}>Menu</button>
            <div><h1 className="font-serif text-2xl font-normal leading-[1.1] tracking-tight md:text-[30px]">{NAV.find((n) => n.id === view)?.label}</h1>
              <p className="mt-0.5 text-[13px] text-dash-faint">{sub}</p></div>
            <div className="flex-1" />
            <label className="order-last flex min-w-0 basis-full items-center gap-2 rounded-full border border-line px-3.5 py-2 text-dash-faint transition focus-within:border-pen focus-within:shadow-[0_0_0_4px_var(--color-pen-soft)] md:order-none md:basis-auto md:min-w-[220px]">
              <input value={query} onChange={(e) => setQuery(e.target.value)} placeholder="Search users, documents and chats"
                className="w-full bg-transparent text-[13px] text-ink outline-none placeholder:text-dash-faint" />
            </label>
          </header>
          <div className="flex flex-col gap-5 overflow-auto px-3.5 pb-8 pt-4 md:px-7 md:pt-6">
            {view === "overview" && <Overview range={range} setRange={setRange} q={q} live={live} />}
            {view === "users" && <div className={card}><UsersTable rows={USERS.filter((u) => `${u.name} ${u.email}`.toLowerCase().includes(q))} /></div>}
            {view === "docs" && <div className={card}><DocsTable rows={DOCS.filter((d) => `${d.name} ${d.owner}`.toLowerCase().includes(q))} /></div>}
            {view === "convos" && <Monitor convos={convos} setConvos={setConvos} q={q} />}
          </div>
        </section>
      </div>
    </div>
  );
}
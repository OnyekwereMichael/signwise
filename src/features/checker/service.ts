// Talks to the `analyze` Edge Function. The shapes mirror supabase/functions/analyze.
import { supabase } from "../../lib/supabase";

export type Verdict = "fair" | "ask_for_changes" | "get_a_lawyer";
export type Severity = "high" | "medium" | "low";

export interface Analysis {
  contract_type: string;
  parties: string[];
  country_assumption: string;
  summary: string[];
  key_terms: { label: string; value: string; quote: string }[];
  red_flags: { title: string; severity: Severity; quote: string; explanation: string }[];
  not_mentioned: string[];
  hard_words: { term: string; meaning: string }[];
  questions_to_ask: string[];
  verdict: Verdict;
  verdict_reason: string;
  confidence: Severity;
  dropped: { red_flags: number; key_terms: number };
}

// Keep in step with the limits in the function.
export const MIN_CHARS = 200;
export const MAX_CHARS = 60_000;

export const VERDICTS: Record<Verdict, string> = {
  fair: "Looks fair",
  ask_for_changes: "Ask for changes",
  get_a_lawyer: "Get a lawyer first",
};

export const DISCLAIMER = "This explains your contract. It isn’t legal advice.";

const GENERIC = "We couldn’t check that. Check your connection and try again.";

/** Calls one of our Edge Functions. Rejects with a message that is safe to show. */
export async function callFunction<T>(name: string, body: object): Promise<T> {
  if (!supabase) throw new Error("The checker isn’t set up yet.");
  const problem = (message: string) => Object.assign(new Error(message), { name: "FunctionProblem" });
  const { data, error } = await supabase.functions.invoke(name, { body });
  if (error) {
    // Our functions explain failures in `error.message`; anything else gets the generic line.
    const reply = await (error.context as Response | undefined)?.json?.().catch(() => null);
    throw problem(reply?.error?.message ?? GENERIC);
  }
  if (!data) throw problem(GENERIC);
  return data as T;
}

/** Checks the contract. The server saves the report and returns its id. */
export async function analyzeContract(text: string, title: string): Promise<{ id: string; analysis: Analysis }> {
  if (text.length < MIN_CHARS) throw new Error("That’s too short to be a contract. Paste the whole document.");
  if (text.length > MAX_CHARS) throw new Error("That document is too long. The limit is about 20 pages.");
  const data = await callFunction<{ id?: string; analysis?: Analysis }>("analyze", { text, title });
  if (!data.id || !data.analysis) throw new Error(GENERIC);
  return { id: data.id, analysis: data.analysis };
}

export const MAX_QUESTIONS = 10; // per contract
export const MAX_QUESTION_CHARS = 500;

export interface Exchange {
  question: string;
  answer: string;
  quotes: string[];
  needs_lawyer: boolean;
}

export async function askContract(reportId: string, question: string): Promise<Exchange> {
  const data = await callFunction<{ answer?: Omit<Exchange, "question"> }>("ask", { report_id: reportId, question });
  if (!data.answer) throw new Error(GENERIC);
  return { question, ...data.answer };
}

/* ───────── Saved reports. Row-level security limits every query to your own rows. ───────── */
export const MONTHLY_CHECKS = 10; // the server enforces this; keep in step with _shared/server.ts

export interface SavedReport {
  id: string;
  title: string;
  analysis: Analysis;
  qa: Exchange[];
}

export async function listReports(): Promise<SavedReport[]> {
  if (!supabase) return [];
  const { data, error } = await supabase
    .from("reports")
    .select("id, title, analysis, messages(id, question, answer, quotes, needs_lawyer)")
    .order("created_at", { ascending: false })
    .order("id", { referencedTable: "messages" })
    .limit(50);
  if (error) throw new Error("We couldn’t load your saved checks. Refresh to try again.");
  return data.map(({ messages, ...report }) => ({ ...report, qa: messages as Exchange[] }) as SavedReport);
}

/** Removes the report, its questions and the contract text. */
export async function deleteReport(id: string) {
  // Ask for the removed row back: a delete that matched nothing is not an error on its own.
  const result = await supabase?.from("reports").delete().eq("id", id).select("id");
  if (!result || result.error || result.data.length === 0) throw new Error("We couldn’t delete that. Please try again.");
}

export async function checksThisMonth(): Promise<number | null> {
  if (!supabase) return null;
  const now = new Date();
  const { count, error } = await supabase
    .from("usage_events")
    .select("id", { count: "exact", head: true })
    .eq("kind", "check")
    .gte("created_at", new Date(Date.UTC(now.getUTCFullYear(), now.getUTCMonth(), 1)).toISOString());
  return error ? null : count;
}

/** The whole report as plain text, for copying. */
export function reportAsText(title: string, a: Analysis) {
  const section = (heading: string, lines: string[]) => (lines.length ? `\n${heading}\n${lines.join("\n")}\n` : "");
  return [
    `Signwise check: ${title}\nVerdict: ${VERDICTS[a.verdict]}. ${a.verdict_reason}\n`,
    section("Summary", a.summary.map((s) => `- ${s}`)),
    section("Red flags", a.red_flags.map((f) => `- ${f.title} (${f.severity})\n  Clause: "${f.quote}"\n  ${f.explanation}`)),
    section("Key terms", a.key_terms.map((t) => `- ${t.label}: ${t.value}\n  Clause: "${t.quote}"`)),
    section("Not mentioned", a.not_mentioned.map((s) => `- ${s}`)),
    section("Questions to ask", a.questions_to_ask.map((s) => `- ${s}`)),
    `\n${a.country_assumption}\n${DISCLAIMER}`,
  ].join("");
}

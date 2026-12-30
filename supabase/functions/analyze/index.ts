// POST { text, title? } -> { id, analysis }. Quote-checked, then saved as a report.
// The AI key never leaves the server.
import OpenAI from "npm:openai@7.82.1";
import { zodTextFormat } from "npm:openai@7.82.1/helpers/zod";
import { admin, fail, json, record, serve } from "../_shared/server.ts";
import { checkCost } from "../_shared/pricing.ts";
import { AnalysisSchema, SYSTEM } from "./analysis.ts";
import { verifyAnalysis } from "./verify.ts";

const MODEL = "gpt-6.2-sol";
const MIN_CHARS = 200;
const MAX_CHARS = 60_000; // about 20 pages
const TIMEOUT_MS = 140_000; // Supabase cuts a request off at 150s

function analyse(client: OpenAI, text: string, signal: AbortSignal) {
  return client.responses.parse(
    {
      model: MODEL,
      instructions: SYSTEM,
      input: `<document>\n${text}\n</document>`,
      reasoning: { effort: "medium" },
      max_output_tokens: 16000,
      store: false, // don't keep people's contracts on OpenAI's side
      text: { format: zodTextFormat(AnalysisSchema, "analysis") },
    },
    { signal },
  );
}

serve(async ({ body, userId, charge }) => {
  const text = typeof body.text === "string" ? body.text.trim() : "";
  const title = (typeof body.title === "string" && body.title.trim().slice(0, 120)) || "Contract";
  if (text.length < MIN_CHARS) return fail(400, "too_short", "That's too short to be a contract. Paste the whole document.");
  if (text.length > MAX_CHARS) return fail(413, "too_long", "That document is too long. The limit is about 20 pages.");

  const over = await charge("check", checkCost(text.length));
  if (over) return over;

  const client = new OpenAI({ maxRetries: 1 });
  const signal = AbortSignal.timeout(TIMEOUT_MS);

  for (let attempt = 1; attempt <= 2; attempt++) {
    try {
      const response = await analyse(client, text, signal);
      await record("check", text.length, response.usage);
      const refused = response.output.some((o) => o.type === "message" && o.content.some((c) => c.type === "refusal"));
      if (refused) return fail(422, "declined", "We can't analyse this document.");
      const parsed = AnalysisSchema.safeParse(response.output_parsed);
      if (response.status === "completed" && parsed.success) {
        if (!parsed.data.is_contract) return fail(422, "not_a_contract", "This doesn't look like a contract.");
        const analysis = verifyAnalysis(text, parsed.data);
        const { data, error } = await admin
          .from("reports")
          .insert({ user_id: userId, title, contract_text: text, analysis })
          .select("id")
          .single();
        if (error) return fail(500, "not_saved", "We couldn't save the result. Please try again.");
        return json({ id: data.id, analysis });
      }
      console.error(`attempt ${attempt}: unusable output, status=${response.status}`);
    } catch (error) {
      // API and timeout errors won't be fixed by asking again; bad JSON might.
      if (error instanceof OpenAI.APIError || signal.aborted) throw error;
      console.error(`attempt ${attempt}: ${(error as Error).name}`);
    }
  }
  return fail(502, "bad_output", "We couldn't read the result. Please try again.");
});

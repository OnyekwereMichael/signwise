// Runs every .txt file in contracts/ through the deployed `analyze` function.
// Usage (Git Bash):  TEST_EMAIL=you@example.com TEST_PASSWORD=... node scripts/test-analyze.mjs
import { mkdirSync, readFileSync, readdirSync, writeFileSync } from "node:fs";
import { createClient } from "@supabase/supabase-js";

process.loadEnvFile(".env");
const { VITE_SUPABASE_URL, VITE_SUPABASE_ANON_KEY, TEST_EMAIL, TEST_PASSWORD } = process.env;
if (!TEST_EMAIL || !TEST_PASSWORD) throw new Error("Set TEST_EMAIL and TEST_PASSWORD (a confirmed account in your app).");

const supabase = createClient(VITE_SUPABASE_URL, VITE_SUPABASE_ANON_KEY);
const { error: authError } = await supabase.auth.signInWithPassword({ email: TEST_EMAIL, password: TEST_PASSWORD });
if (authError) throw authError;

mkdirSync("contracts/results", { recursive: true });
for (const name of readdirSync("contracts").filter((f) => f.endsWith(".txt"))) {
  const started = Date.now();
  const { data, error } = await supabase.functions.invoke("analyze", {
    body: { text: readFileSync(`contracts/${name}`, "utf8") },
  });
  const result = error ? await error.context?.json?.().catch(() => error.message) : data;
  writeFileSync(`contracts/results/${name}.json`, JSON.stringify(result, null, 2));
  const a = result?.analysis;
  console.log(
    `${name} (${Math.round((Date.now() - started) / 1000)}s): ` +
      (a ? `${a.verdict}, ${a.red_flags.length} flags, ${a.dropped.red_flags} dropped` : JSON.stringify(result)),
  );
}

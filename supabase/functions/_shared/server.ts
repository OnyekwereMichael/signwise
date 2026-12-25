// What every function needs: CORS, sign-in, monthly limits and safe error replies.
import OpenAI from "npm:openai@7.82.1";
import { createClient } from "npm:@supabase/supabase-js@2.121.0";

/** Per person, per calendar month. */
export const LIMITS = { check: 10, read: 20, question: 100 };
const LIMIT_MESSAGES = {
  check: `You've used all ${LIMITS.check} contract checks for this month.`,
  read: `You've used all ${LIMITS.read} photo and scan uploads for this month.`,
  question: `You've used all ${LIMITS.question} questions for this month.`,
};

export const admin = createClient(Deno.env.get("SUPABASE_URL")!, Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!, {
  auth: { persistSession: false },
});

const CORS = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers": "authorization, x-client-info, apikey, content-type",
  "Access-Control-Allow-Methods": "POST, OPTIONS",
};
export const json = (body: unknown, status = 200) =>
  new Response(JSON.stringify(body), { status, headers: { ...CORS, "Content-Type": "application/json" } });
/** `code` is for the app to branch on; `message` is safe to show a user. */
export const fail = (status: number, code: string, message: string) => json({ error: { code, message } }, status);

/** A salted hash of the caller's address, so the address itself is never stored. */
async function hashAddress(req: Request) {
  const address = req.headers.get("x-forwarded-for")?.split(",")[0].trim() || "unknown";
  const salted = new TextEncoder().encode(Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")! + address);
  return Array.from(new Uint8Array(await crypto.subtle.digest("SHA-256", salted)), (b) => b.toString(16).padStart(2, "0")).join("");
}

export interface Context {
  body: Record<string, unknown>;
  userId: string;
  /** Call just before spending money. Returns a reply to send if the person is over their limit. */
  charge: (kind: keyof typeof LIMITS) => Promise<Response | null>;
}

export function serve(handler: (context: Context) => Promise<Response>) {
  Deno.serve(async (req) => {
    if (req.method === "OPTIONS") return new Response("ok", { headers: CORS });
    if (req.method !== "POST") return fail(405, "bad_request", "Use POST.");

    let charged: number | null = null;
    // Our failures don't cost the person one of their uses.
    const refund = async () => {
      if (charged !== null) await admin.from("usage_events").delete().eq("id", charged);
    };

    try {
      // The public anon key is also a valid JWT, so ask for an actual user.
      const token = req.headers.get("Authorization")?.replace(/^Bearer /i, "");
      const user = token ? (await admin.auth.getUser(token)).data.user : null;
      if (!user) return fail(401, "signed_out", "Please sign in again.");

      if (!Deno.env.get("OPENAI_API_KEY")) return fail(503, "not_configured", "The checker isn't set up yet.");

      const allowed = await admin.rpc("allow_request", { p_user: user.id, p_ip: await hashAddress(req) });
      if (allowed.error) throw new Error("rate check failed");
      if (!allowed.data) return fail(429, "slow_down", "That's a lot of requests. Wait a minute and try again.");

      const body = await req.json().catch(() => null);
      const response = await handler({
        body: body && typeof body === "object" ? body : {},
        userId: user.id,
        charge: async (kind) => {
          const { data, error } = await admin.rpc("use_quota", { p_user: user.id, p_kind: kind, p_limit: LIMITS[kind] });
          if (error) throw new Error("quota check failed");
          if (data === null) return fail(403, "limit_reached", LIMIT_MESSAGES[kind]);
          charged = data as number;
          return null;
        },
      });
      if (response.status >= 500) await refund();
      return response;
    } catch (error) {
      await refund();
      // Never log documents or questions, or send a raw error to the browser.
      console.error((error as Error).name, error instanceof OpenAI.APIError ? error.status : "");
      if (error instanceof OpenAI.RateLimitError) return fail(429, "busy", "The service is busy. Try again in a minute.");
      return fail(502, "failed", "Something went wrong on our side. Please try again.");
    }
  });
}

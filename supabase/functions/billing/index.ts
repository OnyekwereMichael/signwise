// POST { action: "balance" | "checkout" | "confirm", pack?, reference? }
import { admin, fail, FREE, json, serve } from "../_shared/server.ts";
import { paystack, secretKey, settle } from "../_shared/paystack.ts";
import { PACKS } from "../_shared/pricing.ts";

const SITE = "https://signwise.site";

async function balance(userId: string) {
  const { data, error } = await admin.rpc("token_balance", { p_user: userId, ...FREE });
  if (error) throw new Error("balance failed");
  return data as number;
}

serve(async ({ body, userId, email, origin }) => {
  if (body.action === "balance") return json({ balance: await balance(userId) });

  if (!secretKey()) return fail(503, "not_configured", "Payments aren't set up yet.");

  if (body.action === "checkout") {
    // The price comes from the server's list, never from the browser.
    const pack = PACKS.find((p) => p.id === body.pack);
    if (!pack) return fail(400, "bad_pack", "Choose a token pack.");
    const reference = `sw_${crypto.randomUUID().replaceAll("-", "")}`;
    const amount = pack.naira * 100; // kobo
    const { error } = await admin.from("payments").insert({ reference, user_id: userId, pack: pack.id, amount_kobo: amount, tokens: pack.tokens });
    if (error) throw new Error("could not start payment");
    const home = /^http:\/\/localhost:\d+$/.test(origin) ? origin : SITE;
    const started = await paystack("/transaction/initialize", { email, amount, currency: "NGN", reference, callback_url: `${home}/app` });
    if (!started?.authorization_url) return fail(502, "failed", "We couldn't reach Paystack. Please try again.");
    return json({ url: started.authorization_url });
  }

  if (body.action === "confirm") {
    const reference = typeof body.reference === "string" ? body.reference : "";
    const { data: mine } = await admin.from("payments").select("reference").eq("reference", reference).eq("user_id", userId).maybeSingle();
    if (!mine) return fail(404, "not_found", "We couldn't find that payment.");
    return json({ paid: await settle(reference), balance: await balance(userId) });
  }

  return fail(400, "bad_request", "Unknown request.");
}, { ai: false });

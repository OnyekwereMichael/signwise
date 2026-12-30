// Paystack calls this after a payment. No sign-in: the signature proves it came from Paystack.
import { createHmac, timingSafeEqual } from "node:crypto";
import { secretKey, settle } from "../_shared/paystack.ts";

Deno.serve(async (req) => {
  const key = secretKey();
  if (req.method !== "POST" || !key) return new Response("not available", { status: 404 });
  const raw = await req.text();
  const expected = new TextEncoder().encode(createHmac("sha512", key).update(raw).digest("hex"));
  const given = new TextEncoder().encode(req.headers.get("x-paystack-signature") ?? "");
  if (expected.length !== given.length || !timingSafeEqual(expected, given)) return new Response("bad signature", { status: 401 });

  try {
    const event = JSON.parse(raw);
    if (event.event === "charge.success") await settle(String(event.data?.reference));
    return new Response("ok");
  } catch (error) {
    console.error((error as Error).name);
    return new Response("try again", { status: 500 }); // Paystack retries
  }
});

// The only code that talks to Paystack. Tokens are added only after Paystack itself confirms the money.
import { admin } from "./server.ts";

export const secretKey = () => Deno.env.get("PAYSTACK_SECRET_KEY") ?? "";

export async function paystack(path: string, body?: object) {
  const res = await fetch(`https://api.paystack.co${path}`, {
    method: body ? "POST" : "GET",
    headers: { Authorization: `Bearer ${secretKey()}`, "Content-Type": "application/json" },
    body: body ? JSON.stringify(body) : undefined,
    signal: AbortSignal.timeout(20_000),
  });
  const reply = await res.json().catch(() => null);
  return res.ok && reply?.status ? reply.data : null;
}

/** Credits a pending payment if Paystack says it was paid in full. Safe to call repeatedly. */
export async function settle(reference: string): Promise<boolean> {
  const { data: payment } = await admin.from("payments").select("amount_kobo, status").eq("reference", reference).maybeSingle();
  if (!payment) return false;
  if (payment.status === "paid") return true;
  const result = await paystack(`/transaction/verify/${encodeURIComponent(reference)}`);
  if (result?.status !== "success" || result.currency !== "NGN" || result.amount < payment.amount_kobo) return false;
  const { error } = await admin.rpc("credit_payment", { p_reference: reference });
  if (error) throw new Error("could not credit payment");
  return true;
}

// Token balance and buying. Prices come from the same file the server charges with.
import { callFunction } from "../checker/service";

export * from "../../../supabase/functions/_shared/pricing";

export async function getBalance(): Promise<number> {
  const data = await callFunction<{ balance: number }>("billing", { action: "balance" });
  return data.balance;
}

/** Sends the person to Paystack. They come back to /app?reference=… */
export async function buyPack(pack: string) {
  const { url } = await callFunction<{ url: string }>("billing", { action: "checkout", pack });
  window.location.assign(url);
}

export function confirmPayment(reference: string) {
  return callFunction<{ paid: boolean; balance: number }>("billing", { action: "confirm", reference });
}

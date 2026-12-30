// An answer about the contract is only shown as fact if its quote is really there.
import { findsQuote } from "../analyze/verify.ts";

export interface Answer {
  found_in_contract: boolean;
  answer: string;
  quotes: string[];
  needs_lawyer: boolean;
}

export function checkAnswer(document: string, a: Answer): Answer {
  const quotes = a.quotes.filter((q) => findsQuote(document, q, 10));
  if (a.found_in_contract && quotes.length === 0) {
    return {
      found_in_contract: false,
      answer: "I couldn't point to the exact clause for that, so I won't state it as fact. Try asking in another way, or check the contract yourself.",
      quotes: [],
      needs_lawyer: a.needs_lawyer,
    };
  }
  return { ...a, quotes };
}

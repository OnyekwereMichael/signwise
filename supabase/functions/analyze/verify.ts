// The quote check: nothing is shown as fact unless its clause is really in the document.
// No imports, so it can be tested with plain Node.

/** Ignore differences that don't change meaning: line breaks, curly quotes, dashes, case. */
export const normalize = (s: string) =>
  s
    .normalize("NFKC")
    .replace(/[\u2018\u2019\u201B]/g, "'")
    .replace(/[\u201C\u201D\u201F]/g, '"')
    .replace(/[\u2010-\u2015]/g, "-")
    .replace(/\u00AD/g, "")
    .replace(/\s+/g, " ")
    .trim()
    .toLowerCase();

export function findsQuote(document: string, quote: string, minLength: number): boolean {
  // Models sometimes wrap a quote in quote marks or end it with an ellipsis.
  const q = normalize(quote).replace(/^["']+|["']+$/g, "").replace(/(\.\.\.|…)$/, "").trim();
  return q.length >= minLength && normalize(document).includes(q);
}

export type Verdict = "fair" | "ask_for_changes" | "get_a_lawyer";

interface Checkable {
  is_high_stakes: boolean;
  verdict: Verdict;
  red_flags: { quote: string }[];
  key_terms: { quote: string }[];
}

export function verifyAnalysis<T extends Checkable>(document: string, analysis: T) {
  const red_flags = analysis.red_flags.filter((f) => findsQuote(document, f.quote, 15));
  const key_terms = analysis.key_terms.filter((t) => findsQuote(document, t.quote, 3));
  return {
    ...analysis,
    red_flags: red_flags as T["red_flags"],
    key_terms: key_terms as T["key_terms"],
    // High-stakes documents always get a lawyer, whatever the model said.
    verdict: analysis.is_high_stakes ? ("get_a_lawyer" as const) : analysis.verdict,
    dropped: {
      red_flags: analysis.red_flags.length - red_flags.length,
      key_terms: analysis.key_terms.length - key_terms.length,
    },
  };
}

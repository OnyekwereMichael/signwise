// Token prices. The one place to change them: the app imports this file too, so no imports here.
export const PACKS = [
  { id: "starter", name: "Starter", naira: 1000, tokens: 100 },
  { id: "regular", name: "Regular", naira: 2400, tokens: 260 },
  { id: "big", name: "Big", naira: 5000, tokens: 575 },
];
export const FREE_TOKENS = 50; // once per account
export const FREE_ACCOUNTS_PER_MONTH = 30; // across the whole site

const pages = (chars: number) => Math.max(1, Math.ceil(chars / 3000));
export const checkCost = (chars: number) => (pages(chars) <= 5 ? 30 : pages(chars) <= 10 ? 50 : 80);
export const questionCost = (chars: number) => (pages(chars) <= 10 ? 5 : 10);
export const PAGE_READ_COST = 4; // one photo or scanned page

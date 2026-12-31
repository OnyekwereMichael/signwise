# Build sequence: from waitlist to MVP

The MVP is one promise: **upload a contract, get a plain-English summary, red flags with the clause beside each, a verdict, and a box to ask questions.** The message tone checker comes after, as an add-on.

Work in order. Each phase ends with a "done when" test. Don't start the next phase until you pass it.

| Phase | What you build | Time |
|---|---|---|
| 0 | Project setup | done |
| 1 | Landing page and waitlist | 2 to 3 days |
| 2 | The analysis engine (paste text only) | 4 to 6 days |
| 3 | The results screen | 4 to 5 days |
| 4 | File upload and text extraction | 4 to 6 days |
| 5 | Ask-a-question chat | 3 to 4 days |
| 6 | Accounts, saved reports, delete, limits | 4 to 6 days |
| 7 | Hardening and testing on real contracts | 1 week |
| 8 | Private beta, then launch | ongoing |
| 9 | Add-on: message tone checker and "Push back" | 4 to 5 days |

Total to a usable MVP (phases 1 to 7): roughly 5 to 6 weeks of steady part-time work. Phases 1 and 2 can overlap: once the page is live and collecting emails, move on to the engine while the waitlist grows.

---

## Phase 0: Setup (you've done this)

- Vite + React app running.
- Add Tailwind (see Phase 1, step 1) and a Supabase account.
- Git repo, pushed to GitHub.

---

## Phase 1: Landing page and waitlist

**Goal:** a live page collecting emails, so you learn if people care while you build the product.

**Steps**

1. **Add Tailwind to your Vite app** (Tailwind v4):
   ```
   npm install tailwindcss @tailwindcss/vite
   ```
   In `vite.config.js`:
   ```js
   import { defineConfig } from "vite";
   import react from "@vitejs/plugin-react";
   import tailwindcss from "@tailwindcss/vite";

   export default defineConfig({ plugins: [react(), tailwindcss()] });
   ```
   If you are on Tailwind v3 instead, upgrade to v4 for this project. The tokens in `src/index.css` use v4's `@theme`.
2. **Add Supabase's client:** `npm install @supabase/supabase-js`
3. **Copy the files** from this folder into your project, keeping the same paths. Replace your `src/App.jsx`, `src/main.jsx`, `src/index.css` and `index.html`. Put `favicon.svg` in `public/`.
4. **Create the database.** In Supabase, open SQL Editor, paste `supabase/setup.sql`, run it.
5. **Add your keys.** Copy `.env.example` to `.env.local`, fill in the URL and anon key from Project Settings > API. Restart `npm run dev`. Add `.env.local` to `.gitignore` if it isn't already.
6. **Test:** submit a real email and check Supabase > Table Editor > waitlist. Submit it again (you should see "already on the list"). Open `?ref=` links in a private window.
7. **Rename** "Signwise" in `src/config/site.js`, `index.html` and the `<title>`.
8. **Deploy** to Vercel: import the GitHub repo, add the same two env vars in the Vercel project settings, deploy, connect your domain.
9. **Before sharing:** add a short privacy notice page, and a 1200x630 `og.png` in `public/` (change the `og:image` tag to the full URL).

**Done when:** a stranger can join from their phone on your real domain and the row shows up in Supabase.

---

## Phase 2: The analysis engine (paste text only)

**Goal:** prove the hard part works before you build any screens. This is the heart of the product.

**Steps**

1. **Collect 10 real contracts**, redacted: two or three tenancy agreements, two job offers, a loan agreement, a freelance contract, a phone plan or app's terms. Save them as plain text.
2. **Write the analysis prompt.** Instruct the model to act as a careful second pair of eyes, not a lawyer. It must:
   - identify the contract type, parties and which country's law it assumes (or say it can't tell)
   - return a 5-line summary, key terms (amounts, dates, duration, notice periods), red flags (each with severity, the **exact quoted clause**, and a plain explanation), hard words explained, questions to ask, a verdict (`fair` / `ask_for_changes` / `get_a_lawyer`) and a confidence level
   - never invent a clause, and say "not mentioned" when something is missing
3. **Force structured output.** Ask for JSON that matches a fixed schema, and validate it (a library like Zod) before using it. If it fails validation, retry once.
4. **Put the AI call on the server, never in the browser.** Create a **Supabase Edge Function** `analyze` that takes `{ text }`, calls your AI provider with the key stored as a Supabase secret, validates the JSON, and returns it. An API key in React code is a key anyone can steal.
5. **Add a quote check.** After the model answers, confirm each quoted clause actually appears in the original text (a simple string match). Flag or drop any quote that doesn't. This single check protects your credibility more than anything else.
6. **Test with a throwaway script**, not UI: run all 10 contracts, read every output beside the original, and tune the prompt until flags are correct and nothing is invented.
7. **Set limits now:** maximum text length, and a per-request timeout.

**Done when:** on 10 real contracts, the flags are right, quotes match the source, and it says "not sure" when a contract is odd.

---

## Phase 3: The results screen

**Goal:** turn the JSON into the screen on your landing page.

**Steps**

1. Add `react-router-dom`. Routes: `/` (landing) and `/app` (the checker).
2. **Input screen** (`/app`): a big textarea to paste contract text, a one-line privacy note, an "Analyze" button, and a clear loading state ("Reading your contract…", typically 20 to 40 seconds).
3. **Results screen:**
   - verdict banner at the top
   - 5-line summary
   - key terms as a small table
   - red flags as cards, severity-coloured, **clause quoted beside the plain explanation** (reuse the look of `SampleResult.jsx`)
   - hard words explained inline
   - questions to ask, with a copy button
4. **Handle failures** in plain words: too long, couldn't read it, service busy, try again. Never show a raw error.
5. **Always show** the disclaimer ("This explains your contract. It isn't legal advice.") and the country-assumption line.
6. **Mobile first.** Most users will be on a phone.

**Done when:** you can paste a real tenancy agreement on your phone and get a clean, readable result.

---

## Phase 4: File upload and text extraction

**Goal:** people don't want to copy and paste. They want to upload.

**Steps**

1. **Upload box** with drag-and-drop and a camera/file picker on mobile. Accept PDF, Word (.docx) and images. Cap file size.
2. **Extract text** by file type:
   - text-based PDF and .docx: extract in the browser (PDF.js, mammoth) or in an Edge Function
   - scanned PDFs and photos: send the page images to a **vision-capable** model that transcribes them, or use OCR. For phone photos of paper contracts (common in Nigeria), this is the case that matters most. Test with a blurry, angled photo.
3. **Show the extracted text** before analysis, in an editable box, so the user can fix obvious misreads. Wrong text means wrong flags.
4. **Handle long documents:** if the contract exceeds the model's limit, split it by sections, analyze in parts, and merge. Keep a hard page limit for the MVP.
5. **Reject unreadable files** with a clear message ("This photo is too blurry. Try again with more light.").

**Done when:** a phone photo of a printed contract produces a correct result, and a bad photo gets a helpful message.

---

## Phase 5: Ask-a-question chat

**Goal:** let the user check what they personally worry about.

**Steps**

1. Add a chat box under the results.
2. New Edge Function `ask`: takes the contract text, the earlier analysis and the question.
3. **Prompt rules:** answer only from the contract, quote the clause, and say "this contract doesn't mention that" when it doesn't. For legal-judgment questions ("is this enforceable?"), say it depends on local law and suggest a lawyer.
4. Run the same quote check as Phase 2.
5. Keep a short conversation history, with a cap on messages per report.

**Done when:** "What happens if I leave early?" returns the right clause, and an unrelated question gets "not mentioned".

---

## Phase 6: Accounts, saved reports, delete, limits

**Goal:** make it a real product: people can come back, and you control cost.

**Steps**

1. **Supabase Auth** with magic-link email login (no passwords to manage). Let people try one check without an account if you can, then ask them to sign up to save or continue.
2. **Tables:** `reports` (user, contract type, analysis JSON, created_at), and `messages` for chat. Turn on **row-level security** so each person can only read their own rows.
3. **Storage:** if you keep uploaded files, put them in a private Supabase Storage bucket with per-user access rules. Consider not keeping the file at all, only the extracted text.
4. **Delete button** that really removes the report, messages and any stored file. Test it. This is a promise on your landing page.
5. **Usage limits:** count checks per user per month in the database, and enforce the limit **inside the Edge Function**, not in the React code.
6. **Report history page:** a list of past checks.
7. **Convert waitlist:** email the waitlist an invite link.

**Done when:** a new user can sign up, run a check, leave, come back and find it, then delete it and see it gone.

---

## Phase 7: Hardening and testing

**Steps**

1. **Run 25 or more real contracts** across types. Check every flag by hand. Keep a spreadsheet of wrong answers and fix the prompt.
2. **Abuse and cost:** rate limit by IP and user, cap tokens per request, and add a monthly spend alert at your AI provider.
3. **Security pass:** confirm RLS blocks cross-user reads (try it with two accounts), no secrets in the browser bundle, and no `service_role` key anywhere in React.
4. **Legal and privacy pages:** terms, privacy notice, a clear "not legal advice" statement. Have someone who knows Nigerian data protection (NDPA) requirements look over what you collect and keep. Ideally a lawyer reviews your disclaimers.
5. **Error monitoring:** add Sentry or similar so you hear about failures before users do.
6. **Watch 5 people use it** without helping them. Fix what confuses them.

**Done when:** you'd be comfortable if a stranger uploaded their own lease today.

---

## Phase 8: Private beta, then launch

1. Invite waitlist members in batches of 20 to 50, starting with the contract type most requested.
2. Add a one-tap feedback prompt on the results screen ("Was this helpful? What was missing?").
3. Watch the numbers that matter: checks per user, how many reach the results screen, how many return within 7 days.
4. When the same bugs stop appearing, open it up. Then make short videos of real (redacted) results to bring in users.

---

## Phase 9: Add-on: message tone checker and "Push back"

1. New Edge Function `tone`: input is the message, who it's for (boss, landlord, client, in-law) and the goal (firm, polite, apologetic). Output: how it will likely read, risky phrases, a calmer version and a firmer version.
2. Add a "Before you send" page with a copy button on each version.
3. **Connect it to the checker:** on each red flag card, add a "Push back" button that opens the tone checker pre-filled with a message asking for that change. This link is what makes it one product, not two.

---

## Rules to follow throughout

- **Never put API keys in React.** AI calls go through Edge Functions.
- **Always show the source clause** beside every claim. Verify quotes in code.
- **Keep it a guide, not a lawyer.** Disclaimer on every result, and "get a lawyer" is a normal verdict.
- **Delete means delete.** Test it.
- **Ship small.** Use Git branches per phase, deploy each phase, and show it to a real person before starting the next.
- **Don't add features early.** Accounts before the engine works, or the tone checker before the checker works, is how projects stall.

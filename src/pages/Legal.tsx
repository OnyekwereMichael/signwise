// Privacy notice and terms. They describe what the code does today: update them when it changes.
// DRAFT: have someone who knows the Nigeria Data Protection Act review both before launch.
import type { ReactNode } from "react";
import { Link } from "react-router";
import { Logo } from "../components/layout/Header";
import { CONTACT_EMAIL, SITE_NAME } from "../config/site";

const UPDATED = "25 December 2026";

const contact: ReactNode = CONTACT_EMAIL ? (
  <a href={`mailto:${CONTACT_EMAIL}`} className="text-pen underline">{CONTACT_EMAIL}</a>
) : (
  <strong className="text-flag">[contact email to be added before launch]</strong>
);

function Page({ title, sections }: { title: string; sections: [string, ReactNode][] }) {
  return (
    <div className="mx-auto max-w-[720px] px-5 py-8 sm:py-12">
      <Link to="/" aria-label={`${SITE_NAME} home`}><Logo /></Link>
      <h1 className="mt-8 font-serif text-[36px] leading-tight tracking-tight">{title}</h1>
      <p className="mt-2 text-sm text-muted">Last updated {UPDATED}. Draft, not yet reviewed by a lawyer.</p>
      {sections.map(([heading, body]) => (
        <section key={heading} className="mt-8 space-y-3 leading-relaxed">
          <h2 className="font-serif text-[22px] font-medium">{heading}</h2>
          {body}
        </section>
      ))}
      <p className="mt-10 border-t border-line pt-5 text-sm text-muted">
        <Link to="/privacy" className="underline">Privacy</Link> · <Link to="/terms" className="underline">Terms</Link>
      </p>
    </div>
  );
}

const list = "list-disc space-y-1.5 pl-5";

export function PrivacyPage() {
  return (
    <Page
      title="Privacy notice"
      sections={[
        ["What we collect", (
          <ul className={list}>
            <li><b>Waitlist:</b> your email, the contract type you pick, and invite codes.</li>
            <li><b>Account:</b> your name and email. If you sign in with Google, we get these from Google. We never see your Google password.</li>
            <li><b>Contracts:</b> the text you paste or upload, the report we make from it, and your questions and our answers.</li>
            <li><b>Use of the service:</b> your token balance and what you’ve used it on, and a scrambled form of your network address to stop abuse.</li>
          </ul>
        )],
        ["What happens to your contract", (
          <>
            <p>Word, PDF and text files are read in your browser. Photos and scanned pages are sent to OpenAI to be turned into text. The text is sent to OpenAI to make your report and answer your questions.</p>
            <p>We save the text, not the file. OpenAI may keep a copy of what we send for a limited time to check for abuse, under its own policy. We don’t sell your documents or use them to train AI models.</p>
            <p>A contract often names other people. Only upload one you’re allowed to share.</p>
          </>
        )],
        ["Who else handles it", (
          <ul className={list}>
            <li>Supabase: accounts and database, stored in Ireland.</li>
            <li>OpenAI: reads and analyses contracts.</li>
            <li>Resend: sends account emails.</li>
            <li>Paystack: takes payments. We never see your card or bank details.</li>
            <li>Vercel: hosts the website.</li>
            <li>Google: sign-in if you choose it, and the fonts on our pages.</li>
          </ul>
        )],
        ["How long we keep it", (
          <>
            <p>Reports, contract text and questions stay until you delete them. The <b>Delete</b> button on a report removes all three from our database, though a backup copy may last a little longer. Records of tokens and payments stay, so balances are correct.</p>
            <p>The scrambled network address is cleared once it is a day old, the next time the service is used. Waitlist and account details stay until you ask us to remove them.</p>
          </>
        )],
        ["Your browser", <p>We keep you signed in using your browser’s storage. We don’t use advertising or tracking cookies.</p>],
        ["Your rights", (
          <>
            <p>Under the Nigeria Data Protection Act you can ask to see, correct or delete your data, or object to how we use it. To delete your account, or for any of these, write to {contact}.</p>
            <p>You can also complain to the Nigeria Data Protection Commission. Some of the services above process data outside Nigeria.</p>
          </>
        )],
      ]}
    />
  );
}

export function TermsPage() {
  return (
    <Page
      title="Terms of use"
      sections={[
        ["What Signwise is", <p>Signwise explains contracts in plain English. It is not a law firm, does not give legal advice and does not act for you.</p>],
        ["It can be wrong", (
          <>
            <p>The report is written by AI. It can miss a problem, misread a clause or not know the law where you are. Read the original yourself.</p>
            <p>For property purchases, business partnerships, large sums, court matters or anything you can’t afford to get wrong, see a lawyer before you sign.</p>
          </>
        )],
        ["Using it fairly", (
          <ul className={list}>
            <li>You must be 18 or older.</li>
            <li>Only upload documents you have the right to share.</li>
            <li>Don’t try to get round payment or limits, break the service or use it for anything unlawful.</li>
          </ul>
        )],
        ["Tokens and payments", (
          <>
            <p>Checks, questions and reading photos or scans cost tokens. The cost is shown in the app. Tokens don’t expire, can’t be transferred or swapped for cash, and aren’t returned when you delete a report.</p>
            <p>If something fails on our side, the tokens go back to you. A file that turns out not to be a contract, or a picture too poor to read, still uses them. For a payment problem, write to {contact}.</p>
          </>
        )],
        ["Limits and changes", <p>We limit how fast requests can be made. We may change the service or these terms, or close an account that abuses them.</p>],
        ["Responsibility", <p>As far as the law allows, we aren’t responsible for losses that come from relying on a report. Nothing here removes rights you have by law. These terms follow the law of Nigeria.</p>],
        ["Contact", <p>Questions about these terms: {contact}.</p>],
      ]}
    />
  );
}

/**
 * Landing.tsx – landing + waitlist page (React, TypeScript, Tailwind v4)
 *
 * Needs these tokens in your CSS (Tailwind v4):
 *
 *   @theme {
 *     --color-page: #f5f6f8;  --color-ink: #14213d;   --color-muted: #4b5870;
 *     --color-line: #d8dde6;  --color-field: #b8c0ce; --color-pen: #2b3fd9;
 *     --color-pen-dark: #2133b8; --color-pen-soft: #e9ecfd;
 *     --color-mark: #ffe066;  --color-flag: #b42318;
 *     --font-sans: "Instrument Sans", system-ui, sans-serif;
 *   }
 *   body { @apply bg-page text-ink font-sans antialiased; }
 *
 * Font link for index.html:
 *   https://fonts.googleapis.com/css2?family=Instrument+Sans:wght@400;500;600&display=swap
 *
 * Signups: set VITE_WAITLIST_URL to an endpoint that accepts POST { "email": string }
 * (your own API, Formspree, a Supabase function, etc.).
 */
import { useState, type FormEvent } from 'react'
import { SSpinner } from '../components/ui/Spinner'

const ENDPOINT: string | undefined = (import.meta as any).env?.VITE_WAITLIST_URL

const pill = 'inline-flex items-center gap-2 rounded-full px-5 py-3 text-[15px] font-medium transition-colors'

/* ---------------------------------- form --------------------------------- */

type Status = 'idle' | 'sending' | 'done' | 'error'

function WaitlistForm({ id }: { id?: string }) {
  const [email, setEmail] = useState('')
  const [status, setStatus] = useState<Status>('idle')
  const [message, setMessage] = useState('')

  async function submit(e: FormEvent) {
    e.preventDefault()
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email.trim())) {
      setStatus('error')
      setMessage('Enter a valid email address, like you@email.com.')
      return
    }
    setStatus('sending')
    setMessage('')
    try {
      if (!ENDPOINT) throw new Error('VITE_WAITLIST_URL is not set')
      const res = await fetch(ENDPOINT, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ email: email.trim() }),
      })
      if (!res.ok) throw new Error(String(res.status))
      setStatus('done')
    } catch {
      setStatus('error')
      setMessage('We couldn’t save that right now. Please try again in a moment.')
    }
  }

  if (status === 'done') {
    return <p className="text-[15px] text-mark">You’re on the list. We’ll email you when your spot opens.</p>
  }

  return (
    <div id={id} className="mx-auto w-full max-w-[470px]">
      <form
        onSubmit={submit}
        noValidate
        className="flex gap-1.5 rounded-full border border-white/20 bg-white/10 p-1.5 transition-colors focus-within:border-mark"
      >
        <input
          type="email"
          value={email}
          onChange={(e) => setEmail(e.target.value)}
          placeholder="you@email.com"
          aria-label="Email address"
          autoComplete="email"
          className="min-w-0 flex-1 bg-transparent px-4 text-base text-white outline-none placeholder:text-white/50"
        />
        <button
          type="submit"
          disabled={status === 'sending'}
          className={`${pill} bg-mark text-ink hover:bg-white disabled:opacity-60`}
        >
          {status === 'sending' ? <span className="inline-flex items-center gap-2"><SSpinner size={18} />Adding…</span> : 'Join the waitlist'}
        </button>
      </form>
      <p role="status" aria-live="polite" className="mt-3 min-h-6 text-sm text-[#ffb4ab]">
        {message}
      </p>
    </div>
  )
}

/* --------------------------------- content -------------------------------- */

const steps = [
  { t: 'Drop in the file', d: 'PDF, Word or a photo of a printed page. Your document is deleted when you close the review.' },
  { t: 'Watch it get marked up', d: 'Clauses are highlighted in the text and explained in the margin, ranked by what they could cost you.' },
  { t: 'Decide with questions in hand', d: 'Get a short list of things to ask, change or refuse before you sign.' },
]

const marks = [
  { tone: 'bg-flag shadow-[0_0_0_4px_rgba(180,35,24,.15)]', t: 'Risks to act on', d: 'Auto-renewals, penalty fees, one-sided termination rights and liability you didn’t expect to carry.' },
  { tone: 'bg-mark shadow-[0_0_0_4px_rgba(255,224,102,.35)]', t: 'Wording that’s too vague', d: '“Reasonable,” “as appropriate,” “at its discretion.” Phrases that let the other side decide later.' },
  { tone: 'bg-pen shadow-[0_0_0_4px_#e9ecfd]', t: 'Things that contradict each other', d: 'The summary says one thing and clause 14 says another. Signwise checks the document against itself.' },
]

const features = [
  { t: 'Risk summary', d: 'A one-screen verdict showing how many clauses need attention, ranked by what they could cost you.' },
  { t: 'Plain-language notes', d: 'Every flagged clause is explained in everyday words, right beside the original text.' },
  { t: 'Missing protections', d: 'Spots what isn’t there: no cap on fees, no cancellation window, no refund date.' },
  { t: 'Contradiction check', d: 'Finds where the summary, the schedules and the fine print disagree with each other.' },
  { t: 'Questions to ask', d: 'A ready-to-send list of changes and questions to put to the other side.' },
  { t: 'Shareable report', d: 'Export the marked-up document as a PDF to send to a lawyer, a partner or a colleague.' },
]

const docTypes = ['Leases', 'Employment contracts', 'Freelance agreements', 'NDAs', 'Loan agreements', 'Insurance policies', 'Terms of service']

const privacy = [
  { t: 'Encrypted end to end', d: 'Files are encrypted when they travel and when they’re stored.' },
  { t: 'Deleted when you’re done', d: 'Close a review and the document goes with it, unless you choose to keep it in your vault.' },
  { t: 'Never used for training', d: 'Nothing you upload is used to train any model.' },
]

const faq = [
  { q: 'Is this legal advice?', a: 'No. Signwise explains and flags. When a clause is serious enough, it tells you to take it to a qualified professional.' },
  { q: 'How do I know a flag is right?', a: 'Every note quotes the exact words it comes from, so you can check it yourself. Treat it as a second pair of eyes, not a verdict.' },
  { q: 'What will it cost?', a: 'A free plan for a few documents each month. Waitlist members get early pricing on paid plans.' },
  { q: 'Which languages does it read?', a: 'English at launch. More languages will follow based on what the waitlist asks for.' },
  { q: 'When do I get in?', a: 'Invites go out in waves, in the order people joined. We’ll email you when yours is ready.' },
]

/* ------------------------------ small pieces ------------------------------ */

const H2 = ({ children, className = '' }: { children: React.ReactNode; className?: string }) => (
  <h2 className={`max-w-[18ch] text-balance text-[clamp(30px,4.2vw,54px)] font-medium leading-[1.06] tracking-[-0.03em] ${className}`}>
    {children}
  </h2>
)

const Hl = ({ children, flag }: { children: React.ReactNode; flag?: boolean }) => (
  <mark
    className={`rounded-[3px] px-[3px] py-px text-ink ${
      flag ? 'bg-transparent underline decoration-flag decoration-wavy decoration-[1.5px] underline-offset-4' : 'bg-mark'
    }`}
  >
    {children}
  </mark>
)

const Note = ({ title, children, tone = '' }: { title: string; children: React.ReactNode; tone?: string }) => (
  <div className={`rounded-2xl border bg-white p-4 text-[13.5px] leading-[1.5] text-muted ${tone || 'border-line'}`}>
    <p className="mb-0.5 text-sm font-semibold text-ink">{title}</p>
    {children}
  </div>
)

/* A flat illustration: a marked-up page with a highlighter resting on it. */
function Illustration() {
  return (
    <div className="pointer-events-none mx-auto mb-6 w-40 lg:absolute lg:right-14 lg:top-28 lg:mx-0 lg:mb-0 lg:w-56" aria-hidden="true">
      <svg viewBox="0 0 240 200" fill="none" className="h-auto w-full">
        <rect x="44" y="26" width="118" height="152" rx="10" transform="rotate(7 103 102)" fill="var(--color-pen-soft)" />
        <g transform="rotate(-4 90 105)">
          <rect x="30" y="22" width="120" height="152" rx="10" fill="var(--color-page)" stroke="var(--color-line)" />
          <rect x="44" y="40" width="64" height="6" rx="3" fill="var(--color-ink)" />
          <rect x="44" y="60" width="92" height="4" rx="2" fill="var(--color-field)" />
          <rect x="44" y="74" width="80" height="4" rx="2" fill="var(--color-field)" />
          <rect x="42" y="90" width="88" height="14" rx="3" fill="var(--color-mark)" />
          <rect x="44" y="95" width="82" height="4" rx="2" fill="var(--color-ink)" />
          <rect x="44" y="116" width="90" height="4" rx="2" fill="var(--color-field)" />
          <rect x="44" y="130" width="60" height="4" rx="2" fill="var(--color-field)" />
          <path d="M44 148q5-5 10 0t10 0 10 0 10 0 10 0 10 0 10 0" stroke="var(--color-flag)" strokeWidth="2" strokeLinecap="round" />
          <path d="M150 62h18a4 4 0 0 1 4 4v10a4 4 0 0 1-4 4h-18z" fill="var(--color-flag)" />
        </g>
        <g transform="translate(126 98) rotate(-35)">
          <path d="M0 0 14-9v18z" fill="var(--color-mark)" />
          <rect x="14" y="-9" width="70" height="18" rx="4" fill="var(--color-pen)" />
          <rect x="58" y="-9" width="6" height="18" fill="var(--color-pen-dark)" />
          <rect x="84" y="-9" width="26" height="18" rx="5" fill="var(--color-ink)" stroke="var(--color-page)" strokeOpacity=".5" />
        </g>
      </svg>
    </div>
  )
}

/* More flat illustrations, same palette and line weight as the hero one. */
const decor = 'pointer-events-none'

function StickyNote() {
  return (
    <div className={`${decor} absolute left-14 top-44 hidden w-44 lg:block`} aria-hidden="true">
      <svg viewBox="0 0 180 170" fill="none" className="h-auto w-full">
        <g transform="rotate(-6 90 90)">
          <rect x="24" y="20" width="120" height="124" rx="6" fill="var(--color-mark)" />
          <path d="M40 52h78M40 72h60M40 94h70" stroke="var(--color-ink)" strokeOpacity=".55" strokeWidth="3" strokeLinecap="round" />
          <ellipse cx="76" cy="94" rx="46" ry="13" stroke="var(--color-flag)" strokeWidth="3" />
          <path d="M138 8v54a9 9 0 0 1-18 0V18" stroke="var(--color-pen)" strokeWidth="4" strokeLinecap="round" />
        </g>
      </svg>
    </div>
  )
}

function Shredded() {
  return (
    <div className={`${decor} absolute right-8 top-24 hidden w-52 md:block`} aria-hidden="true">
      <svg viewBox="0 0 200 200" fill="none" className="h-auto w-full">
        <rect x="50" y="16" width="100" height="62" rx="6" fill="#fff" stroke="var(--color-line)" />
        <path d="M64 36h56M64 50h72M64 64h40" stroke="var(--color-field)" strokeWidth="4" strokeLinecap="round" />
        <rect x="64" y="30" width="44" height="12" rx="3" fill="var(--color-mark)" opacity=".8" />
        {[0, 1, 2, 3, 4, 5].map((i) => (
          <rect key={i} x={50 + i * 17} y={90 + (i % 2) * 12 + i * 3} width="14" height={64 - (i % 3) * 8} rx="3" fill="#fff" stroke="var(--color-line)" transform={`rotate(${(i - 2.5) * 3} ${57 + i * 17} 130)`} />
        ))}
        <path d="M40 176h120" stroke="var(--color-pen)" strokeWidth="4" strokeLinecap="round" />
      </svg>
    </div>
  )
}

function Calendar() {
  return (
    <div className={`${decor} absolute -top-10 right-3 w-24 rotate-6`} aria-hidden="true">
      <svg viewBox="0 0 100 110" fill="none" className="h-auto w-full">
        <rect x="6" y="14" width="88" height="90" rx="12" fill="#fff" stroke="var(--color-line)" strokeWidth="2" />
        <path d="M6 40V26a12 12 0 0 1 12-12h64a12 12 0 0 1 12 12v14z" fill="var(--color-pen)" />
        <rect x="26" y="6" width="8" height="18" rx="4" fill="var(--color-ink)" />
        <rect x="66" y="6" width="8" height="18" rx="4" fill="var(--color-ink)" />
        <text x="50" y="82" textAnchor="middle" fontSize="34" fontWeight="600" fill="var(--color-ink)">30</text>
        <path d="M30 94h40" stroke="var(--color-flag)" strokeWidth="3" strokeLinecap="round" strokeDasharray="1 7" />
      </svg>
    </div>
  )
}

function Envelope() {
  return (
    <div className={`${decor} mx-auto mb-6 w-36`} aria-hidden="true">
      <svg viewBox="0 0 160 110" fill="none" className="h-auto w-full">
        <rect x="28" y="6" width="104" height="48" rx="4" fill="var(--color-pen-soft)" />
        <path d="M44 22h50M44 34h34" stroke="var(--color-field)" strokeWidth="4" strokeLinecap="round" />
        <rect x="10" y="26" width="140" height="78" rx="10" fill="var(--color-page)" />
        <path d="M12 34l68 40 68-40" stroke="var(--color-field)" strokeWidth="3" strokeLinejoin="round" />
        <circle cx="80" cy="74" r="12" fill="var(--color-mark)" />
        <path d="M74 74l4 4 8-9" stroke="var(--color-ink)" strokeWidth="3" strokeLinecap="round" strokeLinejoin="round" />
      </svg>
    </div>
  )
}

/* ---------------------------------- page ---------------------------------- */

export default function Waitlist() {
  return (
    <div className="scroll-smooth pb-[env(safe-area-inset-bottom)] pt-[env(safe-area-inset-top)] text-base leading-relaxed">
      <style>{`@keyframes rise{from{opacity:0;transform:translateY(18px)}to{opacity:1;transform:none}}
        @media (prefers-reduced-motion:no-preference){.rise{animation:rise .9s cubic-bezier(.2,.7,.2,1) both}}`}</style>

      {/* hero frame */}
      <div className="relative overflow-hidden bg-ink text-page">
        <nav className="relative grid grid-cols-[1fr_auto] items-center px-5 py-5 sm:px-12 md:grid-cols-[1fr_auto_1fr]">
          <a href="#top" className="flex items-center gap-2.5 text-[19px] font-semibold tracking-tight">
            <span className="relative block h-[22px] w-[22px] rounded-[7px] bg-mark">
              <span className="absolute inset-x-[5px] top-2.5 h-0.5 rounded bg-ink" />
            </span>
            Signwise
          </a>
          <div className="hidden gap-1.5 md:flex">
            {[['#how', 'How it works'], ['#inside', 'Inside a review'], ['#privacy', 'Privacy'], ['#faq', 'FAQ']].map(([h, l]) => (
              <a key={h} href={h} className="rounded-full px-4 py-2 text-[14.5px] text-page/70 transition-colors hover:bg-white/10 hover:text-white">
                {l}
              </a>
            ))}
          </div>
          <div className="justify-self-end">
            <a href="#start" className={`${pill} bg-mark !py-2.5 text-ink hover:bg-white`}>Join the waitlist</a>
          </div>
        </nav>

        <div id="top" className="rise relative px-5 pt-12 text-center sm:px-12 sm:pt-20">
          <Illustration />
          <StickyNote />
          <span className="mb-6 inline-flex items-center gap-2 rounded-full border border-white/20 px-4 py-1.5 text-[13.5px] text-page/85">
            <i className="h-2 w-2 rounded-full bg-mark" />
            Early access opening soon
          </span>
          <h1 className="mx-auto max-w-[15ch] text-balance text-[clamp(38px,6.4vw,84px)] font-medium leading-[1.02] tracking-[-0.035em]">
            Read what the document doesn’t say out loud.
          </h1>
          <p className="mx-auto mt-6 max-w-[50ch] text-[clamp(16px,1.5vw,19px)] text-page/75">
            Upload a contract, lease or policy. Signwise reads every clause, marks the ones that quietly cost you, and explains each in plain language.
          </p>
          <div className="mt-8">
            <WaitlistForm />
          </div>

          {/* document stage */}
          <div className="relative mx-auto mt-14 max-w-[980px] sm:mt-16">
            <div className="grid min-h-[420px] rounded-t-[20px] bg-page text-left text-ink md:grid-cols-[1.55fr_1fr]">
              <div className="border-b border-line p-6 sm:p-11 md:border-b-0 md:border-r">
                <p className="text-[13px] text-muted">Residential lease agreement</p>
                <h3 className="mb-5 text-xl font-semibold tracking-tight">Section 9 – Renewal and fees</h3>
                <div className="space-y-3.5 text-[14.5px] leading-[1.7] text-muted">
                  <p>
                    The Tenant may renew this lease for a further term by written notice.{' '}
                    <b className="font-semibold text-ink">Rent for any renewal term shall be as determined by the Landlord</b>{' '}
                    <Hl>at its sole discretion</Hl>, and the Tenant waives any right to dispute the revised amount.
                  </p>
                  <p>
                    Where the Tenant vacates early, the Tenant shall remain liable for <Hl>all remaining rent</Hl>, together with{' '}
                    <Hl flag>administrative charges of up to twenty percent</Hl> of the outstanding balance.
                  </p>
                  <p>
                    Deposits are returned within a reasonable period, <Hl>less deductions the Landlord considers appropriate</Hl>.
                  </p>
                </div>
              </div>
              <div className="hidden flex-col gap-3.5 rounded-t-[20px] bg-[#fbfbfc] p-7 md:flex">
                <Note title="Renewal price is open-ended" tone="border-pen bg-pen-soft">
                  No cap or formula. Rent could rise by any amount, and you can’t challenge it.
                </Note>
                <Note title="Hidden fee on top of rent" tone="border-flag">
                  A 20% charge applies if you leave early. It isn’t mentioned in the summary on page 1.
                </Note>
                <Note title="Vague refund deadline">“Reasonable period” has no number of days. Ask for a fixed date.</Note>
              </div>
            </div>
            <div className="pointer-events-none absolute inset-x-0 bottom-0 h-28 bg-gradient-to-b from-transparent to-ink" />
          </div>
        </div>
      </div>

      {/* how it works */}
      <section id="how" className="mx-auto max-w-[1240px] px-4 py-24 sm:px-8 sm:py-28">
        <H2>A careful reader that never skims.</H2>
        <p className="mt-4 max-w-[52ch] text-[17px] text-muted">
          Most people sign after reading the first page and the last. Signwise reads all of it, then shows you only what deserves your attention.
        </p>
        <div className="mt-14 grid border-t border-line md:grid-cols-3">
          {steps.map((s, i) => (
            <div key={s.t} className={`pt-7 md:pr-7 ${i > 0 ? 'mt-7 border-t border-line md:mt-0 md:border-l md:border-t-0 md:pl-7' : ''}`}>
              <span className="grid h-[30px] w-[30px] place-items-center rounded-full bg-pen-soft text-sm font-semibold text-pen-dark">{i + 1}</span>
              <h3 className="mb-2 mt-4 text-[21px] font-semibold tracking-tight">{s.t}</h3>
              <p className="max-w-[34ch] text-muted">{s.d}</p>
            </div>
          ))}
        </div>
      </section>

      {/* kinds of marks */}
      <section className="mx-auto grid max-w-[1240px] gap-10 px-4 pb-24 sm:px-8 md:grid-cols-[1fr_1.25fr] md:gap-[72px]">
        <div>
          <H2>Three kinds of marks, so you know where to look.</H2>
          <p className="mt-4 max-w-[52ch] text-[17px] text-muted">Every note is tied to the exact words it comes from. Nothing is flagged without a quote.</p>
        </div>
        <div className="border-t border-line">
          {marks.map((m) => (
            <div key={m.t} className="grid grid-cols-[auto_1fr] gap-[18px] border-b border-line py-[22px]">
              <span className={`mt-[7px] h-3 w-3 rounded-full ${m.tone}`} />
              <div>
                <h3 className="mb-1 text-lg font-semibold">{m.t}</h3>
                <p className="text-[15px] text-muted">{m.d}</p>
              </div>
            </div>
          ))}
        </div>
      </section>

      {/* inside a review */}
      <section id="inside" className="mx-auto max-w-[1240px] px-4 pb-24 sm:px-8">
        <H2>Everything in a review, in one place.</H2>
        <p className="mt-4 max-w-[52ch] text-[17px] text-muted">
          Signwise doesn’t just highlight. Each review gives you something you can act on before you sign.
        </p>
        <div className="mt-12 grid border-t border-line md:grid-cols-3">
          {features.map((f, i) => (
            <div key={f.t} className={`border-b border-line py-7 md:pr-7 ${i % 3 !== 0 ? 'md:border-l md:pl-7' : ''}`}>
              <h3 className="mb-2 text-xl font-semibold tracking-tight">{f.t}</h3>
              <p className="max-w-[32ch] text-[15px] text-muted">{f.d}</p>
            </div>
          ))}
        </div>
        <ul className="mt-8 flex flex-wrap gap-2" aria-label="Documents Signwise reads">
          {docTypes.map((d) => (
            <li key={d} className="rounded-full border border-field px-4 py-2 text-sm text-muted">{d}</li>
          ))}
        </ul>
      </section>

      {/* worked example */}
      <div className="bg-pen-soft px-5 py-12 sm:px-14 sm:py-20">
        <div className="mx-auto grid max-w-[1240px] items-center gap-10 md:grid-cols-2 md:gap-16">
          <div>
            <H2>The cost was in clause 14, not the headline price.</H2>
            <p className="mt-4 max-w-[52ch] text-[17px] text-muted">
              A freelance contract promised payment in 30 days. Signwise found the sentence that made it 30 days after the client’s own customer pays.
            </p>
            <a href="#start" className={`${pill} mt-6 bg-pen text-white hover:bg-pen-dark`}>Get early access</a>
          </div>
          <div className="relative rounded-[20px] border border-line bg-white p-6 text-[15px] text-muted">
            <Calendar />
            <p className="mb-3 flex items-center gap-2 font-semibold text-ink">
              Clause 14.2
              <span className="rounded-full bg-[#fdecea] px-2.5 py-1 text-[12.5px] font-medium text-flag">Payment risk</span>
            </p>
            “Invoices become payable thirty days after the Client has received funds from the end customer.”
            <p className="mt-3.5">
              <span className="font-semibold text-ink">What it means:</span> you may be paid months late, or never, if the end customer delays.{' '}
              <span className="font-semibold text-ink">Ask for:</span> a fixed payment date that doesn’t depend on a third party.
            </p>
          </div>
        </div>
      </div>

      {/* privacy */}
      <section id="privacy" className="relative mx-auto max-w-[1240px] px-4 py-24 sm:px-8">
        <Shredded />
        <H2>Your documents stay yours.</H2>
        <div className="mt-10 border-t border-line">
          {privacy.map((p) => (
            <div key={p.t} className="grid grid-cols-[auto_1fr] gap-[18px] border-b border-line py-[22px]">
              <span className="mt-[7px] h-3 w-3 rounded-full bg-pen shadow-[0_0_0_4px_#e9ecfd]" />
              <div>
                <h3 className="mb-1 text-lg font-semibold">{p.t}</h3>
                <p className="text-[15px] text-muted">{p.d}</p>
              </div>
            </div>
          ))}
        </div>
      </section>

      {/* faq */}
      <section id="faq" className="mx-auto max-w-[820px] px-4 pb-24 sm:px-8">
        <H2>Questions people ask first.</H2>
        <div className="mt-10 border-t border-line">
          {faq.map((f) => (
            <details key={f.q} className="group border-b border-line py-5">
              <summary className="flex cursor-pointer list-none items-center justify-between gap-4 text-lg font-semibold tracking-tight [&::-webkit-details-marker]:hidden">
                {f.q}
                <span className="text-2xl leading-none text-pen transition-transform group-open:rotate-45">+</span>
              </summary>
              <p className="mt-3 max-w-[58ch] text-muted">{f.a}</p>
            </details>
          ))}
        </div>
        <p className="mt-12 text-center text-[17px] text-muted">
          A reviewer, not a lawyer. Signwise explains and flags, and tells you when a clause is worth taking to a professional.
        </p>
      </section>

      {/* final call */}
      <div id="start" className="relative overflow-hidden bg-ink px-5 py-16 text-center text-page sm:py-24">
        <Envelope />
        <H2 className="mx-auto">Read it before it reads you.</H2>
        <p className="mx-auto mb-8 mt-4 max-w-[46ch] text-page/75">
          Join the waitlist for early access. One email when your spot opens, nothing else.
        </p>
        <WaitlistForm />
      </div>

      <footer className="flex flex-wrap justify-between gap-3 px-6 pb-8 pt-2 text-[13.5px] text-muted sm:px-9">
        <span>© Signwise</span>
        <span>Documents are encrypted and never used to train models.</span>
      </footer>
    </div>
  )
}
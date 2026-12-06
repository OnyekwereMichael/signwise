"use client";
/**
 * NotFound.tsx – 404 page with an animated SVG (highlighter marks "404", a red squiggle draws under it).
 * Uses only your existing tokens: page, ink, muted, field, line, pen, pen-dark, pen-soft, mark, flag.
 *
 * Next.js App Router: save as app/not-found.tsx and `export { default } from "@/components/NotFound"`.
 * React Router / Vite: <Route path="*" element={<NotFound />} />
 */
const pill = "inline-flex items-center gap-2 rounded-full px-5 py-3 text-[15px] font-medium transition-colors";

const css = `
.nf-hl,.nf-pen,.nf-squig,.nf-float,.nf-note,.nf-shadow{transform-box:fill-box}
.nf-hl{transform-origin:left center}
.nf-pen{transform:translate(240px,152px);opacity:0}
.nf-squig{stroke-dasharray:1;stroke-dashoffset:0}
@media (prefers-reduced-motion:no-preference){
  .nf-float{animation:nf-float 6s ease-in-out infinite}
  .nf-shadow{transform-origin:center;animation:nf-shadow 6s ease-in-out infinite}
  .nf-hl{animation:nf-hl 6s cubic-bezier(.45,.05,.3,1) infinite}
  .nf-pen{animation:nf-pen 6s cubic-bezier(.45,.05,.3,1) infinite}
  .nf-squig{animation:nf-squig 6s ease-in-out infinite}
  .nf-note{transform-origin:50% 100%;animation:nf-wiggle 3.2s ease-in-out infinite}
  .nf-rise{animation:nf-rise .9s cubic-bezier(.2,.7,.2,1) both}
}
@keyframes nf-float{50%{transform:translateY(-9px)}}
@keyframes nf-shadow{50%{transform:scale(.84);opacity:.6}}
@keyframes nf-hl{0%,6%{transform:scaleX(0);opacity:1}38%,84%{transform:scaleX(1);opacity:1}94%,100%{transform:scaleX(1);opacity:0}}
@keyframes nf-pen{0%,6%{transform:translate(104px,152px);opacity:1}38%{transform:translate(240px,152px);opacity:1}48%{transform:translate(252px,150px);opacity:0}96%{transform:translate(104px,152px);opacity:0}100%{transform:translate(104px,152px);opacity:1}}
@keyframes nf-squig{0%,42%{stroke-dashoffset:1;opacity:1}62%,86%{stroke-dashoffset:0;opacity:1}94%,100%{stroke-dashoffset:0;opacity:0}}
@keyframes nf-wiggle{0%,100%{transform:rotate(7deg)}50%{transform:rotate(-5deg)}}
@keyframes nf-rise{from{opacity:0;transform:translateY(18px)}to{opacity:1;transform:none}}
`;

function Scene() {
  return (
    <svg viewBox="0 0 380 300" className="mx-auto h-auto w-full max-w-[380px]" role="img" aria-label="A contract page with the number 404 being highlighted and underlined in red">
      <ellipse className="nf-shadow fill-white/15" cx="190" cy="274" rx="92" ry="10" />
      <g className="nf-float">
        <g transform="rotate(-3 190 140)">
          {/* page stack */}
          <rect x="98" y="38" width="176" height="216" rx="12" transform="rotate(6 186 146)" className="fill-pen-soft" />
          <rect x="84" y="28" width="176" height="216" rx="12" className="fill-page stroke-line" />
          <path d="M228 28h20a12 12 0 0 1 12 12v20z" className="fill-pen-soft" />

          {/* text rows */}
          <rect x="104" y="50" width="84" height="8" rx="4" className="fill-ink" />
          <rect x="104" y="74" width="132" height="5" rx="2.5" className="fill-field" />
          <rect x="104" y="90" width="118" height="5" rx="2.5" className="fill-field" />
          <rect x="104" y="106" width="128" height="5" rx="2.5" className="fill-field" />

          {/* the missing clause */}
          <rect className="nf-hl fill-mark" x="98" y="120" width="146" height="38" rx="5" />
          <text x="108" y="150" fontSize="31" fontWeight="700" letterSpacing="2" className="fill-ink" style={{ fontFamily: "Figtree, system-ui, sans-serif" }}>404</text>
          <path className="nf-squig stroke-flag" pathLength={1} fill="none" strokeWidth="2.6" strokeLinecap="round" strokeLinejoin="round"
            d="M102 170q6-6 12 0t12 0 12 0 12 0 12 0 12 0 12 0 12 0 12 0 12 0" />

          <rect x="104" y="188" width="124" height="5" rx="2.5" className="fill-field" />
          <rect x="104" y="204" width="132" height="5" rx="2.5" className="fill-field" />
          <rect x="104" y="220" width="64" height="5" rx="2.5" className="fill-field" />

          {/* sticky note */}
          <g transform="translate(238 4)">
            <g className="nf-note">
              <rect width="44" height="44" rx="5" className="fill-mark" />
              <text x="22" y="32" textAnchor="middle" fontSize="26" fontWeight="700" className="fill-ink" style={{ fontFamily: "Figtree, system-ui, sans-serif" }}>?</text>
            </g>
          </g>
        </g>

        {/* highlighter */}
        <g className="nf-pen">
          <g transform="rotate(-35)">
            <path d="M0 0 14-9v18z" className="fill-mark" />
            <rect x="14" y="-9" width="70" height="18" rx="4" className="fill-pen" />
            <rect x="58" y="-9" width="6" height="18" className="fill-pen-dark" />
            <rect x="84" y="-9" width="26" height="18" rx="5" className="fill-page stroke-ink" strokeOpacity=".4" />
          </g>
        </g>
      </g>
    </svg>
  );
}

export default function NotFound() {
  return (
    <main className="relative grid min-h-dvh grid-rows-[auto_1fr_auto] overflow-hidden bg-ink text-page">
      <style>{css}</style>

      <header className="flex items-center justify-between px-5 py-5 sm:px-12">
        <a href="/" className="flex items-center gap-2.5 text-[19px] font-semibold tracking-tight">
          <span className="relative block h-[22px] w-[22px] rounded-[7px] bg-mark">
            <span className="absolute inset-x-[5px] top-2.5 h-0.5 rounded bg-ink" />
          </span>
          Signwise
        </a>
        <a href="/#start" className={`${pill} bg-mark !py-2.5 text-ink hover:bg-white`}>Join the waitlist</a>
      </header>

      <section className="nf-rise grid place-items-center px-5 pb-12 pt-4 text-center sm:px-12">
        <Scene />
        <span className="mb-5 mt-6 inline-flex items-center gap-2 rounded-full border border-white/20 px-4 py-1.5 text-[13.5px] text-page/85">
          <i className="h-2 w-2 rounded-full bg-flag" />
          Error 404 · Page not found
        </span>
        <h1 className="mx-auto max-w-[16ch] text-balance text-[clamp(34px,5.6vw,68px)] font-medium leading-[1.04] tracking-[-0.035em]">
          That clause doesn’t exist.
        </h1>
        <p className="mx-auto mt-5 max-w-[46ch] text-[clamp(16px,1.4vw,18px)] text-page/75">
          The page you’re after was moved, deleted, or was never in the contract. Let’s get you back to something that’s actually written down.
        </p>
        <div className="mt-8 flex flex-wrap justify-center gap-3">
          <a href="/" className={`${pill} bg-mark text-ink hover:bg-white`}>Back to home</a>
          <button type="button" onClick={() => history.back()} className={`${pill} border border-white/25 text-page hover:bg-white/10`}>Go back</button>
        </div>
      </section>

      <footer className="px-6 pb-8 text-center text-[13.5px] text-page/55">© Signwise</footer>
    </main>
  );
}
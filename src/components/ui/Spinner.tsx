/**
 * Signwise's loading spinner: an "S" that draws itself in one stroke, then
 * wipes away from the start and draws again. It takes its colour from the
 * surrounding text (currentColor), so it works on a blue button and on a white page.
 */
const S_PATH =
  "M18 8C17 5 14.8 3.5 12 3.5C8.6 3.5 6 5.6 6 8.6C6 11.8 8.8 13 12 14.4C15.2 15.8 18 17.2 18 20.4C18 23.6 15.4 26.5 12 26.5C9 26.5 6.8 25 6 22";

export function SSpinner({ size = 20, className = "", label }: { size?: number; className?: string; label?: string }) {
  return (
    <svg
      viewBox="0 0 24 30"
      width={size * 0.8}
      height={size}
      fill="none"
      stroke="currentColor"
      strokeWidth={3}
      strokeLinecap="round"
      strokeLinejoin="round"
      className={`s-spinner shrink-0 ${className}`.trim()}
      role={label ? "status" : undefined}
      aria-label={label}
      aria-hidden={label ? undefined : true}
    >
      <path d={S_PATH} opacity={0.18} />
      <path d={S_PATH} pathLength={100} className="s-spinner-trace" />
    </svg>
  );
}

/** Full-screen loader for pages and route guards. */
export function PageLoader({ label = "Loading" }: { label?: string }) {
  return (
    <div className="grid min-h-dvh place-items-center bg-page" role="status" aria-label={label}>
      <div className="flex flex-col items-center gap-4 text-pen">
        <SSpinner size={56} />
        <span className="text-sm font-medium tracking-wide text-muted">{label}…</span>
      </div>
    </div>
  );
}

export default SSpinner;

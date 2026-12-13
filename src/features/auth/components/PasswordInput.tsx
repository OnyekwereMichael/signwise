import { useState, type InputHTMLAttributes } from "react";
import { field } from "./AuthLayout";

type Props = Omit<InputHTMLAttributes<HTMLInputElement>, "type">;

/** A password field with a show/hide eye button. */
export default function PasswordInput({ className = "", style, ...props }: Props) {
  const [visible, setVisible] = useState(false);

  return (
    <div className="relative">
      <input
        {...props}
        type={visible ? "text" : "password"}
        className={`${field} ${className}`.trim()}
        style={{ paddingRight: 52, ...style }}
      />
      <button
        type="button"
        onClick={() => setVisible((v) => !v)}
        // Keep focus (and the cursor position) in the input when the eye is clicked.
        onMouseDown={(e) => e.preventDefault()}
        aria-label={visible ? "Hide password" : "Show password"}
        aria-pressed={visible}
        title={visible ? "Hide password" : "Show password"}
        className="absolute inset-y-0 right-0 grid w-12 cursor-pointer place-items-center rounded-r-xl text-muted transition hover:text-ink focus-visible:text-pen"
      >
        {visible ? (
          <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
            <path d="M3 3l18 18" />
            <path d="M10.6 5.1A10.4 10.4 0 0112 5c5 0 8.6 3.6 10 7-.5 1.2-1.3 2.4-2.4 3.5M6.6 6.6C4.6 8 3.2 10 2 12c1.4 3.4 5 7 10 7 1.6 0 3-.4 4.3-1" />
            <path d="M9.9 9.9a3 3 0 004.2 4.2" />
          </svg>
        ) : (
          <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
            <path d="M2 12c1.4-3.4 5-7 10-7s8.6 3.6 10 7c-1.4 3.4-5 7-10 7S3.4 15.4 2 12z" />
            <circle cx="12" cy="12" r="3" />
          </svg>
        )}
      </button>
    </div>
  );
}

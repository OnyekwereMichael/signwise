import type { ReactNode } from "react";
import { Link } from "react-router";
import { Logo } from "../../../components/layout/Header";
import AuthPanel from "./AuthPanel";

export const field =
  "h-14 w-full rounded-xl border border-field bg-white px-4 text-base text-ink transition placeholder:text-[#667289] hover:border-ink/50 focus:border-pen focus:outline-none focus:ring-4 focus:ring-pen/15 aria-[invalid=true]:border-flag aria-[invalid=true]:focus:ring-flag/15";
export const labelCls = "mb-2 block text-sm font-medium text-ink";
export const primaryBtn =
  "inline-flex h-14 w-full cursor-pointer items-center justify-center gap-2.5 rounded-xl bg-pen px-6 text-[1.0625rem] font-semibold text-white shadow-[0_12px_24px_-12px_rgba(43,63,217,0.75)] transition hover:bg-pen-dark active:translate-y-px disabled:cursor-progress disabled:opacity-70";

export default function AuthLayout({ title, subtitle, children, footer }: { title: string; subtitle?: string; children: ReactNode; footer?: ReactNode }) {
  return (
    <div className="grid min-h-dvh place-items-center bg-[radial-gradient(900px_360px_at_50%_-10%,var(--color-pen-soft),transparent_70%)] px-4 py-8 sm:py-10">
      <div className="w-full max-w-[480px] rounded-3xl border border-line bg-white p-2 shadow-[0_1px_2px_rgba(20,33,61,0.04),0_28px_56px_-28px_rgba(20,33,61,0.28)] lg:grid lg:min-h-[640px] lg:max-w-[1040px] lg:grid-cols-2">
        <AuthPanel />

        <div className="flex flex-col px-5 py-8 sm:px-9 sm:py-10 lg:px-12 lg:py-10">
          <Link to="/" aria-label="Signwise home" className="mb-8 flex w-fit lg:mb-10">
            <Logo />
          </Link>

          <div className="mx-auto flex w-full max-w-[400px] flex-1 flex-col justify-center">
            <h1 className="font-serif text-[30px] font-normal leading-tight tracking-tight">{title}</h1>
            {subtitle && <p className="mt-2 text-[15px] text-muted">{subtitle}</p>}
            <div className="mt-7">{children}</div>
          </div>

          {footer && <p className="mx-auto mt-8 w-full max-w-[400px] border-t border-line pt-6 text-center text-[15px] text-muted">{footer}</p>}
        </div>
      </div>
    </div>
  );
}

export function FormError({ message }: { message: string }) {
  return (
    <p role="alert" aria-live="polite" className={message ? "rounded-lg bg-[#fdecea] px-3.5 py-2.5 text-sm text-flag" : "hidden"}>
      {message}
    </p>
  );
}

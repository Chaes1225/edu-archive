import Link from "next/link";
import type { ReactNode } from "react";
import { ArrowRight } from "lucide-react";

type AdminDeniedProps = {
  icon: ReactNode;
  title: string;
  message: string;
  primary?: { href: string; label: string };
  secondary?: { href: string; label: string };
};

export function AdminDenied({
  icon,
  title,
  message,
  primary,
  secondary,
}: AdminDeniedProps) {
  const primaryIsSignIn = primary?.href.startsWith("/auth/login") ?? false;

  return (
    <section className="mx-auto max-w-6xl px-4 py-12 sm:px-6 sm:py-14">
      <div className="mx-auto max-w-lg rounded-2xl border border-[#E6E1D6] bg-white px-6 py-14 text-center shadow-sm">
        <span className="mx-auto flex h-12 w-12 items-center justify-center rounded-2xl bg-edu-peach text-edu-coral">
          {icon}
        </span>
        <h2 className="mt-4 text-lg font-extrabold tracking-tight text-edu-teal">
          {title}
        </h2>
        <p className="mx-auto mt-1.5 max-w-sm text-xs leading-relaxed text-[#5E7478] sm:text-sm">
          {message}
        </p>

        {(primary || secondary) && (
          <div className="mt-6 flex flex-wrap items-center justify-center gap-3">
            {primary && (
              <Link
                href={primary.href}
                className={`inline-flex items-center gap-1.5 rounded-full px-5 py-2.5 text-xs font-bold shadow-sm transition-colors ${
                  primaryIsSignIn
                    ? "bg-edu-coral text-white hover:bg-[#BE4528]"
                    : "bg-edu-teal text-edu-cream hover:bg-edu-teal-dark"
                }`}
              >
                <span>{primary.label}</span>
                <ArrowRight aria-hidden="true" className="h-3.5 w-3.5" />
              </Link>
            )}
            {secondary && (
              <Link
                href={secondary.href}
                className="inline-flex items-center rounded-full border border-[#CBE0DC] bg-edu-mint px-5 py-2.5 text-xs font-bold text-edu-teal transition-colors hover:border-edu-teal"
              >
                {secondary.label}
              </Link>
            )}
          </div>
        )}
      </div>
    </section>
  );
}

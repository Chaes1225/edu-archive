import { Suspense } from "react";
import type { Metadata } from "next";
import Link from "next/link";
import { AlertCircle, ArrowLeft, ArrowRight } from "lucide-react";
import { SiteHeader } from "@/components/site-header";
import { SiteFooter } from "@/components/site-footer";

export const metadata: Metadata = {
  title: "Something went wrong — EDU Archive",
  description: "We could not finish that sign-in step.",
};

async function ErrorContent({
  searchParams,
}: {
  searchParams: Promise<{ error?: string }>;
}) {
  const params = await searchParams;
  const errorText =
    typeof params.error === "string" ? params.error.trim() : "";

  return (
    <section className="mx-auto w-full max-w-md rounded-2xl border border-[#E6E1D6] bg-white p-6 text-center shadow-sm sm:p-8">
      <span className="mx-auto flex h-12 w-12 items-center justify-center rounded-2xl bg-edu-peach text-edu-coral">
        <AlertCircle aria-hidden="true" className="h-6 w-6" />
      </span>

      <p className="mt-4 text-[11px] font-bold uppercase tracking-[0.14em] text-edu-coral">
        Account notice
      </p>
      <h1 className="mt-1 text-2xl font-extrabold tracking-tight text-edu-teal">
        Something went wrong
      </h1>
      <p className="mx-auto mt-2 max-w-sm text-xs leading-relaxed text-[#5E7478] sm:text-sm">
        We could not finish that step. Your link may have expired or already
        been used.
      </p>

      {errorText && (
        <div
          role="alert"
          className="mt-5 rounded-xl border border-[#EBC6B5] bg-edu-peach px-4 py-3 text-xs font-semibold text-edu-teal"
        >
          {errorText}
        </div>
      )}

      <div className="mt-6 flex flex-col gap-2.5">
        <Link
          href="/auth/login"
          className="inline-flex w-full items-center justify-center gap-1.5 rounded-full bg-edu-teal px-5 py-2.5 text-sm font-bold text-edu-cream shadow-sm transition-colors hover:bg-edu-teal-dark"
        >
          <span>Back to sign in</span>
          <ArrowRight aria-hidden="true" className="h-4 w-4" />
        </Link>
        <Link
          href="/"
          className="inline-flex w-full items-center justify-center gap-1.5 rounded-full border border-[#E0DBD0] bg-[#FBF9F4] px-5 py-2.5 text-xs font-bold text-edu-teal transition-colors hover:border-edu-teal hover:bg-edu-mint"
        >
          <ArrowLeft aria-hidden="true" className="h-3.5 w-3.5" />
          <span>Back to home</span>
        </Link>
      </div>
    </section>
  );
}

function ErrorSkeleton() {
  return (
    <div className="mx-auto h-[340px] w-full max-w-md animate-pulse rounded-2xl border border-[#E6E1D6] bg-white" />
  );
}

export default function AuthErrorPage({
  searchParams,
}: {
  searchParams: Promise<{ error?: string }>;
}) {
  return (
    <div className="flex min-h-screen flex-col">
      <SiteHeader />
      <main className="flex flex-1 items-center justify-center px-4 py-12 sm:px-6 sm:py-16">
        <Suspense fallback={<ErrorSkeleton />}>
          <ErrorContent searchParams={searchParams} />
        </Suspense>
      </main>
      <SiteFooter />
    </div>
  );
}

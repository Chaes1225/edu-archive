import { Suspense } from "react";
import type { Metadata } from "next";
import { connection } from "next/server";
import Link from "next/link";
import { redirect } from "next/navigation";
import { ArrowLeft } from "lucide-react";
import { createClient } from "@/lib/supabase/server";
import { SiteHeader } from "@/components/site-header";
import { SiteFooter } from "@/components/site-footer";
import { SignUpForm } from "@/components/sign-up-form";

export const metadata: Metadata = {
  title: "Create an account — EDU Archive",
  description:
    "Create a student account to submit research studies and bookmark papers.",
};

function sanitizeNextPath(raw?: string): string {
  if (
    !raw ||
    !raw.startsWith("/") ||
    raw.startsWith("//") ||
    raw.includes("://") ||
    raw.includes("\\")
  ) {
    return "/";
  }
  return raw;
}

async function SignUpContent({
  searchParams,
}: {
  searchParams: Promise<{ next?: string }>;
}) {
  const params = await searchParams;
  const safeNext = sanitizeNextPath(params.next);

  // Run on every request, not during prerender. Supabase auth reads the
  // current time, which Next.js does not allow while prerendering.
  await connection();
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (user) {
    redirect(safeNext);
  }

  return (
    <div className="mx-auto w-full max-w-md space-y-4">
      <Link
        href="/"
        className="inline-flex items-center gap-1.5 text-xs font-bold text-[#4D6468] transition-colors hover:text-edu-teal"
      >
        <ArrowLeft aria-hidden="true" className="h-3.5 w-3.5" />
        <span>Back to home</span>
      </Link>

      <SignUpForm nextPath={safeNext} />
    </div>
  );
}

function AuthSkeleton() {
  return (
    <div className="mx-auto w-full max-w-md space-y-4">
      <div className="h-4 w-24 animate-pulse rounded bg-[#E6E1D6]" />
      <div className="h-[460px] animate-pulse rounded-2xl border border-[#E6E1D6] bg-white" />
    </div>
  );
}

export default function SignUpPage({
  searchParams,
}: {
  searchParams: Promise<{ next?: string }>;
}) {
  return (
    <div className="flex min-h-screen flex-col">
      <SiteHeader />
      <main className="flex flex-1 items-center justify-center px-4 py-12 sm:px-6 sm:py-16">
        <Suspense fallback={<AuthSkeleton />}>
          <SignUpContent searchParams={searchParams} />
        </Suspense>
      </main>
      <SiteFooter />
    </div>
  );
}

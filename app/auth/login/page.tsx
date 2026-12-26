import { Suspense } from "react";
import type { Metadata } from "next";
import { connection } from "next/server";
import Link from "next/link";
import { redirect } from "next/navigation";
import { ArrowLeft } from "lucide-react";
import { createClient } from "@/lib/supabase/server";
import { SiteHeader } from "@/components/site-header";
import { SiteFooter } from "@/components/site-footer";
import { LoginForm } from "@/components/login-form";

export const metadata: Metadata = {
  title: "Sign in — EDU Archive",
  description:
    "Sign in to submit studies, save bookmarks, or review submissions.",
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

function getNextHint(nextPath: string): string | null {
  if (nextPath.startsWith("/upload")) {
    return "Sign in to submit your study and track its review status.";
  }
  if (nextPath.startsWith("/admin")) {
    return "Sign in with your adviser or admin account to open the review queue.";
  }
  if (nextPath.startsWith("/bookmarks")) {
    return "Sign in to view the studies you saved.";
  }
  return null;
}

async function LoginContent({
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

  const nextHint = getNextHint(safeNext);

  return (
    <div className="mx-auto w-full max-w-md space-y-4">
      <Link
        href="/"
        className="inline-flex items-center gap-1.5 text-xs font-bold text-[#4D6468] transition-colors hover:text-edu-teal"
      >
        <ArrowLeft aria-hidden="true" className="h-3.5 w-3.5" />
        <span>Back to home</span>
      </Link>

      {nextHint && (
        <div className="rounded-xl border border-[#CBE0DC] bg-edu-mint px-4 py-3 text-xs font-semibold text-edu-teal">
          {nextHint}
        </div>
      )}

      <LoginForm nextPath={safeNext} />
    </div>
  );
}

function AuthSkeleton() {
  return (
    <div className="mx-auto w-full max-w-md space-y-4">
      <div className="h-4 w-24 animate-pulse rounded bg-[#E6E1D6]" />
      <div className="h-[380px] animate-pulse rounded-2xl border border-[#E6E1D6] bg-white" />
    </div>
  );
}

export default function LoginPage({
  searchParams,
}: {
  searchParams: Promise<{ next?: string }>;
}) {
  return (
    <div className="flex min-h-screen flex-col">
      <SiteHeader />
      <main className="flex flex-1 items-center justify-center px-4 py-12 sm:px-6 sm:py-16">
        <Suspense fallback={<AuthSkeleton />}>
          <LoginContent searchParams={searchParams} />
        </Suspense>
      </main>
      <SiteFooter />
    </div>
  );
}

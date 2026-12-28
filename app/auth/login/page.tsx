import { Suspense } from "react";
import type { Metadata } from "next";
import { connection } from "next/server";
import { redirect } from "next/navigation";
import { createClient } from "@/lib/supabase/server";
import { getAuthPanelData } from "@/lib/auth-panel";
import { AuthShell } from "@/components/auth-shell";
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

function getNextHint(nextPath: string): string {
  if (nextPath.startsWith("/upload")) {
    return "Sign in to submit your study and track its review status.";
  }
  if (nextPath.startsWith("/admin")) {
    return "Sign in with your adviser or admin account to open the admin pages.";
  }
  if (nextPath.startsWith("/bookmarks")) {
    return "Sign in to see the studies you saved.";
  }
  return "Students sign in to submit studies and save them. Advisers and admins sign in to review studies and open the admin pages.";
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

  // Start loading the archive numbers without blocking the sign-in form.
  const panel = getAuthPanelData();
  const nextHint = getNextHint(safeNext);

  return (
    <AuthShell panel={panel}>
      <LoginForm nextPath={safeNext} hint={nextHint} />
    </AuthShell>
  );
}

function AuthSkeleton() {
  return (
    <AuthShell>
      <div className="h-[500px] animate-pulse rounded-2xl bg-white shadow-[0_20px_50px_-24px_rgba(7,59,66,0.38)]" />
    </AuthShell>
  );
}

export default function LoginPage({
  searchParams,
}: {
  searchParams: Promise<{ next?: string }>;
}) {
  return (
    <Suspense fallback={<AuthSkeleton />}>
      <LoginContent searchParams={searchParams} />
    </Suspense>
  );
}

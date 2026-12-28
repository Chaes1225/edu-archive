import { Suspense } from "react";
import type { Metadata } from "next";
import { connection } from "next/server";
import { redirect } from "next/navigation";
import { createClient } from "@/lib/supabase/server";
import { getAuthPanelData } from "@/lib/auth-panel";
import { AuthShell } from "@/components/auth-shell";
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

  // Start loading the archive numbers without blocking the sign-up form.
  const panel = getAuthPanelData();

  return (
    <AuthShell panel={panel}>
      <SignUpForm nextPath={safeNext} />
    </AuthShell>
  );
}

function AuthSkeleton() {
  return (
    <AuthShell>
      <div className="h-[560px] animate-pulse rounded-2xl bg-white shadow-[0_20px_50px_-24px_rgba(7,59,66,0.38)]" />
    </AuthShell>
  );
}

export default function SignUpPage({
  searchParams,
}: {
  searchParams: Promise<{ next?: string }>;
}) {
  return (
    <Suspense fallback={<AuthSkeleton />}>
      <SignUpContent searchParams={searchParams} />
    </Suspense>
  );
}

import { Suspense, type ReactNode } from "react";
import type { Metadata } from "next";
import { connection } from "next/server";
import Link from "next/link";
import {
  ArrowRight,
  CheckCircle2,
  Clock,
  FileText,
  Lock,
  ShieldAlert,
  Users,
  XCircle,
} from "lucide-react";
import { createClient } from "@/lib/supabase/server";
import { SiteHeader } from "@/components/site-header";
import { SiteFooter } from "@/components/site-footer";
import { AdminHeader } from "@/components/admin-header";
import { AdminDenied } from "@/components/admin-denied";

export const metadata: Metadata = {
  title: "Admin Dashboard — EDU Archive",
  description:
    "See how many studies are waiting for review and manage account roles.",
};

type ProgramRelation = { code: string } | { code: string }[] | null;

type PendingStudyRow = {
  id: string;
  title: string | null;
  created_at: string | null;
  programs: ProgramRelation;
};

function getProgramCode(rel: ProgramRelation): string {
  if (!rel) return "COED";
  return Array.isArray(rel) ? (rel[0]?.code ?? "COED") : rel.code;
}

function formatDate(iso: string | null): string | null {
  if (!iso) return null;
  const date = new Date(iso);
  if (Number.isNaN(date.getTime())) return null;
  return date.toLocaleDateString("en-PH", {
    year: "numeric",
    month: "short",
    day: "numeric",
  });
}

function StatCard({
  label,
  value,
  icon,
  tone,
  href,
  linkLabel,
}: {
  label: string;
  value: string;
  icon: ReactNode;
  tone: string;
  href?: string;
  linkLabel?: string;
}) {
  const body = (
    <>
      <div className="flex items-start justify-between gap-3">
        <span className="text-[11px] font-bold uppercase tracking-[0.08em] text-[#5E7478]">
          {label}
        </span>
        <span
          className={`flex h-9 w-9 shrink-0 items-center justify-center rounded-xl ${tone}`}
        >
          {icon}
        </span>
      </div>
      <p className="mt-2 text-3xl font-extrabold tabular-nums tracking-tight text-edu-teal">
        {value}
      </p>
      {href && linkLabel && (
        <span className="mt-1.5 inline-flex items-center gap-1 text-[11px] font-bold text-edu-coral transition-colors group-hover:text-edu-teal">
          <span>{linkLabel}</span>
          <ArrowRight
            aria-hidden="true"
            className="h-3 w-3 transition-transform duration-200 group-hover:translate-x-0.5"
          />
        </span>
      )}
    </>
  );

  const baseClass =
    "rounded-2xl border border-[#E6E1D6] bg-white p-5 shadow-sm";

  if (!href) {
    return <div className={baseClass}>{body}</div>;
  }

  return (
    <Link
      href={href}
      className={`group block transition-all duration-200 hover:-translate-y-0.5 hover:border-edu-teal hover:shadow-md ${baseClass}`}
    >
      {body}
    </Link>
  );
}

async function AdminContent() {
  // Run on every request, not during prerender. Supabase auth reads the
  // current time, which Next.js does not allow while prerendering.
  await connection();
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) {
    return (
      <>
        <AdminHeader
          eyebrow="For advisers & admins"
          title="Admin dashboard"
          subtitle="A quick look at the archive and the accounts that use it."
          active="overview"
          showNav={false}
        />
        <AdminDenied
          icon={<Lock aria-hidden="true" className="h-5 w-5" />}
          title="Sign in to open the dashboard"
          message="Only adviser and admin accounts can open the admin dashboard."
          primary={{ href: "/auth/login?next=/admin", label: "Sign in" }}
          secondary={{ href: "/browse", label: "Browse studies" }}
        />
      </>
    );
  }

  const { data: myProfile } = await supabase
    .from("profiles")
    .select("id, full_name, role")
    .eq("id", user.id)
    .maybeSingle();

  const role = (myProfile?.role ?? "").toLowerCase();
  const isStaff = role === "admin" || role === "faculty";
  const isAdmin = role === "admin";

  if (!isStaff) {
    return (
      <>
        <AdminHeader
          eyebrow="For advisers & admins"
          title="Admin dashboard"
          subtitle="A quick look at the archive and the accounts that use it."
          active="overview"
          showNav={false}
        />
        <AdminDenied
          icon={<ShieldAlert aria-hidden="true" className="h-5 w-5" />}
          title="Adviser or admin access only"
          message="Your account cannot open the admin dashboard. You can track the studies you sent on the Submit a study page."
          primary={{ href: "/upload", label: "Go to Submit a study" }}
          secondary={{ href: "/browse", label: "Browse studies" }}
        />
      </>
    );
  }

  const [
    { count: pendingCount, error: pendingError },
    { count: publishedCount, error: publishedError },
    { count: rejectedCount, error: rejectedError },
    { count: accountsCount, error: accountsError },
    { data: pendingRows, error: listError },
  ] = await Promise.all([
    supabase
      .from("studies")
      .select("id", { count: "exact", head: true })
      .eq("status", "pending"),
    supabase
      .from("studies")
      .select("id", { count: "exact", head: true })
      .eq("status", "published"),
    supabase
      .from("studies")
      .select("id", { count: "exact", head: true })
      .eq("status", "rejected"),
    supabase.from("profiles").select("id", { count: "exact", head: true }),
    supabase
      .from("studies")
      .select("id, title, created_at, programs(code)")
      .eq("status", "pending")
      .order("created_at", { ascending: true })
      .limit(5),
  ]);

  const safePending = pendingError ? 0 : (pendingCount ?? 0);
  const safePublished = publishedError ? 0 : (publishedCount ?? 0);
  const safeRejected = rejectedError ? 0 : (rejectedCount ?? 0);
  const safeAccounts = accountsError ? null : (accountsCount ?? 0);
  const pendingList = (pendingRows ?? []) as PendingStudyRow[];

  const hasLoadError = Boolean(
    pendingError ||
      publishedError ||
      rejectedError ||
      accountsError ||
      listError,
  );

  return (
    <>
      <AdminHeader
        eyebrow="Admin dashboard"
        title="Overview"
        subtitle={
          safePending === 1
            ? "1 study is waiting for review."
            : `${safePending} studies are waiting for review.`
        }
        active="overview"
        isAdmin={isAdmin}
      />

      <section className="mx-auto max-w-6xl space-y-6 px-4 py-10 sm:px-6 sm:py-12">
        {hasLoadError && (
          <div className="rounded-xl border border-[#EBC6B5] bg-edu-peach px-4 py-3 text-xs font-medium text-edu-teal">
            Could not load some dashboard data right now. Please refresh the
            page.
          </div>
        )}

        {/* Key numbers */}
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
          <StatCard
            label="Waiting for review"
            value={String(safePending)}
            icon={<Clock aria-hidden="true" className="h-4 w-4" />}
            tone="bg-edu-gold text-edu-teal"
            href="/admin/reviews"
            linkLabel="Open review queue"
          />
          <StatCard
            label="Published"
            value={String(safePublished)}
            icon={<CheckCircle2 aria-hidden="true" className="h-4 w-4" />}
            tone="bg-edu-mint text-edu-teal"
            href="/admin/reviews?status=published"
            linkLabel="View published"
          />
          <StatCard
            label="Rejected"
            value={String(safeRejected)}
            icon={<XCircle aria-hidden="true" className="h-4 w-4" />}
            tone="bg-edu-peach text-edu-coral"
            href="/admin/reviews?status=rejected"
            linkLabel="View rejected"
          />
          <StatCard
            label="Accounts"
            value={safeAccounts === null ? "—" : String(safeAccounts)}
            icon={<Users aria-hidden="true" className="h-4 w-4" />}
            tone="bg-edu-cream-soft text-edu-teal"
            href={isAdmin ? "/admin/users" : undefined}
            linkLabel={isAdmin ? "Manage roles" : undefined}
          />
        </div>

        {/* Oldest waiting studies */}
        <div className="rounded-2xl border border-[#E6E1D6] bg-white shadow-sm">
          <div className="flex flex-wrap items-center justify-between gap-2 border-b border-[#EFEAE0] px-5 py-4 sm:px-6">
            <div>
              <h2 className="text-base font-extrabold tracking-tight text-edu-teal">
                Waiting for review
              </h2>
              <p className="mt-0.5 text-xs text-[#6B8083]">
                Oldest submissions come first.
              </p>
            </div>
            <Link
              href="/admin/reviews"
              className="inline-flex items-center gap-1 text-xs font-bold text-edu-coral transition-colors hover:text-edu-teal hover:underline"
            >
              <span>Open review queue</span>
              <ArrowRight aria-hidden="true" className="h-3.5 w-3.5" />
            </Link>
          </div>

          {pendingList.length === 0 ? (
            <div className="px-6 py-12 text-center">
              <FileText
                aria-hidden="true"
                className="mx-auto h-8 w-8 text-[#B8C7C8]"
              />
              <p className="mt-2.5 text-sm font-bold text-edu-teal">
                All caught up
              </p>
              <p className="mt-1 text-xs text-[#6B8083]">
                No studies are waiting for review right now.
              </p>
            </div>
          ) : (
            <ul className="divide-y divide-[#EFEAE0]">
              {pendingList.map((study) => {
                const submittedDate = formatDate(study.created_at);

                return (
                  <li key={study.id}>
                    <Link
                      href="/admin/reviews"
                      className="flex items-center justify-between gap-4 px-5 py-3.5 transition-colors hover:bg-edu-mint sm:px-6"
                    >
                      <div className="min-w-0">
                        <p className="truncate text-sm font-bold text-edu-teal">
                          {study.title || "Untitled study"}
                        </p>
                        <p className="mt-0.5 text-[11px] text-[#6B8083]">
                          {getProgramCode(study.programs)}
                          {submittedDate ? ` · Sent ${submittedDate}` : ""}
                        </p>
                      </div>
                      <ArrowRight
                        aria-hidden="true"
                        className="h-4 w-4 shrink-0 text-[#8A9AAC]"
                      />
                    </Link>
                  </li>
                );
              })}
            </ul>
          )}
        </div>
      </section>
    </>
  );
}

function AdminSkeleton() {
  return (
    <div>
      <div className="h-60 animate-pulse bg-edu-mint" />
      <div className="mx-auto max-w-6xl space-y-6 px-4 py-10 sm:px-6 sm:py-12">
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
          {[1, 2, 3, 4].map((item) => (
            <div
              key={item}
              className="h-32 animate-pulse rounded-2xl border border-[#E6E1D6] bg-white"
            />
          ))}
        </div>
        <div className="h-64 animate-pulse rounded-2xl border border-[#E6E1D6] bg-white" />
      </div>
    </div>
  );
}

export default function AdminOverviewPage() {
  return (
    <div className="flex min-h-screen flex-col">
      <SiteHeader />
      <main className="flex-1">
        <Suspense fallback={<AdminSkeleton />}>
          <AdminContent />
        </Suspense>
      </main>
      <SiteFooter />
    </div>
  );
}

import { Suspense } from "react";
import type { Metadata } from "next";
import { connection } from "next/server";
import Link from "next/link";
import {
  ArrowRight,
  ArrowUpRight,
  CheckCircle2,
  Clock,
  FileText,
  Lock,
  ShieldAlert,
  XCircle,
} from "lucide-react";
import { createClient } from "@/lib/supabase/server";
import { SiteHeader } from "@/components/site-header";
import { SiteFooter } from "@/components/site-footer";
import { AdminReviewActions } from "@/components/admin-review-actions";

export const metadata: Metadata = {
  title: "Review Queue — EDU Archive",
  description:
    "Review submitted undergraduate research studies, preview PDFs, and approve or reject entries.",
};

type QueueTab = "pending" | "published" | "rejected" | "all";

type ProgramRelation = { code: string } | { code: string }[] | null;

type AreaRelation =
  | { sort_order: number; name: string }
  | { sort_order: number; name: string }[]
  | null;

type StudyQueueRow = {
  id: string;
  title: string | null;
  abstract: string | null;
  authors: string[] | null;
  adviser: string | null;
  keywords: string[] | null;
  school_year: string | null;
  year: number;
  file_path: string | null;
  file_name: string | null;
  file_size_bytes: number | null;
  uploaded_by: string | null;
  status: string | null;
  reviewed_at: string | null;
  created_at: string | null;
  programs: ProgramRelation;
  areas: AreaRelation;
};

type UploaderProfile = {
  id: string;
  full_name: string | null;
  email: string | null;
};

function parseTab(raw?: string): QueueTab {
  if (raw === "published" || raw === "rejected" || raw === "all") {
    return raw;
  }
  return "pending";
}

function getProgramCode(rel: ProgramRelation): string {
  if (!rel) return "COED";
  return Array.isArray(rel) ? (rel[0]?.code ?? "COED") : rel.code;
}

function getArea(
  rel: AreaRelation,
): { sort_order: number; name: string } | null {
  if (!rel) return null;
  return Array.isArray(rel) ? (rel[0] ?? null) : rel;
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

function formatFileSize(bytes: number | null): string | null {
  if (typeof bytes !== "number" || bytes <= 0) return null;
  if (bytes < 1024 * 1024) {
    return `${Math.max(1, Math.round(bytes / 1024))} KB`;
  }
  return `${(bytes / (1024 * 1024)).toFixed(1)} MB`;
}

function StatusBadge({ status }: { status: string | null }) {
  const normalized = (status ?? "pending").toLowerCase();

  if (normalized === "published") {
    return (
      <span className="inline-flex items-center gap-1 rounded-full bg-edu-mint px-2.5 py-0.5 text-[11px] font-bold text-edu-teal">
        <CheckCircle2 aria-hidden="true" className="h-3 w-3" />
        Published
      </span>
    );
  }

  if (normalized === "rejected") {
    return (
      <span className="inline-flex items-center gap-1 rounded-full bg-edu-peach px-2.5 py-0.5 text-[11px] font-bold text-edu-coral">
        <XCircle aria-hidden="true" className="h-3 w-3" />
        Rejected
      </span>
    );
  }

  return (
    <span className="inline-flex items-center gap-1 rounded-full bg-edu-gold px-2.5 py-0.5 text-[11px] font-bold text-edu-teal">
      <Clock aria-hidden="true" className="h-3 w-3" />
      Pending review
    </span>
  );
}

function PageHeader({ subtitle }: { subtitle: string }) {
  return (
    <section className="border-b border-[#CBE0DC] bg-edu-mint text-edu-teal">
      <div className="mx-auto max-w-6xl px-4 py-10 sm:px-6 sm:py-12">
        <nav aria-label="Breadcrumb" className="text-xs text-[#4D6468]">
          <Link href="/" className="font-medium text-edu-teal hover:underline">
            Home
          </Link>
          <span aria-hidden="true" className="mx-1.5">
            /
          </span>
          <span aria-current="page">Review queue</span>
        </nav>

        <p className="mt-4 text-[11px] font-bold uppercase tracking-[0.16em] text-edu-coral">
          For advisers &amp; admins
        </p>
        <h1 className="mt-2 text-3xl font-extrabold tracking-tight sm:text-4xl">
          Review queue
        </h1>
        <p className="mt-2 max-w-2xl text-sm text-[#4D6468] sm:text-base">
          {subtitle}
        </p>
      </div>
    </section>
  );
}

async function AdminContent({
  searchParams,
}: {
  searchParams: Promise<{ status?: string }>;
}) {
  const params = await searchParams;
  const activeTab = parseTab(params.status);

  // Run on every request, not during prerender. Supabase auth reads the
  // current time, which Next.js does not allow while prerendering.
  await connection();
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();

  // Signed-out state
  if (!user) {
    return (
      <>
        <PageHeader subtitle="Check submitted studies, preview PDFs, and approve or reject entries." />
        <section className="mx-auto max-w-6xl px-4 py-12 sm:px-6 sm:py-14">
          <div className="mx-auto max-w-lg rounded-2xl border border-[#E6E1D6] bg-white px-6 py-14 text-center shadow-sm">
            <span className="mx-auto flex h-12 w-12 items-center justify-center rounded-2xl bg-edu-peach text-edu-coral">
              <Lock aria-hidden="true" className="h-5 w-5" />
            </span>
            <h2 className="mt-4 text-lg font-extrabold tracking-tight text-edu-teal">
              Sign in to review studies
            </h2>
            <p className="mx-auto mt-1.5 max-w-sm text-xs leading-relaxed text-[#5E7478] sm:text-sm">
              Only adviser and admin accounts can open the review queue.
            </p>
            <div className="mt-6 flex flex-wrap items-center justify-center gap-3">
              <Link
                href="/auth/login?next=/admin"
                className="inline-flex items-center gap-1.5 rounded-full bg-edu-coral px-5 py-2.5 text-xs font-bold text-white shadow-sm transition-colors hover:bg-[#BE4528]"
              >
                <span>Sign in</span>
                <ArrowRight aria-hidden="true" className="h-3.5 w-3.5" />
              </Link>
              <Link
                href="/browse"
                className="inline-flex items-center rounded-full border border-[#CBE0DC] bg-edu-mint px-5 py-2.5 text-xs font-bold text-edu-teal transition-colors hover:border-edu-teal"
              >
                Browse studies
              </Link>
            </div>
          </div>
        </section>
      </>
    );
  }

  // Check role in public.profiles
  const { data: myProfile } = await supabase
    .from("profiles")
    .select("id, full_name, role")
    .eq("id", user.id)
    .maybeSingle();

  const role = (myProfile?.role ?? "").toLowerCase();
  const isStaff = role === "admin" || role === "faculty";

  if (!isStaff) {
    return (
      <>
        <PageHeader subtitle="Check submitted studies, preview PDFs, and approve or reject entries." />
        <section className="mx-auto max-w-6xl px-4 py-12 sm:px-6 sm:py-14">
          <div className="mx-auto max-w-lg rounded-2xl border border-[#E6E1D6] bg-white px-6 py-14 text-center shadow-sm">
            <span className="mx-auto flex h-12 w-12 items-center justify-center rounded-2xl bg-edu-peach text-edu-coral">
              <ShieldAlert aria-hidden="true" className="h-5 w-5" />
            </span>
            <h2 className="mt-4 text-lg font-extrabold tracking-tight text-edu-teal">
              Adviser or admin access only
            </h2>
            <p className="mx-auto mt-1.5 max-w-sm text-xs leading-relaxed text-[#5E7478] sm:text-sm">
              Your account cannot review other submissions. You can track the
              studies you sent on the Submit a study page.
            </p>
            <div className="mt-6 flex flex-wrap items-center justify-center gap-3">
              <Link
                href="/upload"
                className="inline-flex items-center gap-1.5 rounded-full bg-edu-teal px-5 py-2.5 text-xs font-bold text-edu-cream transition-colors hover:bg-edu-teal-dark"
              >
                <span>Go to Submit a study</span>
                <ArrowRight aria-hidden="true" className="h-3.5 w-3.5" />
              </Link>
              <Link
                href="/browse"
                className="inline-flex items-center rounded-full border border-[#CBE0DC] bg-edu-mint px-5 py-2.5 text-xs font-bold text-edu-teal transition-colors hover:border-edu-teal"
              >
                Browse studies
              </Link>
            </div>
          </div>
        </section>
      </>
    );
  }

  // Build study list query (oldest waiting first for pending queue)
  let listQuery = supabase
    .from("studies")
    .select(
      "id, title, abstract, authors, adviser, keywords, school_year, year, file_path, file_name, file_size_bytes, uploaded_by, status, reviewed_at, created_at, programs(code), areas(sort_order, name)",
    );

  if (activeTab !== "all") {
    listQuery = listQuery.eq("status", activeTab);
  }

  listQuery = listQuery.order("created_at", {
    ascending: activeTab === "pending",
  });

  // Fetch counts and active list in parallel
  const [
    { count: pendingCount, error: pendingCountError },
    { count: publishedCount, error: publishedCountError },
    { count: rejectedCount, error: rejectedCountError },
    { data: studyRows, error: listError },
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
    listQuery,
  ]);

  const studies = (studyRows ?? []) as StudyQueueRow[];
  const uploaderIds = Array.from(
    new Set(
      studies
        .map((row) => row.uploaded_by)
        .filter((id): id is string => Boolean(id)),
    ),
  );

  // Separate lookup for uploader names (gracefully skips if unavailable)
  const uploaderById = new Map<string, UploaderProfile>();
  if (uploaderIds.length > 0) {
    const { data: uploaderRows } = await supabase
      .from("profiles")
      .select("id, full_name, email")
      .in("id", uploaderIds);

    for (const row of (uploaderRows ?? []) as UploaderProfile[]) {
      uploaderById.set(row.id, row);
    }
  }

  const safePending = pendingCountError ? 0 : (pendingCount ?? 0);
  const safePublished = publishedCountError ? 0 : (publishedCount ?? 0);
  const safeRejected = rejectedCountError ? 0 : (rejectedCount ?? 0);
  const safeAll = safePending + safePublished + safeRejected;

  const tabs: { key: QueueTab; label: string; count: number; href: string }[] =
    [
      {
        key: "pending",
        label: "Pending review",
        count: safePending,
        href: "/admin",
      },
      {
        key: "published",
        label: "Published",
        count: safePublished,
        href: "/admin?status=published",
      },
      {
        key: "rejected",
        label: "Rejected",
        count: safeRejected,
        href: "/admin?status=rejected",
      },
      {
        key: "all",
        label: "All",
        count: safeAll,
        href: "/admin?status=all",
      },
    ];

  const hasLoadError = Boolean(
    pendingCountError || publishedCountError || rejectedCountError || listError,
  );

  const emptyMessage =
    activeTab === "pending"
      ? "All caught up — no studies are waiting for review right now."
      : activeTab === "published"
        ? "No studies have been approved yet."
        : activeTab === "rejected"
          ? "No rejected studies."
          : "No studies have been submitted yet.";

  return (
    <>
      <PageHeader
        subtitle={
          safePending === 1
            ? "1 study is waiting for review. Preview the PDF before approving."
            : `${safePending} studies are waiting for review. Preview each PDF before approving.`
        }
      />

      <section className="mx-auto max-w-6xl space-y-6 px-4 py-10 sm:px-6 sm:py-12">
        {hasLoadError && (
          <div className="rounded-xl border border-[#EBC6B5] bg-edu-peach px-4 py-3 text-xs font-medium text-edu-teal">
            Could not load some review data right now. Please refresh the page.
          </div>
        )}

        {/* Filter Tabs */}
        <nav
          aria-label="Filter studies by status"
          className="flex flex-wrap gap-2"
        >
          {tabs.map((tab) => {
            const isActive = activeTab === tab.key;
            return (
              <Link
                key={tab.key}
                href={tab.href}
                aria-current={isActive ? "page" : undefined}
                className={`inline-flex items-center gap-2 rounded-full border px-4 py-2 text-xs font-bold transition-colors ${
                  isActive
                    ? "border-edu-teal bg-edu-teal text-edu-cream"
                    : "border-[#E0DBD0] bg-white text-edu-teal hover:border-edu-teal hover:bg-edu-mint"
                }`}
              >
                <span>{tab.label}</span>
                <span
                  className={`rounded-full px-2 py-0.5 text-[11px] tabular-nums ${
                    isActive
                      ? "bg-white/15 text-edu-cream"
                      : "bg-edu-cream-soft text-edu-teal"
                  }`}
                >
                  {tab.count}
                </span>
              </Link>
            );
          })}
        </nav>

        {/* Queue Cards */}
        {studies.length === 0 && !listError ? (
          <div className="rounded-2xl border border-[#E6E1D6] bg-white px-6 py-16 text-center shadow-sm">
            <span className="mx-auto flex h-12 w-12 items-center justify-center rounded-2xl bg-edu-mint text-edu-teal">
              <FileText aria-hidden="true" className="h-5 w-5" />
            </span>
            <h2 className="mt-4 text-base font-extrabold text-edu-teal">
              Nothing here right now
            </h2>
            <p className="mx-auto mt-1.5 max-w-md text-xs text-[#6B8083] sm:text-sm">
              {emptyMessage}
            </p>
          </div>
        ) : (
          <ul className="edu-fade-up space-y-4">
            {studies.map((study) => {
              const programCode = getProgramCode(study.programs);
              const area = getArea(study.areas);
              const authors = Array.isArray(study.authors)
                ? study.authors.filter(Boolean)
                : [];
              const keywords = Array.isArray(study.keywords)
                ? study.keywords.filter(Boolean)
                : [];
              const submittedDate = formatDate(study.created_at);
              const reviewedDate = formatDate(study.reviewed_at);
              const sizeLabel = formatFileSize(study.file_size_bytes);
              const isPublished =
                (study.status ?? "").toLowerCase() === "published";
              const uploader = study.uploaded_by
                ? uploaderById.get(study.uploaded_by)
                : undefined;
              const uploaderLabel =
                uploader?.full_name?.trim() || uploader?.email?.trim() || null;
              const studyTitle = study.title || "Untitled study";

              return (
                <li
                  key={study.id}
                  className="space-y-4 rounded-2xl border border-[#E6E1D6] bg-white p-5 shadow-sm sm:p-6"
                >
                  {/* Top metadata row */}
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <div className="flex flex-wrap items-center gap-2 text-[11px] font-bold">
                      <StatusBadge status={study.status} />
                      <span className="rounded-full bg-edu-cream-soft px-2.5 py-0.5 uppercase tracking-[0.08em] text-edu-teal">
                        {programCode}
                      </span>
                      {area && (
                        <span className="rounded-full border border-[#E6E1D6] bg-[#FBF9F4] px-2.5 py-0.5 font-semibold text-[#4D6468]">
                          Area {String(area.sort_order).padStart(2, "0")}:{" "}
                          {area.name}
                        </span>
                      )}
                    </div>

                    {isPublished && (
                      <Link
                        href={`/studies/${study.id}`}
                        className="inline-flex items-center gap-1 text-xs font-bold text-edu-coral transition-colors hover:text-edu-teal hover:underline"
                      >
                        <span>Open live study</span>
                        <ArrowUpRight
                          aria-hidden="true"
                          className="h-3.5 w-3.5"
                        />
                      </Link>
                    )}
                  </div>

                  {/* Title & details */}
                  <div>
                    <h2 className="text-lg font-extrabold leading-snug tracking-tight text-edu-teal">
                      {studyTitle}
                    </h2>

                    <p className="mt-1.5 text-xs font-medium text-[#5E7478] sm:text-sm">
                      {authors.length > 0
                        ? authors.join(", ")
                        : "Unknown author"}
                      {study.adviser ? ` · Adviser: ${study.adviser}` : ""} ·{" "}
                      {study.school_year || study.year}
                    </p>

                    <p className="mt-1 text-xs text-[#6B8083]">
                      {uploaderLabel ? `Sent by ${uploaderLabel}` : "Submitted"}
                      {submittedDate ? ` on ${submittedDate}` : ""}
                      {reviewedDate ? ` · Last updated ${reviewedDate}` : ""}
                      {study.file_name
                        ? ` · ${study.file_name}${sizeLabel ? ` (${sizeLabel})` : ""}`
                        : ""}
                    </p>
                  </div>

                  {/* Optional expandable abstract & keywords */}
                  {(study.abstract || keywords.length > 0) && (
                    <details className="rounded-xl border border-[#EFEAE0] bg-[#FBF9F4] px-4 py-3">
                      <summary className="cursor-pointer text-xs font-bold text-edu-teal hover:text-edu-coral">
                        Read abstract
                      </summary>
                      {study.abstract && (
                        <p className="mt-2.5 whitespace-pre-line text-xs leading-relaxed text-[#4D6468] sm:text-sm">
                          {study.abstract}
                        </p>
                      )}
                      {keywords.length > 0 && (
                        <div className="mt-3 flex flex-wrap gap-1.5">
                          {keywords.map((keyword) => (
                            <span
                              key={keyword}
                              className="rounded-full bg-white px-2.5 py-0.5 text-[11px] font-medium text-[#4D6468] ring-1 ring-[#E0DBD0]"
                            >
                              {keyword}
                            </span>
                          ))}
                        </div>
                      )}
                    </details>
                  )}

                  {/* Preview, Approve, Reject, Move back to pending */}
                  <AdminReviewActions
                    studyId={study.id}
                    studyTitle={studyTitle}
                    filePath={study.file_path}
                    uploadedBy={study.uploaded_by}
                    currentStatus={study.status ?? "pending"}
                    reviewerId={user.id}
                  />
                </li>
              );
            })}
          </ul>
        )}
      </section>
    </>
  );
}

function AdminSkeleton() {
  return (
    <div>
      <div className="h-52 animate-pulse bg-edu-mint" />
      <div className="mx-auto max-w-6xl space-y-4 px-4 py-10 sm:px-6 sm:py-12">
        <div className="h-10 w-80 animate-pulse rounded-full bg-white" />
        <div className="h-44 animate-pulse rounded-2xl border border-[#E6E1D6] bg-white" />
        <div className="h-44 animate-pulse rounded-2xl border border-[#E6E1D6] bg-white" />
      </div>
    </div>
  );
}

export default function AdminPage({
  searchParams,
}: {
  searchParams: Promise<{ status?: string }>;
}) {
  return (
    <div className="flex min-h-screen flex-col">
      <SiteHeader />
      <main className="flex-1">
        <Suspense fallback={<AdminSkeleton />}>
          <AdminContent searchParams={searchParams} />
        </Suspense>
      </main>
      <SiteFooter />
    </div>
  );
}

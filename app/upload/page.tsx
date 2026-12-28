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
  XCircle,
} from "lucide-react";
import { createClient } from "@/lib/supabase/server";
import { SiteHeader } from "@/components/site-header";
import { SiteFooter } from "@/components/site-footer";
import { StudyUploadForm } from "@/components/study-upload-form";
import { StudentStudyActions } from "@/components/student-study-actions";

export const metadata: Metadata = {
  title: "Submit a Study — EDU Archive",
  description:
    "Upload your finished undergraduate research PDF and study details for review.",
};

type ProgramRelation = { code: string } | { code: string }[] | null;

type AreaRelation =
  | { sort_order: number; name: string }
  | { sort_order: number; name: string }[]
  | null;

type SubmittedStudy = {
  id: string;
  title: string | null;
  school_year: string | null;
  year: number;
  status: string | null;
  rejection_reason: string | null;
  file_path: string | null;
  created_at: string | null;
  programs: ProgramRelation;
  areas: AreaRelation;
};

function getProgramCode(rel: ProgramRelation): string {
  if (!rel) return "COED";
  return Array.isArray(rel) ? (rel[0]?.code ?? "COED") : rel.code;
}

function getAreaLabel(rel: AreaRelation): string | null {
  if (!rel) return null;
  const entry = Array.isArray(rel) ? rel[0] : rel;
  if (!entry) return null;
  return `Area ${String(entry.sort_order).padStart(2, "0")}`;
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

async function UploadContent() {
  // Run on every request, not during prerender. Supabase auth reads the
  // current time, which Next.js does not allow while prerendering.
  await connection();
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();

  // Signed-out state: clean prompt without redirect helper errors
  if (!user) {
    return (
      <>
        <section className="border-b border-[#CBE0DC] bg-edu-mint text-edu-teal">
          <div className="mx-auto max-w-6xl px-4 py-10 sm:px-6 sm:py-12">
            <nav aria-label="Breadcrumb" className="text-xs text-[#4D6468]">
              <Link
                href="/"
                className="font-medium text-edu-teal hover:underline"
              >
                Home
              </Link>
              <span aria-hidden="true" className="mx-1.5">
                /
              </span>
              <span aria-current="page">Submit a study</span>
            </nav>

            <p className="mt-4 text-[11px] font-bold uppercase tracking-[0.16em] text-edu-coral">
              Share your work
            </p>
            <h1 className="mt-2 text-3xl font-extrabold tracking-tight sm:text-4xl">
              Submit a study
            </h1>
            <p className="mt-2 max-w-2xl text-sm text-[#4D6468] sm:text-base">
              Upload your finished PDF and study details for review by an
              adviser or admin.
            </p>
          </div>
        </section>

        <section className="mx-auto max-w-6xl px-4 py-12 sm:px-6 sm:py-14">
          <div className="mx-auto max-w-lg rounded-2xl border border-[#E6E1D6] bg-white px-6 py-14 text-center shadow-sm">
            <span className="mx-auto flex h-12 w-12 items-center justify-center rounded-2xl bg-edu-peach text-edu-coral">
              <Lock aria-hidden="true" className="h-5 w-5" />
            </span>
            <h2 className="mt-4 text-lg font-extrabold tracking-tight text-edu-teal">
              Sign in to submit a study
            </h2>
            <p className="mx-auto mt-1.5 max-w-sm text-xs leading-relaxed text-[#5E7478] sm:text-sm">
              Sign in to upload your PDF and check when it gets approved.
            </p>
            <div className="mt-6 flex flex-wrap items-center justify-center gap-3">
              <Link
                href="/auth/login?next=/upload"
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

  // Load dropdown options and the signed-in user's own submissions in parallel
  const [
    { data: programs, error: programsError },
    { data: areas, error: areasError },
    { data: myStudies, error: studiesError },
  ] = await Promise.all([
    supabase
      .from("programs")
      .select("id, code, name")
      .order("id", { ascending: true }),
    supabase
      .from("areas")
      .select("id, slug, name, sort_order")
      .order("sort_order", { ascending: true }),
    supabase
      .from("studies")
      .select(
        "id, title, school_year, year, status, rejection_reason, file_path, created_at, programs(code), areas(sort_order, name)",
      )
      .eq("uploaded_by", user.id)
      .order("created_at", { ascending: false }),
  ]);

  const programList = programs ?? [];
  const areaList = areas ?? [];
  const submittedList = (myStudies ?? []) as SubmittedStudy[];
  const hasLoadError = Boolean(programsError || areasError || studiesError);

  return (
    <>
      {/* V4 Soft Mint Header */}
      <section className="border-b border-[#CBE0DC] bg-edu-mint text-edu-teal">
        <div className="mx-auto max-w-6xl px-4 py-10 sm:px-6 sm:py-12">
          <nav aria-label="Breadcrumb" className="text-xs text-[#4D6468]">
            <Link href="/" className="font-medium text-edu-teal hover:underline">
              Home
            </Link>
            <span aria-hidden="true" className="mx-1.5">
              /
            </span>
            <span aria-current="page">Submit a study</span>
          </nav>

          <p className="mt-4 text-[11px] font-bold uppercase tracking-[0.16em] text-edu-coral">
            Share your work
          </p>
          <h1 className="mt-2 text-3xl font-extrabold tracking-tight sm:text-4xl">
            Submit a study
          </h1>
          <p className="mt-2 max-w-2xl text-sm text-[#4D6468] sm:text-base">
            Add your finished PDF and study details below. An adviser or admin
            will review it before it goes live.
          </p>
        </div>
      </section>

      {/* Main Warm Cream Canvas: Upload form, then your submitted studies */}
      <div className="mx-auto max-w-4xl space-y-6 px-4 py-10 sm:px-6 sm:py-12">
        {hasLoadError && (
          <div className="rounded-xl border border-[#EBC6B5] bg-edu-peach px-4 py-3 text-xs font-medium text-edu-teal">
            Some page data could not load right now. Please refresh the page.
          </div>
        )}

        <StudyUploadForm
          userId={user.id}
          programs={programList}
          areas={areaList}
        />

        {/* User's own submissions */}
        <section
          aria-labelledby="submitted-heading"
          className="rounded-2xl border border-[#E6E1D6] bg-white p-6 shadow-sm sm:p-8"
        >
          <div className="flex flex-wrap items-end justify-between gap-2 border-b border-[#EFEAE0] pb-4">
            <div>
              <p className="text-[11px] font-bold uppercase tracking-[0.14em] text-edu-coral">
                Track status
              </p>
              <h2
                id="submitted-heading"
                className="mt-1 text-xl font-extrabold tracking-tight text-edu-teal"
              >
                Your submitted studies
              </h2>
            </div>
            {submittedList.length > 0 && (
              <span className="rounded-full bg-edu-cream-soft px-2.5 py-0.5 text-xs font-bold tabular-nums text-[#4D6468]">
                {submittedList.length}{" "}
                {submittedList.length === 1 ? "study" : "studies"}
              </span>
            )}
          </div>

          {submittedList.length === 0 ? (
            <div className="mt-5 rounded-xl border border-dashed border-[#DAD3C6] bg-[#FBF9F4] px-4 py-10 text-center">
              <FileText
                aria-hidden="true"
                className="mx-auto h-7 w-7 text-[#B8C7C8]"
              />
              <p className="mt-2 text-xs font-bold text-edu-teal">
                Nothing submitted yet
              </p>
              <p className="mt-1 text-[11px] text-[#6B8083]">
                When you submit a study, you can follow its status here.
              </p>
            </div>
          ) : (
            <ul className="mt-5 grid gap-3 sm:grid-cols-2">
              {submittedList.map((study) => {
                const normalizedStatus = (study.status ?? "").toLowerCase();
                const isPublished = normalizedStatus === "published";
                const isRejected = normalizedStatus === "rejected";
                const isPending = normalizedStatus === "pending";
                const areaLabel = getAreaLabel(study.areas);
                const submittedDate = formatDate(study.created_at);

                return (
                  <li
                    key={study.id}
                    className="flex flex-col rounded-xl border border-[#EFEAE0] bg-[#FBF9F4] p-4"
                  >
                    <div className="flex items-center justify-between gap-2">
                      <StatusBadge status={study.status} />
                      <span className="text-[11px] font-bold text-[#5E7478]">
                        {getProgramCode(study.programs)}
                      </span>
                    </div>

                    <p className="mt-2.5 text-sm font-bold leading-snug text-edu-teal">
                      {study.title || "Untitled study"}
                    </p>

                    <p className="mt-1 text-[11px] text-[#6B8083]">
                      {areaLabel ? `${areaLabel} · ` : ""}
                      {study.school_year || study.year}
                      {submittedDate ? ` · Sent ${submittedDate}` : ""}
                    </p>

                    {isRejected && (
                      <div className="mt-3 rounded-lg border border-[#EBC6B5] bg-[#FDF4EF] px-3 py-2.5">
                        <p className="text-[11px] font-bold text-edu-coral">
                          Why it was rejected
                        </p>
                        <p className="mt-0.5 whitespace-pre-line text-[11px] leading-relaxed text-edu-teal sm:text-xs">
                          {study.rejection_reason?.trim() ||
                            "The reviewer did not write a reason. Ask your adviser or admin for details."}
                        </p>
                      </div>
                    )}

                    {isPending && (
                      <StudentStudyActions
                        studyId={study.id}
                        studyTitle={study.title || "Untitled study"}
                        userId={user.id}
                        filePath={study.file_path}
                      />
                    )}

                    {isPublished && (
                      <Link
                        href={`/studies/${study.id}`}
                        className="mt-auto inline-flex items-center gap-1 self-start pt-3 text-xs font-bold text-edu-coral transition-colors hover:text-edu-teal hover:underline"
                      >
                        <span>View live study</span>
                        <ArrowUpRight
                          aria-hidden="true"
                          className="h-3.5 w-3.5"
                        />
                      </Link>
                    )}
                  </li>
                );
              })}
            </ul>
          )}
        </section>
      </div>
    </>
  );
}

function UploadSkeleton() {
  return (
    <div>
      <div className="h-52 animate-pulse bg-edu-mint" />
      <div className="mx-auto max-w-4xl space-y-6 px-4 py-10 sm:px-6">
        <div className="h-[560px] animate-pulse rounded-2xl border border-[#E6E1D6] bg-white" />
        <div className="h-56 animate-pulse rounded-2xl border border-[#E6E1D6] bg-white" />
      </div>
    </div>
  );
}

export default function UploadPage() {
  return (
    <div className="flex min-h-screen flex-col">
      <SiteHeader />
      <main className="flex-1">
        <Suspense fallback={<UploadSkeleton />}>
          <UploadContent />
        </Suspense>
      </main>
      <SiteFooter />
    </div>
  );
}

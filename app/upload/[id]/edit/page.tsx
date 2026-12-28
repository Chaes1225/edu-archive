import { Suspense } from "react";
import type { Metadata } from "next";
import { connection } from "next/server";
import Link from "next/link";
import { redirect } from "next/navigation";
import { ArrowLeft, Lock, Pencil } from "lucide-react";
import { createClient } from "@/lib/supabase/server";
import { SiteHeader } from "@/components/site-header";
import { SiteFooter } from "@/components/site-footer";
import { StudyUploadForm } from "@/components/study-upload-form";

export const metadata: Metadata = {
  title: "Edit study — EDU Archive",
  description: "Change the details or PDF of a study you sent while it waits for review.",
};

type EditPageParams = Promise<{ id: string }>;

type EditableStudyRow = {
  id: string;
  title: string | null;
  abstract: string | null;
  authors: string[] | null;
  adviser: string | null;
  keywords: string[] | null;
  school_year: string | null;
  year: number | null;
  program_id: number | string | null;
  area_id: number | string | null;
  file_path: string | null;
  file_name: string | null;
  file_size_bytes: number | null;
  status: string | null;
};

async function EditContent({ params }: { params: EditPageParams }) {
  const { id } = await params;
  const studyId = id.trim();

  await connection();
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) {
    redirect(`/auth/login?next=/upload/${encodeURIComponent(studyId)}/edit`);
  }

  const [
    { data: programs, error: programsError },
    { data: areas, error: areasError },
    { data: studyData, error: studyError },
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
        "id, title, abstract, authors, adviser, keywords, school_year, year, program_id, area_id, file_path, file_name, file_size_bytes, status",
      )
      .eq("id", studyId)
      .eq("uploaded_by", user.id)
      .maybeSingle(),
  ]);

  const study = studyData as EditableStudyRow | null;
  const canEdit =
    !studyError &&
    Boolean(study) &&
    (study?.status ?? "").toLowerCase() === "pending";
  const hasLoadError = Boolean(
    programsError || areasError || studyError || !study,
  );

  return (
    <>
      <section className="border-b border-[#CBE0DC] bg-edu-mint text-edu-teal">
        <div className="mx-auto max-w-6xl px-4 py-10 sm:px-6 sm:py-12">
          <nav aria-label="Breadcrumb" className="text-xs text-[#4D6468]">
            <Link href="/" className="font-medium text-edu-teal hover:underline">
              Home
            </Link>
            <span aria-hidden="true" className="mx-1.5">
              /
            </span>
            <Link
              href="/upload"
              className="font-medium text-edu-teal hover:underline"
            >
              Submit a study
            </Link>
            <span aria-hidden="true" className="mx-1.5">
              /
            </span>
            <span aria-current="page">Edit study</span>
          </nav>

          <h1 className="mt-4 text-3xl font-extrabold tracking-tight sm:text-4xl">
            Edit study
          </h1>
          <p className="mt-2 max-w-2xl text-sm text-[#4D6468] sm:text-base">
            Change the details or PDF of your study while it waits for review.
          </p>
        </div>
      </section>

      <div className="mx-auto max-w-4xl space-y-6 px-4 py-10 sm:px-6 sm:py-12">
        {hasLoadError && (
          <div className="rounded-xl border border-[#EBC6B5] bg-edu-peach px-4 py-3 text-xs font-medium text-edu-teal">
            Some page data could not load right now. Please go back to your
            submissions and try again.
          </div>
        )}

        {canEdit && study ? (
          <StudyUploadForm
            userId={user.id}
            programs={programs ?? []}
            areas={areas ?? []}
            study={study}
          />
        ) : study && !studyError ? (
          <div className="mx-auto max-w-lg rounded-2xl border border-[#E6E1D6] bg-white px-6 py-14 text-center shadow-sm">
            <span className="mx-auto flex h-12 w-12 items-center justify-center rounded-2xl bg-edu-peach text-edu-coral">
              <Lock aria-hidden="true" className="h-5 w-5" />
            </span>
            <h2 className="mt-4 text-lg font-extrabold tracking-tight text-edu-teal">
              This study can no longer be edited
            </h2>
            <p className="mx-auto mt-1.5 max-w-sm text-xs leading-relaxed text-[#5E7478] sm:text-sm">
              You can only edit a study while it is waiting for review. An
              adviser or admin has already checked this one.
            </p>
            <Link
              href="/upload"
              className="mt-6 inline-flex items-center gap-1.5 rounded-full bg-edu-coral px-5 py-2.5 text-xs font-bold text-white shadow-sm transition-colors hover:bg-[#BE4528]"
            >
              <ArrowLeft aria-hidden="true" className="h-3.5 w-3.5" />
              <span>Back to my submissions</span>
            </Link>
          </div>
        ) : !study && !studyError ? (
          <div className="mx-auto max-w-lg rounded-2xl border border-[#E6E1D6] bg-white px-6 py-14 text-center shadow-sm">
            <span className="mx-auto flex h-12 w-12 items-center justify-center rounded-2xl bg-edu-cream-soft text-edu-teal">
              <Pencil aria-hidden="true" className="h-5 w-5" />
            </span>
            <h2 className="mt-4 text-lg font-extrabold tracking-tight text-edu-teal">
              Study not found
            </h2>
            <p className="mx-auto mt-1.5 max-w-sm text-xs leading-relaxed text-[#5E7478] sm:text-sm">
              This study does not exist, or it belongs to another account.
            </p>
            <Link
              href="/upload"
              className="mt-6 inline-flex items-center gap-1.5 rounded-full bg-edu-coral px-5 py-2.5 text-xs font-bold text-white shadow-sm transition-colors hover:bg-[#BE4528]"
            >
              <ArrowLeft aria-hidden="true" className="h-3.5 w-3.5" />
              <span>Back to my submissions</span>
            </Link>
          </div>
        ) : null}
      </div>
    </>
  );
}

function EditSkeleton() {
  return (
    <div>
      <div className="h-52 animate-pulse bg-edu-mint" />
      <div className="mx-auto max-w-4xl space-y-6 px-4 py-10 sm:px-6">
        <div className="h-[560px] animate-pulse rounded-2xl border border-[#E6E1D6] bg-white" />
      </div>
    </div>
  );
}

export default function EditStudyPage({ params }: { params: EditPageParams }) {
  return (
    <div className="flex min-h-screen flex-col">
      <SiteHeader />
      <main className="flex-1">
        <Suspense fallback={<EditSkeleton />}>
          <EditContent params={params} />
        </Suspense>
      </main>
      <SiteFooter />
    </div>
  );
}

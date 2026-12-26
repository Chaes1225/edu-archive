import { Suspense } from "react";
import type { Metadata } from "next";
import { connection } from "next/server";
import Link from "next/link";
import {
  ArrowRight,
  ArrowUpRight,
  Bookmark,
  FileText,
  Lock,
} from "lucide-react";
import { createClient } from "@/lib/supabase/server";
import { SiteHeader } from "@/components/site-header";
import { SiteFooter } from "@/components/site-footer";
import { RemoveBookmarkButton } from "@/components/remove-bookmark-button";

export const metadata: Metadata = {
  title: "Saved Studies — EDU Archive",
  description:
    "View and manage your bookmarked undergraduate research studies from the College of Education at BISCAST.",
};

type BookmarkRow = {
  study_id: string;
  created_at: string | null;
};

type ProgramRelation = { code: string } | { code: string }[] | null;

type AreaRelation =
  | { slug: string; name: string; sort_order: number }
  | { slug: string; name: string; sort_order: number }[]
  | null;

type BookmarkedStudy = {
  id: string;
  title: string | null;
  abstract: string | null;
  authors: string[] | null;
  school_year: string | null;
  year: number;
  programs: ProgramRelation;
  areas: AreaRelation;
};

function getProgramCode(rel: ProgramRelation): string {
  if (!rel) return "COED";
  return Array.isArray(rel) ? (rel[0]?.code ?? "COED") : rel.code;
}

function getArea(
  rel: AreaRelation,
): { slug: string; name: string; sort_order: number } | null {
  if (!rel) return null;
  return Array.isArray(rel) ? (rel[0] ?? null) : rel;
}

function formatSavedDate(iso: string | null): string | null {
  if (!iso) return null;
  const date = new Date(iso);
  if (Number.isNaN(date.getTime())) return null;
  return date.toLocaleDateString("en-PH", {
    year: "numeric",
    month: "short",
    day: "numeric",
  });
}

async function BookmarksContent() {
  // Run on every request, not during prerender. Supabase auth reads the
  // current time, which Next.js does not allow while prerendering.
  await connection();
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();

  // Signed-out state: clean card with login link (no redirect helper issues)
  if (!user) {
    return (
      <>
        <section className="border-b border-[#CBE0DC] bg-edu-mint text-edu-teal">
          <div className="mx-auto max-w-6xl px-4 py-10 sm:px-6 sm:py-12">
            <nav
              aria-label="Breadcrumb"
              className="text-xs text-[#4D6468]"
            >
              <Link href="/" className="font-medium text-edu-teal hover:underline">
                Home
              </Link>
              <span aria-hidden="true" className="mx-1.5">
                /
              </span>
              <span aria-current="page">Saved studies</span>
            </nav>

            <p className="mt-4 text-[11px] font-bold uppercase tracking-[0.16em] text-edu-coral">
              Personal library
            </p>
            <h1 className="mt-2 text-3xl font-extrabold tracking-tight sm:text-4xl">
              Saved studies
            </h1>
            <p className="mt-2 max-w-2xl text-sm text-[#4D6468] sm:text-base">
              Keep track of undergraduate research studies you want to revisit
              and cite later.
            </p>
          </div>
        </section>

        <section className="mx-auto max-w-6xl px-4 py-12 sm:px-6 sm:py-14">
          <div className="mx-auto max-w-lg rounded-2xl border border-[#E6E1D6] bg-white px-6 py-14 text-center shadow-sm">
            <span className="mx-auto flex h-12 w-12 items-center justify-center rounded-2xl bg-edu-peach text-edu-coral">
              <Lock aria-hidden="true" className="h-5 w-5" />
            </span>
            <h2 className="mt-4 text-lg font-extrabold tracking-tight text-edu-teal">
              Sign in to view your saved studies
            </h2>
            <p className="mx-auto mt-1.5 max-w-sm text-xs leading-relaxed text-[#5E7478] sm:text-sm">
              Your bookmarks stay synced to your account so you can access them
              from any device.
            </p>
            <div className="mt-6 flex flex-wrap items-center justify-center gap-3">
              <Link
                href="/auth/login?next=/bookmarks"
                className="inline-flex items-center gap-1.5 rounded-full bg-edu-coral px-5 py-2.5 text-xs font-bold text-white shadow-sm transition-colors hover:bg-[#BE4528]"
              >
                <span>Sign in</span>
                <ArrowRight aria-hidden="true" className="h-3.5 w-3.5" />
              </Link>
              <Link
                href="/browse"
                className="inline-flex items-center rounded-full border border-[#CBE0DC] bg-edu-mint px-5 py-2.5 text-xs font-bold text-edu-teal transition-colors hover:border-edu-teal"
              >
                Browse archive
              </Link>
            </div>
          </div>
        </section>
      </>
    );
  }

  // Step 1: Fetch the signed-in user's bookmarked study IDs (newest first)
  const { data: bookmarkRows, error: bookmarksError } = await supabase
    .from("bookmarks")
    .select("study_id, created_at")
    .eq("user_id", user.id)
    .order("created_at", { ascending: false });

  const safeRows = (bookmarkRows ?? []) as BookmarkRow[];
  const studyIds = Array.from(
    new Set(safeRows.map((row) => row.study_id).filter(Boolean)),
  );
  const savedAtByStudyId = new Map<string, string | null>();
  for (const row of safeRows) {
    if (row.study_id && !savedAtByStudyId.has(row.study_id)) {
      savedAtByStudyId.set(row.study_id, row.created_at ?? null);
    }
  }

  // Step 2: Fetch matching published study details without relying on FK embed names
  let orderedStudies: BookmarkedStudy[] = [];
  let studiesError: unknown = null;

  if (!bookmarksError && studyIds.length > 0) {
    const { data: studyRows, error } = await supabase
      .from("studies")
      .select(
        "id, title, abstract, authors, school_year, year, programs(code), areas(slug, name, sort_order)",
      )
      .in("id", studyIds)
      .eq("status", "published");

    studiesError = error;

    const studyList = (studyRows ?? []) as BookmarkedStudy[];
    const studiesById = new Map<string, BookmarkedStudy>(
      studyList.map((study) => [study.id, study]),
    );

    orderedStudies = studyIds
      .map((id) => studiesById.get(id))
      .filter((study): study is BookmarkedStudy => Boolean(study));
  }

  const hasLoadError = Boolean(bookmarksError || studiesError);
  const countLabel =
    orderedStudies.length === 1
      ? "1 saved study"
      : `${orderedStudies.length} saved studies`;

  return (
    <>
      {/* V4 Soft Mint Header Banner */}
      <section className="border-b border-[#CBE0DC] bg-edu-mint text-edu-teal">
        <div className="mx-auto max-w-6xl px-4 py-10 sm:px-6 sm:py-12">
          <nav aria-label="Breadcrumb" className="text-xs text-[#4D6468]">
            <Link href="/" className="font-medium text-edu-teal hover:underline">
              Home
            </Link>
            <span aria-hidden="true" className="mx-1.5">
              /
            </span>
            <span aria-current="page">Saved studies</span>
          </nav>

          <p className="mt-4 text-[11px] font-bold uppercase tracking-[0.16em] text-edu-coral">
            Personal library
          </p>
          <h1 className="mt-2 text-3xl font-extrabold tracking-tight sm:text-4xl">
            Saved studies
          </h1>
          <p className="mt-2 max-w-2xl text-sm text-[#4D6468] sm:text-base">
            {hasLoadError
              ? "Your saved undergraduate research library."
              : `${countLabel} bookmarked for quick reading and citation.`}
          </p>
        </div>
      </section>

      {/* Main Warm Cream Canvas */}
      <section className="mx-auto max-w-6xl space-y-5 px-4 py-10 sm:px-6 sm:py-12">
        {hasLoadError && (
          <div className="rounded-xl border border-[#EBC6B5] bg-edu-peach px-4 py-3 text-xs font-medium text-edu-teal">
            Could not load your saved studies right now. Please refresh the
            page.
          </div>
        )}

        {orderedStudies.length === 0 && !hasLoadError ? (
          <div className="rounded-2xl border border-[#E6E1D6] bg-white px-6 py-16 text-center shadow-sm">
            <span className="mx-auto flex h-12 w-12 items-center justify-center rounded-2xl bg-edu-mint text-edu-teal">
              <Bookmark aria-hidden="true" className="h-5 w-5" />
            </span>
            <h2 className="mt-4 text-base font-extrabold text-edu-teal">
              No saved studies yet
            </h2>
            <p className="mx-auto mt-1.5 max-w-md text-xs leading-relaxed text-[#6B8083] sm:text-sm">
              Open any study record and click{" "}
              <span className="font-semibold text-edu-teal">Save study</span> to
              bookmark it here for later.
            </p>
            <div className="mt-6 flex flex-wrap items-center justify-center gap-3">
              <Link
                href="/browse"
                className="inline-flex items-center gap-1.5 rounded-full bg-edu-teal px-5 py-2.5 text-xs font-bold text-edu-cream transition-colors hover:bg-edu-teal-dark"
              >
                <span>Browse the archive</span>
                <ArrowRight aria-hidden="true" className="h-3.5 w-3.5" />
              </Link>
              <Link
                href="/research-areas"
                className="inline-flex items-center rounded-full border border-[#CBE0DC] bg-edu-mint px-5 py-2.5 text-xs font-bold text-edu-teal transition-colors hover:border-edu-teal"
              >
                Explore research areas
              </Link>
            </div>
          </div>
        ) : (
          <ul className="edu-fade-up space-y-3.5">
            {orderedStudies.map((study, index) => {
              const isPeach = index % 2 === 1;
              const programCode = getProgramCode(study.programs);
              const area = getArea(study.areas);
              const areaHref = area
                ? `/areas/${encodeURIComponent(area.slug)}?program=${encodeURIComponent(programCode)}`
                : null;
              const authors = Array.isArray(study.authors)
                ? study.authors.filter(Boolean)
                : [];
              const yearLabel = study.school_year || String(study.year);
              const savedDate = formatSavedDate(
                savedAtByStudyId.get(study.id) ?? null,
              );
              const studyTitle = study.title || "Untitled study";

              return (
                <li
                  key={study.id}
                  className="flex flex-col justify-between gap-4 rounded-2xl border border-[#E6E1D6] bg-white p-5 shadow-sm transition-all duration-200 hover:border-edu-teal hover:shadow-md sm:flex-row sm:items-start sm:p-6"
                >
                  <div className="flex min-w-0 flex-1 items-start gap-4">
                    <span
                      className={`mt-0.5 hidden h-11 w-11 shrink-0 items-center justify-center rounded-xl sm:flex ${
                        isPeach
                          ? "bg-edu-peach text-edu-coral"
                          : "bg-edu-mint text-edu-teal"
                      }`}
                    >
                      <FileText aria-hidden="true" className="h-5 w-5" />
                    </span>

                    <div className="min-w-0 flex-1">
                      <div className="flex flex-wrap items-center gap-2 text-[11px] font-bold">
                        <span
                          className={`rounded-full px-2.5 py-0.5 uppercase tracking-[0.08em] ${
                            isPeach
                              ? "bg-edu-peach text-edu-coral"
                              : "bg-edu-mint text-edu-teal"
                          }`}
                        >
                          {programCode}
                        </span>
                        {area && areaHref && (
                          <Link
                            href={areaHref}
                            className="rounded-full border border-[#E6E1D6] bg-[#FBF9F4] px-2.5 py-0.5 font-semibold text-[#4D6468] transition-colors hover:border-edu-teal hover:text-edu-teal"
                          >
                            Area {String(area.sort_order).padStart(2, "0")}:{" "}
                            {area.name}
                          </Link>
                        )}
                      </div>

                      <h2 className="mt-2.5 text-base font-extrabold leading-snug tracking-tight text-edu-teal sm:text-lg">
                        <Link
                          href={`/studies/${study.id}`}
                          className="transition-colors hover:text-edu-coral hover:underline"
                        >
                          {studyTitle}
                        </Link>
                      </h2>

                      <p className="mt-1.5 line-clamp-2 text-xs leading-relaxed text-[#5E7478] sm:text-sm">
                        {study.abstract || "No abstract provided."}
                      </p>

                      <p className="mt-3 text-xs font-medium text-[#6B8083]">
                        {authors.length > 0
                          ? authors.join(", ")
                          : "Unknown author"}{" "}
                        · {yearLabel}
                        {savedDate ? ` · Saved ${savedDate}` : ""}
                      </p>
                    </div>
                  </div>

                  {/* Actions kept outside the title link */}
                  <div className="flex shrink-0 items-center justify-end gap-2 sm:flex-col sm:items-end">
                    <Link
                      href={`/studies/${study.id}`}
                      aria-label={`Open ${studyTitle}`}
                      className="inline-flex h-8 items-center gap-1 rounded-full bg-edu-cream-soft px-3 text-xs font-bold text-edu-teal transition-colors hover:bg-edu-teal hover:text-edu-cream"
                    >
                      <span>Open</span>
                      <ArrowUpRight aria-hidden="true" className="h-3.5 w-3.5" />
                    </Link>

                    <RemoveBookmarkButton
                      studyId={study.id}
                      userId={user.id}
                      studyTitle={studyTitle}
                    />
                  </div>
                </li>
              );
            })}
          </ul>
        )}
      </section>
    </>
  );
}

function BookmarksSkeleton() {
  return (
    <div>
      <div className="h-52 animate-pulse bg-edu-mint" />
      <div className="mx-auto max-w-6xl space-y-4 px-4 py-10 sm:px-6 sm:py-12">
        <div className="h-36 animate-pulse rounded-2xl border border-[#E6E1D6] bg-white" />
        <div className="h-36 animate-pulse rounded-2xl border border-[#E6E1D6] bg-white" />
      </div>
    </div>
  );
}

export default function BookmarksPage() {
  return (
    <div className="flex min-h-screen flex-col">
      <SiteHeader />
      <main className="flex-1">
        <Suspense fallback={<BookmarksSkeleton />}>
          <BookmarksContent />
        </Suspense>
      </main>
      <SiteFooter />
    </div>
  );
}

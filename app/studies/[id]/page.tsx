import { Suspense } from "react";
import type { Metadata } from "next";
import { connection } from "next/server";
import Link from "next/link";
import { notFound } from "next/navigation";
import {
  ArrowLeft,
  ArrowUpRight,
  Calendar,
  FileText,
  GraduationCap,
  Layers,
  Tag,
  UserCheck,
} from "lucide-react";
import { createClient } from "@/lib/supabase/server";
import { SiteHeader } from "@/components/site-header";
import { SiteFooter } from "@/components/site-footer";
import { StudyActions } from "@/components/study-actions";
import { CitationBox } from "@/components/citation-box";
import { CopyGuard } from "@/components/copy-guard";

export async function generateMetadata({
  params,
}: {
  params: StudyPageParams;
}): Promise<Metadata> {
  const { id } = await params;
  const studyId = id.trim();

  try {
    const supabase = await createClient();
    const { data } = await supabase
      .from("studies")
      .select("title")
      .eq("id", studyId)
      .eq("status", "published")
      .maybeSingle();

    const title = data?.title?.trim();
    if (title) {
      return { title: `${title} — EDU Archive` };
    }
  } catch {
    // Use the generic title below if the lookup fails.
  }

  return {
    title: "Study Record — EDU Archive",
    description:
      "View study metadata, abstract, suggested citations, and full-text access for BISCAST College of Education undergraduate research.",
  };
}

type ProgramRelation =
  | { code: string; name: string | null }
  | { code: string; name: string | null }[]
  | null;

type AreaRelation =
  | { slug: string; name: string; sort_order: number }
  | { slug: string; name: string; sort_order: number }[]
  | null;

type StudyDetail = {
  id: string;
  area_id: number | string | null;
  program_id: number | string | null;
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
  created_at: string | null;
  programs: ProgramRelation;
  areas: AreaRelation;
};

type RelatedStudy = {
  id: string;
  title: string | null;
  authors: string[] | null;
  school_year: string | null;
  year: number;
  programs: { code: string } | { code: string }[] | null;
};

type StudyPageParams = Promise<{ id: string }>;

function getProgram(rel: ProgramRelation): { code: string; name: string } {
  if (!rel) return { code: "COED", name: "College of Education" };
  const entry = Array.isArray(rel) ? rel[0] : rel;
  return {
    code: entry?.code ?? "COED",
    name: entry?.name ?? "College of Education",
  };
}

function getArea(
  rel: AreaRelation,
): { slug: string; name: string; sort_order: number } | null {
  if (!rel) return null;
  return Array.isArray(rel) ? (rel[0] ?? null) : rel;
}

function getRelatedProgramCode(
  rel: { code: string } | { code: string }[] | null,
): string {
  if (!rel) return "COED";
  return Array.isArray(rel) ? (rel[0]?.code ?? "COED") : rel.code;
}

function formatFileSize(bytes: number | null): string | null {
  if (typeof bytes !== "number" || bytes <= 0) return null;
  if (bytes < 1024 * 1024) {
    return `${Math.max(1, Math.round(bytes / 1024))} KB`;
  }
  return `${(bytes / (1024 * 1024)).toFixed(1)} MB`;
}

// Show "name.docx.pdf" as "name.pdf". Display only; the stored path is not changed.
function cleanFileName(name: string): string {
  return name.replace(/\.docx\.pdf$/i, ".pdf");
}

function formatPublishedDate(iso: string | null): string | null {
  if (!iso) return null;
  const date = new Date(iso);
  if (Number.isNaN(date.getTime())) return null;
  return date.toLocaleDateString("en-PH", {
    year: "numeric",
    month: "long",
    day: "numeric",
  });
}

async function StudyDetailContent({ params }: { params: StudyPageParams }) {
  const { id } = await params;
  const studyId = id.trim();
  // Run on every request, not during prerender. Supabase auth reads the
  // current time, which Next.js does not allow while prerendering.
  await connection();
  const supabase = await createClient();

  // Fetch study record and current auth user in parallel
  const [
    { data: studyData, error: studyError },
    {
      data: { user },
    },
  ] = await Promise.all([
    supabase
      .from("studies")
      .select(
        "id, area_id, program_id, title, abstract, authors, adviser, keywords, school_year, year, file_path, file_name, file_size_bytes, created_at, programs(code, name), areas(slug, name, sort_order)",
      )
      .eq("id", studyId)
      .eq("status", "published")
      .maybeSingle(),
    supabase.auth.getUser(),
  ]);

  // Invalid UUID format or missing published record → 404
  if (studyError?.code === "22P02" || (!studyError && !studyData)) {
    notFound();
  }

  // Real database/network error → honest recovery state
  if (studyError || !studyData) {
    return (
      <section className="mx-auto max-w-6xl px-4 py-16 sm:px-6">
        <div className="rounded-2xl border border-[#EBC6B5] bg-edu-peach px-6 py-10 text-center text-edu-teal">
          <p className="text-sm font-bold">
            Unable to load this study record right now.
          </p>
          <p className="mt-1 text-xs text-[#634E46]">
            Please refresh the page or return to the archive.
          </p>
          <Link
            href="/browse"
            className="mt-4 inline-flex rounded-full bg-edu-teal px-4 py-2 text-xs font-semibold text-edu-cream hover:bg-edu-teal-dark"
          >
            Back to Browse
          </Link>
        </div>
      </section>
    );
  }

  const study = studyData as StudyDetail;
  const program = getProgram(study.programs);
  const area = getArea(study.areas);
  const authors = Array.isArray(study.authors)
    ? study.authors.map((a) => a.trim()).filter(Boolean)
    : [];
  const keywords = Array.isArray(study.keywords)
    ? study.keywords.map((k) => k.trim()).filter(Boolean)
    : [];
  const yearLabel = study.school_year || String(study.year);
  const formattedSize = formatFileSize(study.file_size_bytes);
  const formattedDate = formatPublishedDate(study.created_at);
  const areaNum = area ? String(area.sort_order).padStart(2, "0") : null;
  const areaHref = area
    ? `/areas/${encodeURIComponent(area.slug)}?program=${encodeURIComponent(program.code)}`
    : null;

  // Check bookmark state (signed-in users) and fetch up to 3 related studies
  const [bookmarkResult, relatedResult] = await Promise.all([
    user
      ? supabase
          .from("bookmarks")
          .select("study_id")
          .eq("user_id", user.id)
          .eq("study_id", study.id)
          .maybeSingle()
      : Promise.resolve({ data: null }),
    study.area_id != null
      ? supabase
          .from("studies")
          .select("id, title, authors, school_year, year, programs(code)")
          .eq("area_id", study.area_id)
          .eq("status", "published")
          .neq("id", study.id)
          .order("created_at", { ascending: false })
          .limit(3)
      : Promise.resolve({ data: [] }),
  ]);

  const initialSaved = Boolean(bookmarkResult.data);
  const relatedStudies = (relatedResult.data ?? []) as RelatedStudy[];

  return (
    <>
      {/* V4 Soft Mint Record Header */}
      <section className="border-b border-[#CBE0DC] bg-edu-mint text-edu-teal">
        <div className="mx-auto max-w-6xl px-4 py-7 sm:px-6 sm:py-12">
          {/* Breadcrumb */}
          <nav
            aria-label="Breadcrumb"
            className="flex flex-wrap items-center gap-1.5 text-xs text-[#4D6468]"
          >
            <Link
              href="/"
              className="font-medium text-edu-teal hover:underline"
            >
              Home
            </Link>
            <span aria-hidden="true">/</span>
            {area && areaHref ? (
              <>
                <Link
                  href="/browse"
                  className="font-medium text-edu-teal hover:underline"
                >
                  Browse
                </Link>
                <span aria-hidden="true">/</span>
                <Link
                  href={areaHref}
                  className="font-medium text-edu-teal hover:underline"
                >
                  Area {areaNum}
                </Link>
                <span aria-hidden="true">/</span>
              </>
            ) : (
              <>
                <Link
                  href="/browse"
                  className="font-medium text-edu-teal hover:underline"
                >
                  Browse
                </Link>
                <span aria-hidden="true">/</span>
              </>
            )}
            <span aria-current="page">Study record</span>
          </nav>

          {/* Taxonomy badges */}
          <div className="mt-4 flex flex-wrap items-center gap-2">
            <span className="inline-flex items-center rounded-full bg-edu-teal px-3 py-0.5 text-[11px] font-bold uppercase tracking-[0.1em] text-edu-cream">
              {program.code}
            </span>
            {area && areaHref && (
              <Link
                href={areaHref}
                className="inline-flex items-center rounded-full border border-[#B7D3CE] bg-white px-3 py-0.5 text-[11px] font-semibold text-edu-teal transition-colors hover:border-edu-teal"
              >
                Area {areaNum}: {area.name}
              </Link>
            )}
          </div>

          {/* Title */}
          <h1 className="mt-4 max-w-4xl text-balance text-2xl font-extrabold leading-tight tracking-tight text-edu-teal sm:text-4xl">
            {study.title || "Untitled study"}
          </h1>

          {/* Authors & adviser */}
          <div className="mt-4 flex flex-wrap items-center gap-x-5 gap-y-2 text-sm text-[#3D6064]">
            <p className="font-semibold text-edu-teal">
              {authors.length > 0 ? authors.join(", ") : "Unknown author"}
            </p>
            <span
              aria-hidden="true"
              className="hidden text-[#9FB6B9] sm:inline"
            >
              ·
            </span>
            <span className="inline-flex items-center gap-1.5 text-xs font-medium sm:text-sm">
              <Calendar aria-hidden="true" className="h-4 w-4 text-edu-teal" />
              {yearLabel}
            </span>
            {study.adviser && (
              <>
                <span
                  aria-hidden="true"
                  className="hidden text-[#9FB6B9] sm:inline"
                >
                  ·
                </span>
                <span className="inline-flex items-center gap-1.5 text-xs font-medium sm:text-sm">
                  <UserCheck
                    aria-hidden="true"
                    className="h-4 w-4 text-edu-teal"
                  />
                  Adviser: {study.adviser}
                </span>
              </>
            )}
          </div>
        </div>
      </section>

      {/* Main Warm Cream Content Grid */}
      <div className="mx-auto grid max-w-6xl gap-5 px-4 py-7 sm:gap-6 sm:px-6 sm:py-10 lg:grid-cols-[1fr_320px] lg:gap-8 lg:py-12">
        {/* Left column: Abstract, Keywords, Inline Citation, Related */}
        <div className="edu-fade-up space-y-6">
          {/* Abstract */}
          <section
            aria-labelledby="abstract-heading"
            className="rounded-2xl border border-[#E6E1D6] bg-white p-5 shadow-sm sm:p-8"
          >
            <h2
              id="abstract-heading"
              className="text-xl font-extrabold tracking-tight text-edu-teal"
            >
              Abstract
            </h2>
            {user ? (
              <p className="mt-4 max-w-[68ch] whitespace-pre-line text-sm leading-relaxed text-[#3D5558] sm:text-[15px]">
                {study.abstract?.trim() || "No abstract provided for this study."}
              </p>
            ) : (
              <>
                <CopyGuard className="mt-4 max-w-[68ch] whitespace-pre-line text-sm leading-relaxed text-[#3D5558] sm:text-[15px]">
                  {study.abstract?.trim() || "No abstract provided for this study."}
                </CopyGuard>
                <p className="mt-4 text-pretty text-xs font-medium text-[#5E7478]">
                  Guests can read the abstract but cannot copy it. Sign in to
                  copy the abstract or citation, or to read the full PDF.
                </p>
              </>
            )}
          </section>

          {/* Clickable Keywords */}
          {keywords.length > 0 && (
            <section
              aria-labelledby="keywords-heading"
              className="rounded-2xl border border-[#E6E1D6] bg-white p-5 shadow-sm sm:p-6"
            >
              <div className="flex items-center gap-2">
                <Tag aria-hidden="true" className="h-4 w-4 text-edu-coral" />
                <h2
                  id="keywords-heading"
                  className="text-sm font-extrabold uppercase tracking-[0.1em] text-edu-teal"
                >
                  Keywords
                </h2>
              </div>
              <div className="mt-3.5 flex flex-wrap gap-2">
                {keywords.map((keyword) => (
                  <Link
                    key={keyword.toLowerCase()}
                    href={`/browse?q=${encodeURIComponent(keyword)}`}
                    className="rounded-full border border-[#CBE0DC] bg-edu-mint px-3.5 py-1 text-xs font-semibold text-edu-teal transition-colors hover:border-edu-teal hover:bg-edu-teal hover:text-edu-cream"
                  >
                    {keyword}
                  </Link>
                ))}
              </div>
            </section>
          )}

          {/* Inline citation switcher (APA 7 | MLA 9 | Chicago | IEEE) */}
          <CitationBox
            title={study.title || "Untitled study"}
            authors={authors}
            year={study.year}
            canCopy={Boolean(user)}
            loginHref={`/auth/login?next=${encodeURIComponent(`/studies/${study.id}`)}`}
          />

          {/* Related studies in the same research area */}
          {relatedStudies.length > 0 && (
            <section aria-labelledby="related-heading" className="pt-2">
              <div className="flex items-baseline justify-between gap-2">
                <div>
                  <h2
                    id="related-heading"
                    className="text-xl font-extrabold tracking-tight text-edu-teal"
                  >
                    Related studies in Area {areaNum}
                  </h2>
                </div>
                {areaHref && (
                  <Link
                    href={areaHref}
                    className="text-xs font-bold text-edu-teal transition-colors hover:text-edu-coral"
                  >
                    View all →
                  </Link>
                )}
              </div>

              <div className="mt-4 grid gap-3 sm:grid-cols-2 lg:grid-cols-1">
                {relatedStudies.map((item) => {
                  const itemAuthors = Array.isArray(item.authors)
                    ? item.authors.filter(Boolean)
                    : [];
                  return (
                    <Link
                      key={item.id}
                      href={`/studies/${item.id}`}
                      className="group flex items-center justify-between gap-4 rounded-xl border border-[#E6E1D6] bg-white px-5 py-4 shadow-sm transition-all duration-200 hover:-translate-y-0.5 hover:border-edu-teal hover:shadow-md"
                    >
                      <div className="min-w-0">
                        <p className="text-[11px] font-bold uppercase tracking-[0.12em] text-[#2D6E75]">
                          {getRelatedProgramCode(item.programs)} ·{" "}
                          {item.school_year || item.year}
                        </p>
                        <p className="mt-1 truncate text-sm font-bold text-edu-teal group-hover:underline">
                          {item.title || "Untitled study"}
                        </p>
                        <p className="mt-0.5 truncate text-xs text-[#5E7478]">
                          {itemAuthors.length > 0
                            ? itemAuthors.join(", ")
                            : "Unknown author"}
                        </p>
                      </div>
                      <ArrowUpRight
                        aria-hidden="true"
                        className="h-4 w-4 shrink-0 text-[#5E7478] transition-colors group-hover:text-edu-coral"
                      />
                    </Link>
                  );
                })}
              </div>
            </section>
          )}
        </div>

        {/* Right column: Sticky action & record metadata card */}
        <aside className="space-y-4 lg:sticky lg:top-24 lg:self-start">
          <div className="rounded-2xl border border-[#E6E1D6] bg-white p-5 shadow-sm sm:p-6">
            <p className="text-[11px] font-bold uppercase tracking-[0.14em] text-edu-coral">
              Full text &amp; library
            </p>
            <div className="mt-4">
              <StudyActions
                studyId={study.id}
                filePath={user ? study.file_path : null}
                hasFile={Boolean(study.file_path?.trim())}
                userId={user?.id ?? null}
                initialSaved={initialSaved}
              />
            </div>

            <div className="my-6 border-t border-[#EFEAE0]" />

            <p className="text-[11px] font-bold uppercase tracking-[0.14em] text-[#5E7478]">
              Record details
            </p>
            <dl className="mt-3.5 space-y-3 text-xs">
              <div className="flex items-start gap-2.5">
                <GraduationCap
                  aria-hidden="true"
                  className="mt-0.5 h-4 w-4 shrink-0 text-edu-teal"
                />
                <div>
                  <dt className="font-semibold text-[#5E7478]">Program</dt>
                  <dd className="mt-0.5 font-bold text-edu-teal">
                    {program.code}
                    {program.name ? ` — ${program.name}` : ""}
                  </dd>
                </div>
              </div>

              {area && areaHref && (
                <div className="flex items-start gap-2.5">
                  <Layers
                    aria-hidden="true"
                    className="mt-0.5 h-4 w-4 shrink-0 text-edu-teal"
                  />
                  <div>
                    <dt className="font-semibold text-[#5E7478]">
                      Research area
                    </dt>
                    <dd className="mt-0.5 font-bold text-edu-teal">
                      <Link
                        href={areaHref}
                        className="hover:text-edu-coral hover:underline"
                      >
                        Area {areaNum}: {area.name}
                      </Link>
                    </dd>
                  </div>
                </div>
              )}

              <div className="flex items-start gap-2.5">
                <Calendar
                  aria-hidden="true"
                  className="mt-0.5 h-4 w-4 shrink-0 text-edu-teal"
                />
                <div>
                  <dt className="font-semibold text-[#5E7478]">School year</dt>
                  <dd className="mt-0.5 font-bold text-edu-teal">{yearLabel}</dd>
                </div>
              </div>

              {study.file_name && (
                <div className="flex items-start gap-2.5">
                  <FileText
                    aria-hidden="true"
                    className="mt-0.5 h-4 w-4 shrink-0 text-edu-teal"
                  />
                  <div className="min-w-0">
                    <dt className="font-semibold text-[#5E7478]">Document</dt>
                    <dd className="mt-0.5 font-bold text-edu-teal">
                      <span className="block break-words [overflow-wrap:anywhere]">
                        {cleanFileName(study.file_name)}
                      </span>
                      {formattedSize && (
                        <span className="mt-0.5 block whitespace-nowrap text-[11px] font-semibold text-[#5E7478]">
                          {formattedSize}
                        </span>
                      )}
                    </dd>
                  </div>
                </div>
              )}

              {formattedDate && (
                <div className="border-t border-[#EFEAE0] pt-3 text-xs text-[#5E7478]">
                  Archived on{" "}
                  <span className="font-semibold text-edu-teal">
                    {formattedDate}
                  </span>
                </div>
              )}
            </dl>
          </div>

          <Link
            href={`/browse?program=${encodeURIComponent(program.code)}`}
            className="flex items-center justify-center gap-2 rounded-xl border border-[#E6E1D6] bg-[#FBF9F4] px-4 py-3 text-xs font-bold text-edu-teal transition-colors hover:border-edu-teal hover:bg-edu-teal hover:text-edu-cream"
          >
            <ArrowLeft aria-hidden="true" className="h-3.5 w-3.5" />
            <span>Back to {program.code} studies</span>
          </Link>
        </aside>
      </div>
    </>
  );
}

function StudyDetailSkeleton() {
  return (
    <div>
      <div className="h-56 animate-pulse bg-edu-mint" />
      <div className="mx-auto grid max-w-6xl gap-6 px-4 py-10 sm:px-6 lg:grid-cols-[1fr_320px]">
        <div className="space-y-6">
          <div className="h-56 animate-pulse rounded-2xl border border-[#E6E1D6] bg-white" />
          <div className="h-44 animate-pulse rounded-2xl border border-[#E6E1D6] bg-white" />
        </div>
        <div className="h-80 animate-pulse rounded-2xl border border-[#E6E1D6] bg-white" />
      </div>
    </div>
  );
}

export default function StudyDetailPage({
  params,
}: {
  params: StudyPageParams;
}) {
  return (
    <div className="flex min-h-screen flex-col">
      <SiteHeader />
      <main className="flex-1">
        <Suspense fallback={<StudyDetailSkeleton />}>
          <StudyDetailContent params={params} />
        </Suspense>
      </main>
      <SiteFooter />
    </div>
  );
}

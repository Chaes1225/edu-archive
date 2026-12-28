import { Suspense } from "react";
import type { Metadata } from "next";
import { connection } from "next/server";
import Link from "next/link";
import { notFound } from "next/navigation";
import { ArrowUpRight, FileText } from "lucide-react";
import { createClient } from "@/lib/supabase/server";
import { SiteHeader } from "@/components/site-header";
import { SiteFooter } from "@/components/site-footer";

export const metadata: Metadata = {
  title: "Research Area — EDU Archive",
  description:
    "Explore published education research studies by research area and teacher-education program.",
};

type Area = {
  id: number | string;
  slug: string;
  name: string;
  sort_order: number;
};

type Program = {
  id: number | string;
  code: string;
  name: string | null;
};

type ProgramRelation = { code: string } | { code: string }[] | null;

type AreaStudy = {
  id: string;
  title: string;
  abstract: string | null;
  authors: string[] | null;
  research_type: string | null;
  school_year: string | null;
  year: number;
  program_id: number | string | null;
  programs: ProgramRelation;
};

type AreaPageParams = Promise<{ slug: string }>;
type AreaPageSearchParams = Promise<{ program?: string | string[] }>;

function getProgramCode(program: ProgramRelation): string {
  if (!program) return "COED";
  return Array.isArray(program) ? (program[0]?.code ?? "COED") : program.code;
}

function safeDecode(value: string): string {
  try {
    return decodeURIComponent(value);
  } catch {
    return value;
  }
}

async function AreaContent({
  params,
  searchParams,
}: {
  params: AreaPageParams;
  searchParams: AreaPageSearchParams;
}) {
  const [{ slug: rawSlug }, resolvedSearchParams] = await Promise.all([
    params,
    searchParams,
  ]);

  const slug = safeDecode(rawSlug).trim().toLowerCase();
  const rawProgram = Array.isArray(resolvedSearchParams.program)
    ? resolvedSearchParams.program[0]
    : resolvedSearchParams.program;
  const requestedCode = safeDecode(rawProgram ?? "").trim().toUpperCase();

  // Run on every request, not during prerender. Supabase auth reads the
  // current time, which Next.js does not allow while prerendering.
  await connection();
  const supabase = await createClient();

  // Fetch areas, programs, and published IDs for live counts in parallel
  const [
    { data: areas, error: areasError },
    { data: programs, error: programsError },
    { data: publishedRefs, error: countsError },
  ] = await Promise.all([
    supabase
      .from("areas")
      .select("id, slug, name, sort_order")
      .order("sort_order", { ascending: true }),
    supabase
      .from("programs")
      .select("id, code, name")
      .order("id", { ascending: true }),
    supabase
      .from("studies")
      .select("area_id, program_id")
      .eq("status", "published"),
  ]);

  const areaList = (areas ?? []) as Area[];
  const programList = (programs ?? []) as Program[];
  const refList = publishedRefs ?? [];

  // Show a clean 404 only when areas loaded properly and the slug doesn't match
  const currentArea = areaList.find((area) => area.slug.toLowerCase() === slug);
  if (!areasError && !currentArea) {
    notFound();
  }

  // Fallback state if the areas query itself failed
  if (areasError || !currentArea) {
    return (
      <section className="mx-auto max-w-6xl px-4 py-16 sm:px-6">
        <div className="rounded-2xl border border-[#EBC6B5] bg-edu-peach px-6 py-10 text-center text-edu-teal">
          <p className="text-sm font-bold">
            Unable to load this research area right now.
          </p>
          <p className="mt-1 text-xs text-[#634E46]">
            Please refresh the page or return to the Research Areas hub.
          </p>
          <Link
            href="/research-areas"
            className="mt-4 inline-flex rounded-full bg-edu-teal px-4 py-2 text-xs font-semibold text-edu-cream hover:bg-edu-teal-dark"
          >
            Back to Research Areas
          </Link>
        </div>
      </section>
    );
  }

  // Match optional ?program=CODE safely (unknown codes fall back to All programs)
  const activeProgram = requestedCode
    ? programList.find((p) => p.code.toUpperCase() === requestedCode) ?? null
    : null;
  const isFiltered = Boolean(activeProgram);

  // Build detailed query for the current area (+ active program filter if chosen)
  let studyQuery = supabase
    .from("studies")
    .select(
      "id, title, abstract, authors, research_type, school_year, year, program_id, programs(code)",
    )
    .eq("area_id", currentArea.id)
    .eq("status", "published")
    .order("created_at", { ascending: false });

  if (activeProgram) {
    studyQuery = studyQuery.eq("program_id", activeProgram.id);
  }

  const { data: studies, error: studiesError } = await studyQuery;
  const studyList = (studies ?? []) as AreaStudy[];
  const hasLoadError = Boolean(programsError || countsError || studiesError);

  // Compute live counts for (a) current area by program and (b) sidebar areas under active filter
  const currentAreaKey = String(currentArea.id);
  const currentAreaProgramCounts = new Map<string, number>();
  let currentAreaAllProgramsCount = 0;
  const sidebarAreaCounts = new Map<string, number>();

  for (const ref of refList) {
    const refAreaKey = ref.area_id != null ? String(ref.area_id) : null;
    const refProgramKey =
      ref.program_id != null ? String(ref.program_id) : null;

    if (refAreaKey === currentAreaKey) {
      currentAreaAllProgramsCount += 1;
      if (refProgramKey) {
        currentAreaProgramCounts.set(
          refProgramKey,
          (currentAreaProgramCounts.get(refProgramKey) ?? 0) + 1,
        );
      }
    }

    const matchesActiveProgram =
      !activeProgram || refProgramKey === String(activeProgram.id);
    if (matchesActiveProgram && refAreaKey) {
      sidebarAreaCounts.set(
        refAreaKey,
        (sidebarAreaCounts.get(refAreaKey) ?? 0) + 1,
      );
    }
  }

  const numLabel = String(currentArea.sort_order).padStart(2, "0");
  const baseAreaPath = `/areas/${encodeURIComponent(currentArea.slug)}`;
  const hubHref = activeProgram
    ? `/research-areas?program=${encodeURIComponent(activeProgram.code)}`
    : "/research-areas";

  const studyCountLabel =
    studyList.length === 1 ? "1 study" : `${studyList.length} studies`;

  return (
    <>
      {/* Dynamic V4 Banner: Soft Mint (All programs) <-> Deep Teal (Specific program) */}
      <section
        className={`border-b transition-colors duration-300 ${
          isFiltered
            ? "border-[#0B4A53] bg-edu-teal text-edu-cream"
            : "border-[#CBE0DC] bg-edu-mint text-edu-teal"
        }`}
      >
        <div className="mx-auto max-w-6xl px-4 py-7 sm:px-6 sm:py-12">
          {/* Breadcrumb */}
          <nav
            aria-label="Breadcrumb"
            className={`text-xs ${isFiltered ? "text-edu-cream-soft" : "text-[#4D6468]"}`}
          >
            <Link
              href="/"
              className={`font-medium transition-colors hover:underline ${
                isFiltered ? "text-edu-cream hover:text-edu-gold" : "text-edu-teal"
              }`}
            >
              Home
            </Link>
            <span aria-hidden="true" className="mx-1.5">
              /
            </span>
            <Link
              href={hubHref}
              className={`font-medium transition-colors hover:underline ${
                isFiltered ? "text-edu-cream hover:text-edu-gold" : "text-edu-teal"
              }`}
            >
              Research Areas
            </Link>
            <span aria-hidden="true" className="mx-1.5">
              /
            </span>
            <span aria-current="page">Area {numLabel}</span>
          </nav>

          {activeProgram && (
            <div className="mb-3 mt-4 flex flex-wrap items-center gap-2">
              <span className="inline-flex items-center rounded-full bg-edu-gold px-3 py-0.5 text-[11px] font-bold uppercase tracking-[0.1em] text-edu-teal">
                {activeProgram.code}
              </span>
            </div>
          )}

          <h1 className="text-2xl font-extrabold tracking-tight sm:text-4xl">
            {currentArea.name}
          </h1>

          <p
            className={`mt-2 max-w-2xl text-pretty text-sm leading-relaxed ${
              isFiltered ? "text-edu-cream-soft" : "text-[#4D6468]"
            }`}
          >
            {activeProgram
              ? `Published studies from ${activeProgram.name || `the ${activeProgram.code} program`} tagged under this research area.`
              : "Explore published research records tagged under this research area, or filter by teacher-education program."}
          </p>

          {/* Program filter switcher scoped to the current area */}
          {programList.length > 0 && (
            <nav
              aria-label="Filter this research area by program"
              className="mt-5 flex flex-nowrap items-center gap-2 overflow-x-auto pb-1 [-ms-overflow-style:none] [scrollbar-width:none] sm:mt-6 sm:flex-wrap sm:overflow-visible sm:pb-0 [&::-webkit-scrollbar]:hidden"
            >
              <Link
                href={baseAreaPath}
                aria-current={!isFiltered ? "true" : undefined}
                className={`inline-flex shrink-0 items-center gap-2 whitespace-nowrap rounded-full px-3.5 py-1.5 text-xs font-bold transition-colors ${
                  !isFiltered
                    ? "bg-edu-teal text-edu-cream shadow-sm"
                    : "border border-white/20 bg-[#0B464E] text-edu-cream hover:border-edu-gold hover:text-edu-gold"
                }`}
              >
                <span>All programs</span>
                <span
                  className={`rounded-full px-1.5 py-0.5 text-[11px] font-bold tabular-nums ${
                    !isFiltered
                      ? "bg-white/15 text-edu-cream"
                      : "bg-white/10 text-edu-cream-soft"
                  }`}
                >
                  {currentAreaAllProgramsCount}
                </span>
              </Link>

              {programList.map((program) => {
                const isSelected = activeProgram?.id === program.id;
                const count =
                  currentAreaProgramCounts.get(String(program.id)) ?? 0;

                return (
                  <Link
                    key={program.id}
                    href={`${baseAreaPath}?program=${encodeURIComponent(program.code)}`}
                    aria-current={isSelected ? "true" : undefined}
                    className={`inline-flex shrink-0 items-center gap-2 whitespace-nowrap rounded-full px-3.5 py-1.5 text-xs font-bold uppercase tracking-wide transition-colors ${
                      isSelected
                        ? "bg-edu-gold text-edu-teal shadow-sm"
                        : isFiltered
                          ? "border border-white/20 bg-[#0B464E] text-edu-cream hover:border-edu-gold hover:text-edu-gold"
                          : "border border-[#B7D3CE] bg-white text-edu-teal hover:border-edu-teal"
                    }`}
                  >
                    <span>{program.code}</span>
                    <span
                      className={`rounded-full px-1.5 py-0.5 text-[11px] font-bold tabular-nums ${
                        isSelected
                          ? "bg-black/10 text-edu-teal"
                          : isFiltered
                            ? "bg-white/10 text-edu-cream-soft"
                            : "bg-edu-cream-soft text-[#4D6468]"
                      }`}
                    >
                      {count}
                    </span>
                  </Link>
                );
              })}
            </nav>
          )}
        </div>
      </section>

      {/* Main Warm Cream Canvas: Sticky 10-area sidebar + Study list */}
      <div className="mx-auto grid max-w-6xl gap-5 px-4 py-7 sm:gap-6 sm:px-6 sm:py-12 lg:grid-cols-[290px_1fr] lg:py-12">
        {/* Left sidebar: preserves ?program=CODE when hopping between clusters */}
        <aside className="min-w-0 lg:sticky lg:top-24 lg:self-start">
          <div className="rounded-2xl border border-[#E6E1D6] bg-white p-2.5 shadow-sm sm:p-3">
            <p className="px-2 pb-2 pt-1 text-[11px] font-bold uppercase tracking-[0.14em] text-edu-coral sm:px-3">
              Browse by research area
            </p>
            <ul className="flex gap-2 overflow-x-auto pb-0.5 [-ms-overflow-style:none] [scrollbar-width:none] lg:block lg:space-y-1 lg:overflow-visible lg:pb-0 [&::-webkit-scrollbar]:hidden">
              {areaList.map((area) => {
                const isActive = area.id === currentArea.id;
                const areaNum = String(area.sort_order).padStart(2, "0");
                const sidebarCount =
                  sidebarAreaCounts.get(String(area.id)) ?? 0;
                const areaHref = activeProgram
                  ? `/areas/${encodeURIComponent(area.slug)}?program=${encodeURIComponent(activeProgram.code)}`
                  : `/areas/${encodeURIComponent(area.slug)}`;

                return (
                  <li key={area.id} className="shrink-0 lg:shrink">
                    <Link
                      href={areaHref}
                      aria-current={isActive ? "page" : undefined}
                      className={`group flex items-center justify-between gap-2 whitespace-nowrap rounded-full px-3 py-2 text-xs font-semibold leading-snug transition-colors lg:items-start lg:whitespace-normal lg:rounded-xl lg:px-3 lg:py-2.5 ${
                        isActive
                          ? "bg-edu-teal text-edu-cream shadow-sm"
                          : "text-edu-teal hover:bg-edu-cream-soft"
                      }`}
                    >
                      <span className="flex min-w-0 items-start gap-2.5">
                        <span
                          className={`w-5 shrink-0 font-extrabold tabular-nums ${
                            isActive
                              ? "text-edu-gold"
                              : "text-edu-coral group-hover:text-edu-teal"
                          }`}
                        >
                          {areaNum}
                        </span>
                        <span className="min-w-0">{area.name}</span>
                      </span>

                      <span
                        className={`shrink-0 rounded-full px-1.5 py-0.5 text-[11px] font-bold tabular-nums ${
                          isActive
                            ? "bg-white/15 text-edu-cream"
                            : sidebarCount > 0
                              ? "bg-edu-mint text-edu-teal"
                              : "bg-edu-cream-soft text-[#4D6468]"
                        }`}
                      >
                        {sidebarCount}
                      </span>
                    </Link>
                  </li>
                );
              })}
            </ul>
          </div>
        </aside>

        {/* Right study list */}
        <section className="min-w-0 space-y-4">
          <div className="flex flex-col items-start gap-1.5 sm:flex-row sm:flex-wrap sm:items-center sm:justify-between sm:gap-2">
            <p className="text-xs font-semibold text-[#5E7478]">
              Showing <span className="font-bold text-edu-teal">{studyCountLabel}</span>{" "}
              in Area {numLabel}
              {activeProgram ? ` · ${activeProgram.code}` : " · All programs"}
            </p>
            <Link
              href={
                activeProgram
                  ? `/browse?program=${encodeURIComponent(activeProgram.code)}`
                  : "/browse"
              }
              className="text-xs font-bold text-edu-coral transition-colors hover:text-edu-teal"
            >
              Open full repository search →
            </Link>
          </div>

          {hasLoadError && (
            <div className="rounded-xl border border-[#EBC6B5] bg-edu-peach px-4 py-3 text-xs font-medium text-edu-teal">
              Some study records or counts could not be loaded right now. Try
              refreshing the page.
            </div>
          )}

          {studyList.length === 0 ? (
            <div className="rounded-2xl border border-[#E6E1D6] bg-white px-6 py-16 text-center shadow-sm">
              <FileText
                aria-hidden="true"
                className="mx-auto h-9 w-9 text-[#B8C7C8]"
              />
              <p className="mt-3 text-sm font-bold text-edu-teal">
                {activeProgram
                  ? `No published ${activeProgram.code} studies in Area ${numLabel} yet`
                  : `No published studies in Area ${numLabel} yet`}
              </p>
              <p className="mx-auto mt-1.5 max-w-md text-xs leading-relaxed text-[#5E7478]">
                {activeProgram && currentAreaAllProgramsCount > 0
                  ? `${currentAreaAllProgramsCount} ${currentAreaAllProgramsCount === 1 ? "study exists" : "studies exist"} in ${currentArea.name} under other programs.`
                  : `Research outputs tagged under ${currentArea.name} will appear here once approved by faculty or an admin.`}
              </p>

              <div className="mt-5 flex flex-wrap items-center justify-center gap-2.5">
                {activeProgram && (
                  <Link
                    href={baseAreaPath}
                    className="rounded-full bg-edu-teal px-4 py-2 text-xs font-semibold text-edu-cream transition-colors hover:bg-edu-teal-dark"
                  >
                    Show all programs in Area {numLabel}
                  </Link>
                )}
                <Link
                  href="/browse"
                  className="rounded-full border border-[#CBE0DC] bg-edu-mint px-4 py-2 text-xs font-semibold text-edu-teal transition-colors hover:bg-[#CBE0DC]"
                >
                  Browse all studies
                </Link>
              </div>
            </div>
          ) : (
            <ul className="edu-fade-up space-y-3.5">
              {studyList.map((study, index) => {
                const isPeach = index % 2 === 1;
                const authors =
                  Array.isArray(study.authors) && study.authors.length > 0
                    ? study.authors.join(", ")
                    : "Unknown author";
                const yearLabel = study.school_year || String(study.year);
                const programCode = getProgramCode(study.programs);

                return (
                  <li key={study.id}>
                    <Link
                      href={`/studies/${study.id}`}
                      className="group flex items-start justify-between gap-3 rounded-2xl border border-[#E6E1D6] bg-white p-4 shadow-sm transition-all duration-200 hover:-translate-y-0.5 hover:border-edu-teal hover:shadow-md sm:gap-4 sm:p-6"
                    >
                      <div className="flex min-w-0 flex-1 items-start gap-3 sm:gap-4">
                        <span
                          className={`mt-0.5 flex h-11 w-11 shrink-0 items-center justify-center rounded-xl ${
                            isPeach
                              ? "bg-edu-peach text-edu-coral"
                              : "bg-edu-mint text-edu-teal"
                          }`}
                        >
                          <FileText aria-hidden="true" className="h-5 w-5" />
                        </span>

                        <div className="min-w-0 flex-1">
                          <div className="flex flex-wrap items-center gap-2">
                            <span
                              className={`text-[11px] font-bold uppercase tracking-[0.1em] ${
                                isPeach ? "text-edu-coral" : "text-[#2D6E75]"
                              }`}
                            >
                              {study.research_type || "Research"}
                            </span>
                            <span
                              aria-hidden="true"
                              className="text-xs text-[#C5CECF]"
                            >
                              ·
                            </span>
                            <span className="rounded-full bg-edu-cream-soft px-2 py-0.5 text-[11px] font-bold uppercase tracking-wide text-edu-teal">
                              {programCode}
                            </span>
                            <span className="text-[11px] font-medium text-[#5E7478]">
                              {yearLabel}
                            </span>
                          </div>

                          <h2 className="mt-1.5 text-base font-extrabold leading-snug tracking-tight text-edu-teal group-hover:underline sm:text-lg">
                            {study.title}
                          </h2>

                          <p className="mt-1.5 line-clamp-2 text-xs leading-relaxed text-[#5E7478] sm:text-sm">
                            {study.abstract || "No abstract provided."}
                          </p>

                          <p className="mt-3 truncate text-xs font-medium text-[#5E7478]">
                            {authors}
                          </p>
                        </div>
                      </div>

                      <span className="mt-1 flex h-11 w-11 shrink-0 items-center justify-center rounded-full bg-edu-cream-soft text-edu-teal transition-colors group-hover:bg-edu-teal group-hover:text-edu-cream sm:h-8 sm:w-8">
                        <ArrowUpRight
                          aria-hidden="true"
                          className="h-4 w-4 transition-transform duration-200 group-hover:-translate-y-0.5 group-hover:translate-x-0.5"
                        />
                      </span>
                    </Link>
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

function AreaPageSkeleton() {
  return (
    <div>
      <div className="h-56 animate-pulse bg-edu-mint" />
      <div className="mx-auto grid max-w-6xl gap-6 px-4 py-10 sm:px-6 lg:grid-cols-[290px_1fr] lg:py-12">
        <div className="h-[460px] animate-pulse rounded-2xl border border-[#E6E1D6] bg-[#F3EFE6]" />
        <div className="space-y-4">
          <div className="h-5 w-48 animate-pulse rounded bg-[#EDE8DD]" />
          <div className="h-36 animate-pulse rounded-2xl border border-[#E6E1D6] bg-white" />
          <div className="h-36 animate-pulse rounded-2xl border border-[#E6E1D6] bg-white" />
        </div>
      </div>
    </div>
  );
}

export default function AreaDetailPage({
  params,
  searchParams,
}: {
  params: AreaPageParams;
  searchParams: AreaPageSearchParams;
}) {
  return (
    <div className="flex min-h-screen flex-col">
      <SiteHeader />
      <main className="flex-1">
        <Suspense fallback={<AreaPageSkeleton />}>
          <AreaContent params={params} searchParams={searchParams} />
        </Suspense>
      </main>
      <SiteFooter />
    </div>
  );
}

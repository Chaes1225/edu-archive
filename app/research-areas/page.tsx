import { Suspense } from "react";
import type { Metadata } from "next";
import { connection } from "next/server";
import Link from "next/link";
import { ArrowRight, Layers } from "lucide-react";
import { createClient } from "@/lib/supabase/server";
import { SiteHeader } from "@/components/site-header";
import { SiteFooter } from "@/components/site-footer";

export const metadata: Metadata = {
  title: "Research Areas — EDU Archive",
  description:
    "Browse all 10 College of Education research areas and see how many studies each one has.",
};

type ResearchAreasSearchParams = Promise<{
  program?: string | string[];
}>;

async function ResearchAreasHub({
  searchParams,
}: {
  searchParams: ResearchAreasSearchParams;
}) {
  const resolvedParams = await searchParams;
  const rawProgram = Array.isArray(resolvedParams.program)
    ? resolvedParams.program[0]
    : resolvedParams.program;
  const requestedCode = (rawProgram ?? "").trim().toUpperCase();

  // Run on every request, not during prerender. Supabase auth reads the
  // current time, which Next.js does not allow while prerendering.
  await connection();
  const supabase = await createClient();

  // Fetch programs, areas, and published study links in parallel
  const [
    { data: programs, error: programsError },
    { data: areas, error: areasError },
    { data: studies, error: studiesError },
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
      .select("area_id, program_id")
      .eq("status", "published"),
  ]);

  const programList = programs ?? [];
  const areaList = areas ?? [];
  const studyList = studies ?? [];
  const hasLoadError = Boolean(programsError || areasError || studiesError);

  // Match requested ?program=CODE safely (unknown codes fall back to All programs)
  const activeProgram = requestedCode
    ? programList.find((p) => p.code.toUpperCase() === requestedCode) ?? null
    : null;
  const isFiltered = Boolean(activeProgram);

  // Aggregate live counts without coercing null IDs into strings
  const totalByProgram = new Map<string, number>();
  const countByArea = new Map<string, number>();
  let activeTotal = 0;

  for (const study of studyList) {
    if (study.program_id != null) {
      const programKey = String(study.program_id);
      totalByProgram.set(
        programKey,
        (totalByProgram.get(programKey) ?? 0) + 1,
      );
    }

    const matchesProgram =
      !activeProgram ||
      (study.program_id != null &&
        String(study.program_id) === String(activeProgram.id));

    if (matchesProgram) {
      activeTotal += 1;
      if (study.area_id != null) {
        const areaKey = String(study.area_id);
        countByArea.set(areaKey, (countByArea.get(areaKey) ?? 0) + 1);
      }
    }
  }

  const totalStudiesLabel =
    activeTotal === 1 ? "1 published study" : `${activeTotal} published studies`;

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
        <div className="mx-auto max-w-6xl px-4 py-12 sm:px-6 sm:py-14">
          <div className="flex flex-wrap items-center gap-2.5">
            <p
              className={`text-[11px] font-bold uppercase tracking-[0.16em] ${
                isFiltered ? "text-edu-gold" : "text-edu-coral"
              }`}
            >
              {isFiltered ? "Program research areas" : "Research areas"}
            </p>
            {activeProgram && (
              <span className="inline-flex items-center rounded-full bg-edu-gold px-3 py-0.5 text-[11px] font-bold uppercase tracking-[0.1em] text-edu-teal">
                {activeProgram.code}
              </span>
            )}
          </div>

          <h1 className="mt-2.5 text-3xl font-extrabold tracking-tight sm:text-4xl">
            {activeProgram
              ? `Research areas in ${activeProgram.code}`
              : "Explore research areas"}
          </h1>

          <p
            className={`mt-2.5 max-w-2xl text-sm leading-relaxed sm:text-base ${
              isFiltered ? "text-[#C8D8D8]" : "text-[#4D6468]"
            }`}
          >
            {activeProgram
              ? `Showing study counts from ${activeProgram.name || `the ${activeProgram.code} program`} in all ${areaList.length} research areas.`
              : "Browse all 10 College of Education research areas in one place. Pick a program to see how many studies each area has."}
          </p>

          {/* Program filter switcher with live totals */}
          <nav
            aria-label="Filter research areas by program"
            className="mt-7 flex flex-wrap items-center gap-2"
          >
            <Link
              href="/research-areas"
              aria-current={!isFiltered ? "true" : undefined}
              className={`inline-flex items-center gap-2 rounded-full px-4 py-2 text-xs font-bold transition-colors ${
                !isFiltered
                  ? "bg-edu-teal text-edu-cream shadow-sm"
                  : "border border-white/20 bg-[#0B464E] text-edu-cream hover:border-edu-gold hover:text-edu-gold"
              }`}
            >
              <span>All programs</span>
              <span
                className={`rounded-full px-2 py-0.5 text-[10px] font-bold tabular-nums ${
                  !isFiltered
                    ? "bg-white/15 text-edu-cream"
                    : "bg-white/10 text-[#C8D8D8]"
                }`}
              >
                {studyList.length}
              </span>
            </Link>

            {programList.map((program) => {
              const isSelected = activeProgram?.id === program.id;
              const programCount = totalByProgram.get(String(program.id)) ?? 0;

              return (
                <Link
                  key={program.id}
                  href={`/research-areas?program=${encodeURIComponent(program.code)}`}
                  aria-current={isSelected ? "true" : undefined}
                  className={`inline-flex items-center gap-2 rounded-full px-4 py-2 text-xs font-bold uppercase tracking-wide transition-colors ${
                    isSelected
                      ? "bg-edu-gold text-edu-teal shadow-sm"
                      : isFiltered
                        ? "border border-white/20 bg-[#0B464E] text-edu-cream hover:border-edu-gold hover:text-edu-gold"
                        : "border border-[#B7D3CE] bg-white text-edu-teal hover:border-edu-teal"
                  }`}
                >
                  <span>{program.code}</span>
                  <span
                    className={`rounded-full px-2 py-0.5 text-[10px] font-bold tabular-nums ${
                      isSelected
                        ? "bg-black/10 text-edu-teal"
                        : isFiltered
                          ? "bg-white/10 text-[#C8D8D8]"
                          : "bg-edu-cream-soft text-[#4D6468]"
                    }`}
                  >
                    {programCount}
                  </span>
                </Link>
              );
            })}
          </nav>
        </div>
      </section>

      {/* Main Warm Cream Canvas: 10 Research Area Cards */}
      <section className="mx-auto max-w-6xl px-4 py-12 sm:px-6 sm:py-14">
        <div className="flex flex-wrap items-baseline justify-between gap-2">
          <p className="text-xs font-semibold text-[#5E7478]">
            Showing {areaList.length} research areas
            {activeProgram ? ` in ${activeProgram.code}` : ""} ·{" "}
            <span className="font-bold text-edu-teal">{totalStudiesLabel}</span>
          </p>

          {activeProgram && (
            <Link
              href={`/browse?program=${encodeURIComponent(activeProgram.code)}`}
              className="text-xs font-bold text-edu-coral transition-colors hover:text-edu-teal"
            >
              Browse all {activeProgram.code} studies →
            </Link>
          )}
        </div>

        {hasLoadError && (
          <div className="mt-5 rounded-xl border border-[#EBC6B5] bg-edu-peach px-4 py-3 text-xs font-medium text-edu-teal">
            Some page data could not be loaded right now. Try refreshing the
            page.
          </div>
        )}

        {areaList.length === 0 ? (
          <div className="mt-7 rounded-2xl border border-[#E6E1D6] bg-white px-6 py-14 text-center shadow-sm">
            <Layers
              aria-hidden="true"
              className="mx-auto h-9 w-9 text-[#B8C7C8]"
            />
            <p className="mt-3 text-sm font-semibold text-edu-teal">
              No research areas found yet
            </p>
            <p className="mx-auto mt-1 max-w-sm text-xs text-[#6B8083]">
              The list of research areas is not ready yet. Please check again
              later.
            </p>
          </div>
        ) : (
          /* Standard 2-column row-major grid: 01 | 02, 03 | 04, ..., 09 | 10 */
          <div className="edu-fade-up mt-6 grid gap-4 md:grid-cols-2">
            {areaList.map((area) => {
              const numLabel = String(area.sort_order).padStart(2, "0");
              const areaCount = countByArea.get(String(area.id)) ?? 0;
              const countLabel =
                areaCount === 1 ? "1 study" : `${areaCount} studies`;
              const areaHref = activeProgram
                ? `/areas/${encodeURIComponent(area.slug)}?program=${encodeURIComponent(activeProgram.code)}`
                : `/areas/${encodeURIComponent(area.slug)}`;
              const isEmpty = areaCount === 0;

              const cardBody = (
                <>
                  <span
                    className={`w-7 shrink-0 pt-0.5 text-sm font-extrabold tabular-nums ${
                      isEmpty
                        ? "text-[#B8C7C8]"
                        : "text-edu-coral transition-colors group-hover:text-edu-teal"
                    }`}
                  >
                    {numLabel}
                  </span>

                  <div className="min-w-0 flex-1">
                    <div className="flex items-start justify-between gap-3">
                      <h2
                        className={`text-base font-bold leading-snug ${
                          isEmpty ? "text-[#6B8083]" : "text-edu-teal"
                        }`}
                      >
                        {area.name}
                      </h2>
                      <span
                        className={`shrink-0 rounded-full px-2.5 py-0.5 text-[11px] font-bold tabular-nums ${
                          areaCount > 0
                            ? "bg-edu-mint text-edu-teal"
                            : "bg-edu-cream-soft text-[#6B8083]"
                        }`}
                      >
                        {countLabel}
                      </span>
                    </div>

                    <span
                      className={`mt-4 inline-flex items-center gap-1.5 text-[11px] font-bold uppercase tracking-[0.08em] ${
                        isEmpty
                          ? "text-[#8A9A9C]"
                          : "text-[#2D6E75] transition-colors group-hover:text-edu-coral"
                      }`}
                    >
                      <span>
                        {isEmpty
                          ? "No studies yet"
                          : activeProgram
                            ? `View ${activeProgram.code} studies`
                            : "View studies"}
                      </span>
                      {!isEmpty && (
                        <ArrowRight
                          aria-hidden="true"
                          className="h-3.5 w-3.5 transition-transform duration-200 group-hover:translate-x-1"
                        />
                      )}
                    </span>

                    <span
                      aria-hidden="true"
                      className={`mt-3 block h-px w-full bg-[#E6E1D6] ${
                        isEmpty ? "" : "transition-colors group-hover:bg-edu-coral"
                      }`}
                    />
                  </div>
                </>
              );

              if (isEmpty) {
                return (
                  <div
                    key={area.id}
                    className="flex items-start gap-4 rounded-2xl border border-[#E6E1D6] bg-[#FBF9F4] p-5 sm:p-6"
                  >
                    {cardBody}
                  </div>
                );
              }

              return (
                <Link
                  key={area.id}
                  href={areaHref}
                  className="group flex items-start gap-4 rounded-2xl border border-[#E6E1D6] bg-[#FBF9F4] p-5 shadow-sm transition-all duration-200 hover:-translate-y-0.5 hover:border-edu-teal hover:bg-white hover:shadow-md sm:p-6"
                >
                  {cardBody}
                </Link>
              );
            })}
          </div>
        )}
      </section>
    </>
  );
}

function ResearchAreasSkeleton() {
  return (
    <div>
      <div className="h-64 animate-pulse bg-edu-mint" />
      <div className="mx-auto max-w-6xl space-y-6 px-4 py-12 sm:px-6 sm:py-14">
        <div className="h-5 w-64 animate-pulse rounded bg-[#EDE8DD]" />
        <div className="grid gap-4 md:grid-cols-2">
          {[1, 2, 3, 4, 5, 6].map((item) => (
            <div
              key={item}
              className="h-28 animate-pulse rounded-2xl border border-[#E6E1D6] bg-[#F3EFE6]"
            />
          ))}
        </div>
      </div>
    </div>
  );
}

export default function ResearchAreasPage({
  searchParams,
}: {
  searchParams: ResearchAreasSearchParams;
}) {
  return (
    <div className="flex min-h-screen flex-col">
      <SiteHeader />
      <main className="flex-1">
        <Suspense fallback={<ResearchAreasSkeleton />}>
          <ResearchAreasHub searchParams={searchParams} />
        </Suspense>
      </main>
      <SiteFooter />
    </div>
  );
}

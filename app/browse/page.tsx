import { Suspense } from "react";
import type { Metadata } from "next";
import { connection } from "next/server";
import Link from "next/link";
import {
  ArrowRight,
  ArrowUpRight,
  Calendar,
  FileText,
  LayoutGrid,
  Search,
  User,
  X,
} from "lucide-react";
import { createClient } from "@/lib/supabase/server";
import { SiteHeader } from "@/components/site-header";
import { SiteFooter } from "@/components/site-footer";

export const metadata: Metadata = {
  title: "Browse Repository — EDU Archive",
  description:
    "Search and filter published undergraduate research from the College of Education at BISCAST.",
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

type ProgramRelation =
  | { code: string; name: string | null }
  | { code: string; name: string | null }[]
  | null;

type AreaRelation =
  | { slug: string; name: string; sort_order: number }
  | { slug: string; name: string; sort_order: number }[]
  | null;

type BrowseStudy = {
  id: string;
  title: string | null;
  abstract: string | null;
  authors: string[] | null;
  keywords: string[] | null;
  school_year: string | null;
  year: number;
  programs: ProgramRelation;
  areas: AreaRelation;
};

type SearchParamsRecord = Record<string, string | string[] | undefined>;

type BrowseParamKey =
  | "q"
  | "program"
  | "area"
  | "year"
  | "author"
  | "sort"
  | "view";

const VIEW_TABS = [
  { id: "all", label: "All studies", icon: FileText },
  { id: "program", label: "By program", icon: LayoutGrid },
  { id: "year", label: "By year", icon: Calendar },
  { id: "author", label: "By author", icon: User },
] as const;

function getSingleParam(value: string | string[] | undefined): string {
  if (typeof value === "string") return value.trim();
  if (Array.isArray(value)) return (value[0] ?? "").trim();
  return "";
}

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

function StudyResultCard({
  study,
  index,
}: {
  study: BrowseStudy;
  index: number;
}) {
  const program = getProgram(study.programs);
  const area = getArea(study.areas);
  const authors = Array.isArray(study.authors) ? study.authors : [];
  const isPeach = index % 2 === 1;
  const areaHref = area
    ? `/areas/${encodeURIComponent(area.slug)}?program=${encodeURIComponent(program.code)}`
    : null;
  const yearLabel = study.school_year || String(study.year);

  return (
    <article className="group flex items-start justify-between gap-4 rounded-2xl border border-[#E6E1D6] bg-white p-5 shadow-sm transition-all duration-200 hover:-translate-y-0.5 hover:border-edu-teal hover:shadow-md sm:p-6">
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
          {/* Program & area pills */}
          <div className="flex flex-wrap items-center gap-2 text-[11px] font-bold">
            <span
              className={`rounded-full px-2.5 py-0.5 uppercase tracking-[0.08em] ${
                isPeach
                  ? "bg-edu-peach text-edu-coral"
                  : "bg-edu-mint text-edu-teal"
              }`}
            >
              {program.code}
            </span>
            {area && areaHref && (
              <Link
                href={areaHref}
                className="rounded-full border border-[#E6E1D6] bg-[#FBF9F4] px-2.5 py-0.5 font-semibold text-[#4D6468] transition-colors hover:border-edu-teal hover:text-edu-teal"
              >
                Area {String(area.sort_order).padStart(2, "0")}: {area.name}
              </Link>
            )}
          </div>

          {/* Study title */}
          <h2 className="mt-2.5 text-base font-extrabold leading-snug tracking-tight text-edu-teal sm:text-lg">
            <Link
              href={`/studies/${study.id}`}
              className="transition-colors hover:text-edu-coral hover:underline"
            >
              {study.title || "Untitled study"}
            </Link>
          </h2>

          {/* Abstract excerpt */}
          <p className="mt-1.5 line-clamp-2 text-xs leading-relaxed text-[#5E7478] sm:text-sm">
            {study.abstract || "No abstract provided."}
          </p>

          {/* Authors + Year */}
          <p className="mt-3 text-xs font-medium text-[#6B8083]">
            {authors.length > 0 ? authors.join(", ") : "Unknown author"} ·{" "}
            {yearLabel}
          </p>
        </div>
      </div>

      {/* Explicit corner open-record button */}
      <Link
        href={`/studies/${study.id}`}
        aria-label={`Open ${study.title || "study record"}`}
        className="mt-1 flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-edu-cream-soft text-edu-teal transition-colors hover:bg-edu-teal hover:text-edu-cream"
      >
        <ArrowUpRight aria-hidden="true" className="h-4 w-4" />
      </Link>
    </article>
  );
}

async function BrowseContent({
  searchParams,
}: {
  searchParams: Promise<SearchParamsRecord>;
}) {
  const sp = await searchParams;
  const q = getSingleParam(sp.q);
  const programParam = getSingleParam(sp.program);
  const areaParam = getSingleParam(sp.area);
  const yearParam = getSingleParam(sp.year);
  const authorParam = getSingleParam(sp.author);
  const sortRaw = getSingleParam(sp.sort);
  const viewRaw = getSingleParam(sp.view);

  const sortParam =
    sortRaw === "oldest" || sortRaw === "title" ? sortRaw : "newest";
  const viewParam =
    viewRaw === "program" || viewRaw === "year" || viewRaw === "author"
      ? viewRaw
      : "all";

  const yearNum = /^\d{4}$/.test(yearParam) ? Number(yearParam) : null;

  // Run on every request, not during prerender. Supabase auth reads the
  // current time, which Next.js does not allow while prerendering.
  await connection();
  const supabase = await createClient();

  // Preserve live recent searches recording on Supabase
  if (q.length >= 2 && q.length <= 50) {
    await supabase.rpc("record_search", { p_query: q });
  }

  // Load filter options in parallel
  const [
    { data: areas, error: areasError },
    { data: programs, error: programsError },
    { data: metaRows, error: metaError },
  ] = await Promise.all([
    supabase
      .from("areas")
      .select("id, slug, name, sort_order")
      .order("sort_order", { ascending: true }),
    supabase
      .from("programs")
      .select("id, code, name")
      .order("id", { ascending: true }),
    supabase.from("studies").select("year").eq("status", "published"),
  ]);

  const areaList = (areas ?? []) as Area[];
  const programList = (programs ?? []) as Program[];
  const programOrder = new Map<string, number>(
    programList.map((p, idx) => [p.code.toUpperCase(), idx]),
  );

  const availableYears = Array.from(
    new Set(
      (metaRows ?? [])
        .map((r) => r.year)
        .filter((y): y is number => typeof y === "number"),
    ),
  ).sort((a, b) => b - a);

  // Match URL values to real database records
  const selectedProgram = programList.find(
    (p) => p.code.toLowerCase() === programParam.toLowerCase(),
  );
  const selectedArea = areaList.find(
    (a) => a.slug.toLowerCase() === areaParam.toLowerCase(),
  );
  const isProgramBanner = Boolean(selectedProgram);

  const hasInvalidFilter =
    (programParam !== "" && !selectedProgram) ||
    (areaParam !== "" && !selectedArea) ||
    (yearParam !== "" && yearNum === null);

  let studyList: BrowseStudy[] = [];
  let studiesError: unknown = null;

  if (!hasInvalidFilter) {
    let query = supabase
      .from("studies")
      .select(
        "id, title, abstract, authors, keywords, school_year, year, programs(code, name), areas(slug, name, sort_order)",
      )
      .eq("status", "published");

    if (selectedProgram) query = query.eq("program_id", selectedProgram.id);
    if (selectedArea) query = query.eq("area_id", selectedArea.id);
    if (yearNum !== null) query = query.eq("year", yearNum);

    if (sortParam === "oldest") {
      query = query
        .order("year", { ascending: true })
        .order("created_at", { ascending: true });
    } else if (sortParam === "title") {
      query = query.order("title", { ascending: true });
    } else {
      query = query.order("created_at", { ascending: false });
    }

    const { data: studies, error } = await query;
    studiesError = error;
    studyList = (studies ?? []) as BrowseStudy[];
  }

  const hasLoadError = Boolean(
    areasError || programsError || metaError || studiesError,
  );

  // Safe null-checked text and author filtering
  const qLower = q.toLowerCase();
  const authorLower = authorParam.toLowerCase();

  const filteredStudies = studyList.filter((study) => {
    const authors = Array.isArray(study.authors) ? study.authors : [];
    const keywords = Array.isArray(study.keywords) ? study.keywords : [];
    const studyTitle = (study.title ?? "").toLowerCase();
    const studyAbstract = (study.abstract ?? "").toLowerCase();

    if (
      authorLower &&
      !authors.some((name) => name.toLowerCase().includes(authorLower))
    ) {
      return false;
    }

    if (!qLower) return true;

    return (
      studyTitle.includes(qLower) ||
      studyAbstract.includes(qLower) ||
      authors.some((name) => name.toLowerCase().includes(qLower)) ||
      keywords.some((tag) => tag.toLowerCase().includes(qLower))
    );
  });

  const hasActiveFilters = Boolean(
    q ||
      programParam ||
      areaParam ||
      yearParam ||
      authorParam ||
      sortParam !== "newest",
  );

  const formKey = `${q}|${programParam}|${areaParam}|${yearParam}|${authorParam}|${sortParam}|${viewParam}`;

  function buildBrowseHref(
    overrides: Partial<Record<BrowseParamKey, string>>,
  ): string {
    const current: Record<BrowseParamKey, string> = {
      q,
      program: programParam,
      area: areaParam,
      year: yearParam,
      author: authorParam,
      sort: sortParam === "newest" ? "" : sortParam,
      view: viewParam === "all" ? "" : viewParam,
    };

    const merged = { ...current, ...overrides };
    const params = new URLSearchParams();

    if (merged.q) params.set("q", merged.q);
    if (merged.program) params.set("program", merged.program);
    if (merged.area) params.set("area", merged.area);
    if (merged.year) params.set("year", merged.year);
    if (merged.author) params.set("author", merged.author);
    if (merged.sort && merged.sort !== "newest") params.set("sort", merged.sort);
    if (merged.view && merged.view !== "all") params.set("view", merged.view);

    const qs = params.toString();
    return qs ? `/browse?${qs}` : "/browse";
  }

  // Removable chips for active filters
  const activeChips: { key: string; label: string; removeHref: string }[] = [];
  if (q) {
    activeChips.push({
      key: "q",
      label: `"${q}"`,
      removeHref: buildBrowseHref({ q: "" }),
    });
  }
  if (programParam) {
    activeChips.push({
      key: "program",
      label: `Program: ${selectedProgram?.code ?? programParam}`,
      removeHref: buildBrowseHref({ program: "" }),
    });
  }
  if (areaParam) {
    activeChips.push({
      key: "area",
      label: selectedArea
        ? `Area ${String(selectedArea.sort_order).padStart(2, "0")}`
        : `Area: ${areaParam}`,
      removeHref: buildBrowseHref({ area: "" }),
    });
  }
  if (yearParam) {
    activeChips.push({
      key: "year",
      label: `Year: ${yearParam}`,
      removeHref: buildBrowseHref({ year: "" }),
    });
  }
  if (authorParam) {
    activeChips.push({
      key: "author",
      label: `Author: ${authorParam}`,
      removeHref: buildBrowseHref({ author: "" }),
    });
  }
  if (sortParam !== "newest") {
    activeChips.push({
      key: "sort",
      label: sortParam === "oldest" ? "Sort: Oldest year" : "Sort: Title (A–Z)",
      removeHref: buildBrowseHref({ sort: "" }),
    });
  }

  // Groupings when a grouped view tab is active
  const groupedByProgram = new Map<
    string,
    { code: string; name: string; studies: BrowseStudy[] }
  >();
  if (viewParam === "program") {
    for (const study of filteredStudies) {
      const prog = getProgram(study.programs);
      const existing = groupedByProgram.get(prog.code);
      if (existing) {
        existing.studies.push(study);
      } else {
        groupedByProgram.set(prog.code, {
          code: prog.code,
          name: prog.name,
          studies: [study],
        });
      }
    }
  }

  const sortedProgramGroups = Array.from(groupedByProgram.values()).sort(
    (a, b) => {
      const idxA = programOrder.get(a.code.toUpperCase()) ?? 999;
      const idxB = programOrder.get(b.code.toUpperCase()) ?? 999;
      return idxA === idxB ? a.code.localeCompare(b.code) : idxA - idxB;
    },
  );

  const groupedByYear = new Map<number, BrowseStudy[]>();
  if (viewParam === "year") {
    for (const study of filteredStudies) {
      const bucket = groupedByYear.get(study.year) ?? [];
      bucket.push(study);
      groupedByYear.set(study.year, bucket);
    }
  }
  const sortedYearEntries = Array.from(groupedByYear.entries()).sort(
    (a, b) => b[0] - a[0],
  );

  const groupedByAuthor = new Map<string, BrowseStudy[]>();
  if (viewParam === "author") {
    for (const study of filteredStudies) {
      const authors =
        Array.isArray(study.authors) && study.authors.length > 0
          ? study.authors
          : ["Unknown author"];
      for (const rawName of authors) {
        const name = rawName.trim() || "Unknown author";
        const bucket = groupedByAuthor.get(name) ?? [];
        bucket.push(study);
        groupedByAuthor.set(name, bucket);
      }
    }
  }
  const sortedAuthorEntries = Array.from(groupedByAuthor.entries()).sort(
    (a, b) => a[0].localeCompare(b[0]),
  );

  const countLabel =
    filteredStudies.length === 1
      ? "1 published study"
      : `${filteredStudies.length} published studies`;

  return (
    <>
      {/* Dynamic V4 Banner: Soft Mint (general) <-> Deep Teal (specific program) */}
      <section
        className={`border-b transition-colors duration-300 ${
          isProgramBanner
            ? "border-[#0B4A53] bg-edu-teal text-edu-cream"
            : "border-[#CBE0DC] bg-edu-mint text-edu-teal"
        }`}
      >
        <div className="mx-auto max-w-6xl px-4 py-10 sm:px-6 sm:py-12">
          <nav
            aria-label="Breadcrumb"
            className={`text-xs ${isProgramBanner ? "text-[#A9C0C2]" : "text-[#4D6468]"}`}
          >
            <Link
              href="/"
              className={`font-medium transition-colors hover:underline ${
                isProgramBanner
                  ? "text-edu-cream hover:text-edu-gold"
                  : "text-edu-teal"
              }`}
            >
              Home
            </Link>
            <span aria-hidden="true" className="mx-1.5">
              /
            </span>
            <span aria-current="page">Browse</span>
          </nav>

          <div className="mt-4 flex flex-wrap items-center gap-2.5">
            <p
              className={`text-[11px] font-bold uppercase tracking-[0.16em] ${
                isProgramBanner ? "text-edu-gold" : "text-edu-coral"
              }`}
            >
              Full repository search
            </p>
            {selectedProgram && (
              <span className="inline-flex items-center rounded-full bg-edu-gold px-3 py-0.5 text-[11px] font-bold uppercase tracking-[0.1em] text-edu-teal">
                {selectedProgram.code}
              </span>
            )}
          </div>

          <h1 className="mt-2 text-3xl font-extrabold tracking-tight sm:text-4xl">
            {selectedProgram
              ? `Browse ${selectedProgram.code} studies`
              : "Browse the archive"}
          </h1>

          <p
            className={`mt-2 text-sm sm:text-base ${
              isProgramBanner ? "text-[#C8D8D8]" : "text-[#4D6468]"
            }`}
          >
            {countLabel} found
            {q ? ` matching "${q}"` : ""}
            {authorParam ? ` by "${authorParam}"` : ""}
          </p>

          {/* View mode switcher */}
          <nav
            aria-label="Browse view modes"
            className="mt-6 flex flex-wrap gap-2"
          >
            {VIEW_TABS.map(({ id, label, icon: Icon }) => {
              const isActive = viewParam === id;
              return (
                <Link
                  key={id}
                  href={buildBrowseHref({ view: id === "all" ? "" : id })}
                  aria-current={isActive ? "true" : undefined}
                  className={`inline-flex items-center gap-1.5 rounded-full px-4 py-2 text-xs font-bold transition-colors ${
                    isActive
                      ? isProgramBanner
                        ? "bg-edu-gold text-edu-teal shadow-sm"
                        : "bg-edu-teal text-edu-cream shadow-sm"
                      : isProgramBanner
                        ? "border border-white/20 bg-[#0B464E] text-edu-cream hover:border-edu-gold hover:text-edu-gold"
                        : "border border-[#B7D3CE] bg-white text-edu-teal hover:border-edu-teal"
                  }`}
                >
                  <Icon aria-hidden="true" className="h-3.5 w-3.5" />
                  <span>{label}</span>
                </Link>
              );
            })}
          </nav>
        </div>
      </section>

      {/* Main Warm Cream Canvas */}
      <div className="mx-auto max-w-6xl space-y-6 px-4 py-8 sm:px-6 sm:py-10">
        {/* Direct GET Search & Filter Form */}
        <form
          key={formKey}
          action="/browse"
          method="get"
          className="rounded-2xl border border-[#E6E1D6] bg-white p-5 shadow-sm"
        >
          {viewParam !== "all" && (
            <input type="hidden" name="view" value={viewParam} />
          )}

          {/* Keyword search */}
          <div className="relative">
            <Search
              aria-hidden="true"
              className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-[#5E7478]"
            />
            <input
              type="text"
              name="q"
              defaultValue={q}
              placeholder="Search title, abstract, author, or keyword..."
              className="h-12 w-full rounded-xl border border-[#E0DBD0] bg-[#FBF9F4] pl-10 pr-4 text-base text-edu-teal placeholder:text-[#7D9194] focus:border-edu-teal focus:bg-white focus:outline-none focus:ring-2 focus:ring-edu-gold sm:text-sm"
            />
          </div>

          {/* Filter fields: all in one row on wide screens */}
          <div className="mt-4 grid gap-3 border-t border-[#EFEAE0] pt-4 sm:grid-cols-2 lg:grid-cols-6">
            <div className="min-w-0">
              <label
                htmlFor="browse-program"
                className="mb-1.5 block text-[11px] font-bold uppercase tracking-[0.08em] text-[#5E7478]"
              >
                Program
              </label>
              <select
                id="browse-program"
                name="program"
                defaultValue={selectedProgram?.code ?? programParam}
                className="h-11 w-full rounded-xl border border-[#E0DBD0] bg-[#FBF9F4] px-3 text-sm font-medium text-edu-teal focus:border-edu-teal focus:bg-white focus:outline-none focus:ring-2 focus:ring-edu-gold"
              >
                <option value="">All programs</option>
                {programList.map((program) => (
                  <option key={program.id} value={program.code}>
                    {program.code}
                  </option>
                ))}
              </select>
            </div>

            <div className="min-w-0 sm:col-span-2 lg:col-span-2">
              <label
                htmlFor="browse-area"
                className="mb-1.5 block text-[11px] font-bold uppercase tracking-[0.08em] text-[#5E7478]"
              >
                Research area
              </label>
              <select
                id="browse-area"
                name="area"
                defaultValue={selectedArea?.slug ?? areaParam}
                className="h-11 w-full rounded-xl border border-[#E0DBD0] bg-[#FBF9F4] px-3 text-sm font-medium text-edu-teal focus:border-edu-teal focus:bg-white focus:outline-none focus:ring-2 focus:ring-edu-gold"
              >
                <option value="">All 10 areas</option>
                {areaList.map((area) => (
                  <option key={area.id} value={area.slug}>
                    {String(area.sort_order).padStart(2, "0")}. {area.name}
                  </option>
                ))}
              </select>
            </div>

            <div className="min-w-0">
              <label
                htmlFor="browse-year"
                className="mb-1.5 block text-[11px] font-bold uppercase tracking-[0.08em] text-[#5E7478]"
              >
                Year
              </label>
              <select
                id="browse-year"
                name="year"
                defaultValue={yearParam}
                className="h-11 w-full rounded-xl border border-[#E0DBD0] bg-[#FBF9F4] px-3 text-sm font-medium text-edu-teal focus:border-edu-teal focus:bg-white focus:outline-none focus:ring-2 focus:ring-edu-gold"
              >
                <option value="">All years</option>
                {availableYears.map((yr) => (
                  <option key={yr} value={String(yr)}>
                    {yr}
                  </option>
                ))}
              </select>
            </div>

            <div className="min-w-0">
              <label
                htmlFor="browse-sort"
                className="mb-1.5 block text-[11px] font-bold uppercase tracking-[0.08em] text-[#5E7478]"
              >
                Sort
              </label>
              <select
                id="browse-sort"
                name="sort"
                defaultValue={sortParam}
                className="h-11 w-full rounded-xl border border-[#E0DBD0] bg-[#FBF9F4] px-3 text-sm font-medium text-edu-teal focus:border-edu-teal focus:bg-white focus:outline-none focus:ring-2 focus:ring-edu-gold"
              >
                <option value="newest">Newest added</option>
                <option value="oldest">Oldest year</option>
                <option value="title">Title (A–Z)</option>
              </select>
            </div>

            <div className="min-w-0 sm:col-span-2 lg:col-span-1">
              <label
                htmlFor="browse-author"
                className="mb-1.5 block text-[11px] font-bold uppercase tracking-[0.08em] text-[#5E7478]"
              >
                Author
              </label>
              <input
                id="browse-author"
                type="text"
                name="author"
                defaultValue={authorParam}
                placeholder="Name of author"
                className="h-11 w-full rounded-xl border border-[#E0DBD0] bg-[#FBF9F4] px-3 text-base font-medium text-edu-teal placeholder:font-normal placeholder:text-[#7D9194] focus:border-edu-teal focus:bg-white focus:outline-none focus:ring-2 focus:ring-edu-gold sm:text-sm"
              />
            </div>
          </div>

          {/* Actions: Clear on the left, Apply on the right */}
          <div className="mt-4 flex flex-wrap items-center justify-between gap-3 border-t border-[#EFEAE0] pt-4">
            {hasActiveFilters ? (
              <Link
                href={
                  viewParam === "all" ? "/browse" : `/browse?view=${viewParam}`
                }
                className="rounded-lg px-2 py-1.5 text-xs font-semibold text-edu-coral transition-colors hover:bg-edu-peach"
              >
                Clear all filters
              </Link>
            ) : (
              <span aria-hidden="true" className="hidden sm:block" />
            )}

            <button
              type="submit"
              className="group inline-flex w-full items-center justify-center gap-1.5 rounded-xl bg-edu-coral px-6 py-2.5 text-sm font-semibold text-white shadow-sm transition-colors hover:bg-[#BE4528] sm:ml-auto sm:w-auto"
            >
              <span>Apply filters</span>
              <ArrowRight
                aria-hidden="true"
                className="h-3.5 w-3.5 transition-transform duration-200 group-hover:translate-x-0.5"
              />
            </button>
          </div>
        </form>

        {/* Active removable filter chips */}
        {activeChips.length > 0 && (
          <div
            aria-label="Active filters"
            className="flex flex-wrap items-center gap-2"
          >
            <span className="text-[11px] font-bold uppercase tracking-[0.1em] text-[#5E7478]">
              Active:
            </span>
            {activeChips.map((chip) => (
              <Link
                key={chip.key}
                href={chip.removeHref}
                aria-label={`Remove filter ${chip.label}`}
                className="inline-flex items-center gap-1.5 rounded-full border border-[#CBE0DC] bg-edu-mint px-3 py-1 text-xs font-semibold text-edu-teal transition-colors hover:border-edu-coral hover:bg-edu-peach"
              >
                <span>{chip.label}</span>
                <X aria-hidden="true" className="h-3 w-3" />
              </Link>
            ))}
          </div>
        )}

        {/* Database error banner */}
        {hasLoadError && (
          <div className="rounded-xl border border-[#EBC6B5] bg-edu-peach px-4 py-3 text-xs font-medium text-edu-teal">
            Some studies or filter options could not be loaded right now. Please
            refresh the page.
          </div>
        )}

        {/* Results */}
        {filteredStudies.length === 0 ? (
          <div className="rounded-2xl border border-[#E6E1D6] bg-white px-6 py-16 text-center shadow-sm">
            <FileText
              aria-hidden="true"
              className="mx-auto h-9 w-9 text-[#B8C7C8]"
            />
            <p className="mt-3 text-sm font-bold text-edu-teal">
              {hasActiveFilters || hasInvalidFilter
                ? "No studies match your filters"
                : "No published studies yet"}
            </p>
            <p className="mx-auto mt-1.5 max-w-sm text-xs leading-relaxed text-[#6B8083]">
              {hasActiveFilters || hasInvalidFilter
                ? "Try removing a filter chip above or searching with a broader keyword."
                : "Submitted studies will appear here automatically once approved by faculty or an admin."}
            </p>
            {(hasActiveFilters || hasInvalidFilter) && (
              <Link
                href="/browse"
                className="mt-5 inline-flex rounded-full bg-edu-teal px-4 py-2 text-xs font-semibold text-edu-cream transition-colors hover:bg-edu-teal-dark"
              >
                Reset all filters
              </Link>
            )}
          </div>
        ) : viewParam === "program" ? (
          <div className="edu-fade-up space-y-9">
            {sortedProgramGroups.map((group) => (
              <section key={group.code}>
                <div className="mb-3.5 flex flex-wrap items-baseline justify-between gap-2 border-b border-[#E6E1D6] pb-2.5">
                  <div className="flex flex-wrap items-center gap-2.5">
                    <span className="rounded-full bg-edu-teal px-3 py-0.5 text-[11px] font-bold uppercase tracking-[0.1em] text-edu-cream">
                      {group.code}
                    </span>
                    <h2 className="text-base font-bold text-edu-teal sm:text-lg">
                      {group.name}
                    </h2>
                  </div>
                  <span className="rounded-full bg-edu-cream-soft px-2.5 py-0.5 text-xs font-bold tabular-nums text-[#4D6468]">
                    {group.studies.length}{" "}
                    {group.studies.length === 1 ? "study" : "studies"}
                  </span>
                </div>
                <div className="space-y-3.5">
                  {group.studies.map((study, index) => (
                    <StudyResultCard
                      key={study.id}
                      study={study}
                      index={index}
                    />
                  ))}
                </div>
              </section>
            ))}
          </div>
        ) : viewParam === "year" ? (
          <div className="edu-fade-up space-y-9">
            {sortedYearEntries.map(([year, items]) => (
              <section key={year}>
                <div className="mb-3.5 flex items-baseline justify-between border-b border-[#E6E1D6] pb-2.5">
                  <h2 className="text-xl font-extrabold tracking-tight text-edu-teal">
                    {year}
                  </h2>
                  <span className="rounded-full bg-edu-cream-soft px-2.5 py-0.5 text-xs font-bold tabular-nums text-[#4D6468]">
                    {items.length} {items.length === 1 ? "study" : "studies"}
                  </span>
                </div>
                <div className="space-y-3.5">
                  {items.map((study, index) => (
                    <StudyResultCard
                      key={study.id}
                      study={study}
                      index={index}
                    />
                  ))}
                </div>
              </section>
            ))}
          </div>
        ) : viewParam === "author" ? (
          <div className="edu-fade-up space-y-9">
            {sortedAuthorEntries.map(([authorName, items]) => (
              <section key={authorName}>
                <div className="mb-3.5 flex items-baseline justify-between border-b border-[#E6E1D6] pb-2.5">
                  <h2 className="text-lg font-extrabold tracking-tight text-edu-teal">
                    {authorName}
                  </h2>
                  <span className="rounded-full bg-edu-cream-soft px-2.5 py-0.5 text-xs font-bold tabular-nums text-[#4D6468]">
                    {items.length} {items.length === 1 ? "study" : "studies"}
                  </span>
                </div>
                <div className="space-y-3.5">
                  {items.map((study, index) => (
                    <StudyResultCard
                      key={study.id}
                      study={study}
                      index={index}
                    />
                  ))}
                </div>
              </section>
            ))}
          </div>
        ) : (
          <div className="edu-fade-up space-y-3.5">
            {filteredStudies.map((study, index) => (
              <StudyResultCard key={study.id} study={study} index={index} />
            ))}
          </div>
        )}
      </div>
    </>
  );
}

function BrowseSkeleton() {
  return (
    <div>
      <div className="h-56 animate-pulse bg-edu-mint" />
      <div className="mx-auto max-w-6xl space-y-6 px-4 py-8 sm:px-6 sm:py-10">
        <div className="h-44 animate-pulse rounded-2xl border border-[#E6E1D6] bg-white" />
        <div className="h-36 animate-pulse rounded-2xl border border-[#E6E1D6] bg-white" />
        <div className="h-36 animate-pulse rounded-2xl border border-[#E6E1D6] bg-white" />
      </div>
    </div>
  );
}

export default function BrowsePage({
  searchParams,
}: {
  searchParams: Promise<SearchParamsRecord>;
}) {
  return (
    <div className="flex min-h-screen flex-col">
      <SiteHeader />
      <main className="flex-1">
        <Suspense fallback={<BrowseSkeleton />}>
          <BrowseContent searchParams={searchParams} />
        </Suspense>
      </main>
      <SiteFooter />
    </div>
  );
}

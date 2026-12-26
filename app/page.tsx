import { Suspense } from "react";
import Link from "next/link";
import { connection } from "next/server";
import {
  ArrowRight,
  ArrowUpRight,
  Calendar,
  FileText,
  GraduationCap,
  Layers,
  Search,
  Users,
} from "lucide-react";
import { createClient } from "@/lib/supabase/server";
import { SiteHeader } from "@/components/site-header";
import { SiteFooter } from "@/components/site-footer";
import {
  HeroCardDeck,
  type HeroDeckCard,
} from "@/components/hero-card-deck";

type ProgramRelation = { code: string } | { code: string }[] | null;

type RecentStudy = {
  id: string;
  title: string;
  abstract: string | null;
  authors: string[] | null;
  school_year: string | null;
  year: number;
  programs: ProgramRelation;
};

function getProgramCode(program: ProgramRelation): string {
  if (!program) return "COED";
  return Array.isArray(program) ? (program[0]?.code ?? "COED") : program.code;
}

// Short uppercase labels for the 01–10 research area rows (slug + order fallback)
const AREA_SHORT_LABELS: Record<string, string> = {
  vmgo: "VMGO",
  faculty: "FACULTY",
  curriculum: "CURRICULUM",
  "curriculum-and-instruction": "CURRICULUM",
  "student-support": "STUDENT SUPPORT",
  "support-to-students": "STUDENT SUPPORT",
  support: "STUDENT SUPPORT",
  research: "RESEARCH",
  extension: "EXTENSION",
  "extension-and-community-involvement": "EXTENSION",
  library: "LIBRARY",
  facilities: "FACILITIES",
  "physical-plant": "FACILITIES",
  "physical-plant-and-facilities": "FACILITIES",
  laboratories: "LABORATORIES",
  administration: "ADMINISTRATION",
};

const AREA_SHORT_LABELS_BY_ORDER: Record<number, string> = {
  1: "VMGO",
  2: "FACULTY",
  3: "CURRICULUM",
  4: "STUDENT SUPPORT",
  5: "RESEARCH",
  6: "EXTENSION",
  7: "LIBRARY",
  8: "FACILITIES",
  9: "LABORATORIES",
  10: "ADMINISTRATION",
};

function getAreaShortLabel(slug: string, sortOrder: number): string {
  const key = slug.toLowerCase().trim();
  if (AREA_SHORT_LABELS[key]) return AREA_SHORT_LABELS[key];
  if (AREA_SHORT_LABELS_BY_ORDER[sortOrder]) {
    return AREA_SHORT_LABELS_BY_ORDER[sortOrder];
  }
  return `AREA ${String(sortOrder).padStart(2, "0")}`;
}

// 4 colorful folder-tab navigation cards
const FOLDER_CARDS = [
  {
    title: "By program",
    description: "Research from each Education program.",
    cta: "Explore programs",
    href: "/browse?view=program",
    icon: GraduationCap,
    surface: "bg-edu-teal text-edu-cream border-[#0B4A53]",
    tab: "bg-edu-teal",
    iconBox: "text-edu-gold",
    descText: "text-[#C8D8D8]",
    divider: "border-white/15",
    ctaText: "text-edu-cream",
  },
  {
    title: "By school year",
    description: "See studies from each school year.",
    cta: "Browse years",
    href: "/browse?view=year",
    icon: Calendar,
    surface: "bg-edu-mint text-edu-teal border-[#CBE0DC]",
    tab: "bg-edu-mint",
    iconBox: "text-edu-teal",
    descText: "text-[#3D6064]",
    divider: "border-black/10",
    ctaText: "text-edu-teal",
  },
  {
    title: "By author",
    description: "Find studies by student or adviser.",
    cta: "Meet the authors",
    href: "/browse?view=author",
    icon: Users,
    surface: "bg-edu-gold text-edu-teal border-[#DFAD47]",
    tab: "bg-edu-gold",
    iconBox: "text-edu-teal",
    descText: "text-[#4D451F]",
    divider: "border-black/10",
    ctaText: "text-edu-teal",
  },
  {
    title: "By research area",
    description: "All ten research areas in one place.",
    cta: "Explore areas",
    href: "/research-areas",
    icon: Layers,
    surface: "bg-edu-peach text-edu-teal border-[#EBC6B5]",
    tab: "bg-edu-peach",
    iconBox: "text-edu-coral",
    descText: "text-[#634E46]",
    divider: "border-black/10",
    ctaText: "text-edu-coral",
  },
] as const;

async function HomepageData() {
  // Run on every request, not during prerender. Supabase auth reads the
  // current time, which Next.js does not allow while prerendering.
  await connection();
  const supabase = await createClient();

  // Fetch all homepage datasets in parallel
  const [
    { data: areas },
    { data: programs },
    { data: recentStudies },
    { data: publishedMeta },
    { data: announcements },
    { data: recentSearches },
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
      .select(
        "id, title, abstract, authors, school_year, year, programs(code)",
      )
      .eq("status", "published")
      .order("created_at", { ascending: false })
      .limit(5),
    supabase.from("studies").select("authors, year").eq("status", "published"),
    supabase
      .from("announcements")
      .select("id, title, body, created_at")
      .order("created_at", { ascending: false })
      .limit(3),
    supabase
      .from("recent_searches")
      .select("query, last_searched_at")
      .order("last_searched_at", { ascending: false })
      .limit(4),
  ]);

  const programList = programs ?? [];
  const areaList = areas ?? [];
  const recentList = (recentStudies ?? []) as RecentStudy[];
  const announcementList = announcements ?? [];

  // Dynamic global recent searches from Supabase RPC
  const recentSearchTerms = (recentSearches ?? [])
    .map((row) => (typeof row.query === "string" ? row.query.trim() : ""))
    .filter((term) => term.length > 0)
    .slice(0, 4);

  const hasRecentSearches = recentSearchTerms.length > 0;

  // Map up to 3 newest published studies into the hero rotating card deck
  const heroDeckCards: HeroDeckCard[] = recentList.slice(0, 3).map((study) => {
    const authors =
      Array.isArray(study.authors) && study.authors.length > 0
        ? study.authors.join(", ")
        : "Unknown author";

    return {
      id: study.id,
      programCode: getProgramCode(study.programs),
      researchType: "RESEARCH",
      yearLabel: study.school_year || String(study.year),
      title: study.title,
      authors,
      abstract: study.abstract ?? undefined,
      href: `/studies/${study.id}`,
    };
  });

  // Compute live statistics from published studies only
  const totalStudies = publishedMeta?.length ?? 0;
  const years = (publishedMeta ?? [])
    .map((item) => item.year)
    .filter((y): y is number => typeof y === "number");
  const isSingleYear =
    years.length > 0 && Math.min(...years) === Math.max(...years);
  const yearsCovered =
    years.length === 0
      ? "—"
      : isSingleYear
        ? String(Math.min(...years))
        : `${Math.min(...years)}–${Math.max(...years)}`;

  const uniqueAuthors = new Set<string>();
  for (const row of publishedMeta ?? []) {
    if (Array.isArray(row.authors)) {
      for (const name of row.authors) {
        const cleaned = name.trim().toLowerCase();
        if (cleaned) uniqueAuthors.add(cleaned);
      }
    }
  }

  return (
    <>
      {/* 1. V4 Deep Forest Teal Hero */}
      <section className="w-full overflow-x-clip bg-edu-teal text-edu-cream">
        <div className="mx-auto grid max-w-6xl grid-cols-1 items-center gap-8 px-4 py-10 sm:gap-12 sm:px-6 sm:py-14 lg:grid-cols-[1.15fr_0.85fr] lg:gap-10 lg:py-20">
          {/* Left column: headline + search */}
          <div className="edu-fade-up min-w-0">
            <p className="text-[11px] font-bold uppercase tracking-[0.18em] text-edu-gold">
              The BISCAST Research Archive
            </p>

            <h1 className="mt-3 text-[2.25rem] font-extrabold leading-[1.05] tracking-tight text-edu-cream sm:mt-4 sm:text-5xl lg:text-6xl">
              Research that
              <span className="font-editorial block text-[1.16em] font-normal italic leading-[0.98] tracking-normal text-edu-cream">
                moves education
              </span>
              <span className="relative inline-block pb-2 text-edu-gold">
                forward.
                <svg
                  aria-hidden="true"
                  viewBox="0 0 220 16"
                  fill="none"
                  className="pointer-events-none absolute -bottom-1 left-0 h-3.5 w-full"
                  preserveAspectRatio="none"
                >
                  <path
                    d="M3 12C58 4 148 2 217 9"
                    stroke="var(--edu-coral)"
                    strokeWidth="4.5"
                    strokeLinecap="round"
                  />
                </svg>
              </span>
            </h1>

            <p className="mt-4 max-w-lg text-sm leading-relaxed text-[#C8D8D8] sm:mt-6 sm:text-base">
              Explore completed undergraduate research from the College of
              Education.
            </p>

            {/* Search bar */}
            <form
              action="/browse"
              method="get"
              className="mt-6 flex w-full max-w-xl items-center rounded-full bg-white p-1.5 shadow-xl focus-within:ring-2 focus-within:ring-edu-gold sm:mt-8"
            >
              <Search
                aria-hidden="true"
                className="ml-2.5 h-4 w-4 shrink-0 text-[#5E7478] sm:ml-3.5"
              />
              <input
                type="text"
                name="q"
                placeholder="Search studies or authors..."
                className="w-full min-w-0 bg-transparent px-2.5 py-2 text-base text-edu-teal placeholder:text-[#7D9194] focus:outline-none sm:px-3 sm:text-sm"
              />
              <button
                type="submit"
                className="group inline-flex shrink-0 items-center gap-1.5 whitespace-nowrap rounded-full bg-edu-coral px-4 py-2 text-xs font-semibold text-white transition-colors hover:bg-[#BE4528] sm:px-5 sm:py-2.5 sm:text-sm"
              >
                <span>Search</span>
                <ArrowRight
                  aria-hidden="true"
                  className="h-3.5 w-3.5 transition-transform duration-200 group-hover:translate-x-0.5"
                />
              </button>
            </form>

            {/* Dynamic global recent searches (falls back to Jump to programs) */}
            <div className="mt-4 flex flex-wrap items-center gap-2 text-xs sm:mt-5">
              <span className="mr-1 font-medium text-[#A9C0C2]">
                {hasRecentSearches ? "Recent:" : "Jump to"}
              </span>
              {hasRecentSearches
                ? recentSearchTerms.map((term) => (
                    <Link
                      key={term.toLowerCase()}
                      href={`/browse?q=${encodeURIComponent(term)}`}
                      className="rounded-md border border-[#2A5C63] bg-[#0B464E] px-2.5 py-1 font-semibold text-edu-cream transition-colors hover:border-edu-gold hover:text-edu-gold sm:px-3"
                    >
                      {term}
                    </Link>
                  ))
                : programList.map((program) => (
                    <Link
                      key={program.id}
                      href={`/browse?program=${encodeURIComponent(program.code)}`}
                      className="rounded-md border border-[#2A5C63] bg-[#0B464E] px-2.5 py-1 font-semibold uppercase tracking-wide text-edu-cream transition-colors hover:border-edu-gold hover:text-edu-gold sm:px-3"
                    >
                      {program.code}
                    </Link>
                  ))}
            </div>
          </div>

          {/* Right column: rotating 3-card deck */}
          <div className="edu-fade-up min-w-0">
            <HeroCardDeck cards={heroDeckCards} />
          </div>
        </div>
      </section>

      {/* 2. Stats Bar */}
      <section className="w-full border-b border-[#E6E1D6] bg-white">
        <div className="mx-auto grid max-w-6xl grid-cols-2 gap-x-5 gap-y-6 px-4 py-7 sm:gap-x-6 sm:px-6 sm:py-8 md:grid-cols-4">
          <div className="min-w-0">
            <p className="text-2xl font-extrabold tabular-nums tracking-tight text-edu-teal sm:text-4xl">
              {totalStudies}
            </p>
            <p className="mt-1 text-xs text-[#5E7478]">
              {totalStudies === 1 ? "Published study" : "Published studies"}
            </p>
          </div>
          <div className="min-w-0">
            <p className="text-2xl font-extrabold tabular-nums tracking-tight text-edu-teal sm:text-4xl">
              {programList.length}
            </p>
            <p className="mt-1 text-xs text-[#5E7478]">
              {programList.length === 1
                ? "Education program"
                : "Education programs"}
            </p>
          </div>
          <div className="min-w-0">
            <p className="text-2xl font-extrabold tabular-nums tracking-tight text-edu-teal sm:text-4xl">
              {yearsCovered}
            </p>
            <p className="mt-1 text-xs text-[#5E7478]">
              {isSingleYear ? "Year covered" : "Years covered"}
            </p>
          </div>
          <div className="min-w-0">
            <p className="text-2xl font-extrabold tabular-nums tracking-tight text-edu-teal sm:text-4xl">
              {uniqueAuthors.size}
            </p>
            <p className="mt-1 text-xs text-[#5E7478]">
              {uniqueAuthors.size === 1
                ? "Student researcher"
                : "Student researchers"}
            </p>
          </div>
        </div>
      </section>

      {/* Main Warm Cream Canvas */}
      <div className="mx-auto w-full max-w-6xl space-y-14 px-4 py-10 sm:space-y-20 sm:px-6 sm:py-16">
        {/* 3. Folder-Tab Cards */}
        <section className="min-w-0">
          <p className="text-[11px] font-bold uppercase tracking-[0.16em] text-edu-coral">
            Start exploring
          </p>
          <h2 className="mt-1.5 text-2xl font-extrabold tracking-tight text-edu-teal sm:text-3xl">
            Find the research you need.
          </h2>
          <p className="mt-1.5 text-sm text-[#5E7478]">
            Open a folder to browse by program, year, author, or area.
          </p>

          <div className="mt-6 grid grid-cols-1 gap-4 sm:mt-7 sm:grid-cols-2 sm:gap-5 lg:grid-cols-4">
            {FOLDER_CARDS.map((card) => {
              const Icon = card.icon;
              return (
                <Link
                  key={card.title}
                  href={card.href}
                  className="edu-folder-card group flex min-w-0 flex-col"
                >
                  {/* Folder top-left tab */}
                  <span
                    aria-hidden="true"
                    className={`h-3 w-20 rounded-t-lg ${card.tab}`}
                  />
                  {/* Folder body */}
                  <div
                    className={`flex flex-1 flex-col justify-between rounded-b-2xl rounded-tr-2xl border p-5 shadow-sm sm:p-6 ${card.surface}`}
                  >
                    <div>
                      <Icon
                        aria-hidden="true"
                        className={`h-6 w-6 ${card.iconBox}`}
                      />
                      <h3 className="mt-4 text-lg font-bold tracking-tight sm:mt-5">
                        {card.title}
                      </h3>
                      <p
                        className={`mt-1.5 text-xs leading-relaxed sm:mt-2 ${card.descText}`}
                      >
                        {card.description}
                      </p>
                    </div>

                    <div
                      className={`mt-6 flex items-center justify-between border-t pt-3.5 text-xs font-bold sm:mt-8 ${card.divider} ${card.ctaText}`}
                    >
                      <span>{card.cta}</span>
                      <ArrowRight
                        aria-hidden="true"
                        className="h-3.5 w-3.5 transition-transform duration-200 group-hover:translate-x-1"
                      />
                    </div>
                  </div>
                </Link>
              );
            })}
          </div>
        </section>

        {/* 4. Recently Added Studies + Submit a Study Card */}
        <section className="min-w-0">
          <div className="flex flex-wrap items-end justify-between gap-4">
            <div className="min-w-0">
              <p className="text-[11px] font-bold uppercase tracking-[0.16em] text-edu-coral">
                Newly added
              </p>
              <h2 className="mt-1.5 text-2xl font-extrabold tracking-tight text-edu-teal sm:text-3xl">
                Recently added studies
              </h2>
              <p className="mt-1 text-sm text-[#5E7478]">
                Newest studies added from the College of Education.
              </p>
            </div>

            <Link
              href="/browse?sort=newest"
              className="group inline-flex shrink-0 items-center gap-1.5 whitespace-nowrap rounded-full bg-edu-teal px-4 py-2 text-xs font-semibold text-edu-cream shadow-sm transition-colors hover:bg-edu-teal-dark"
            >
              <span>View all studies</span>
              <ArrowRight
                aria-hidden="true"
                className="h-3.5 w-3.5 transition-transform duration-200 group-hover:translate-x-0.5"
              />
            </Link>
          </div>

          <div className="mt-6 grid grid-cols-1 gap-6 lg:grid-cols-3">
            {/* Left: 5 study rows */}
            <div className="min-w-0 space-y-3 lg:col-span-2">
              {recentList.length === 0 ? (
                <div className="rounded-2xl border border-[#E6E1D6] bg-white px-6 py-12 text-center shadow-sm sm:py-14">
                  <FileText
                    aria-hidden="true"
                    className="mx-auto h-9 w-9 text-[#B8C7C8]"
                  />
                  <p className="mt-3 text-sm font-semibold text-edu-teal">
                    No published studies yet
                  </p>
                  <p className="mx-auto mt-1 max-w-sm text-xs text-[#6B8083]">
                    Once a study is approved, it will show up here and at the
                    top of the page.
                  </p>
                </div>
              ) : (
                recentList.map((study, index) => {
                  const isPeach = index % 2 === 1;
                  const authors =
                    Array.isArray(study.authors) && study.authors.length > 0
                      ? study.authors.join(", ")
                      : "Unknown author";

                  return (
                    <Link
                      key={study.id}
                      href={`/studies/${study.id}`}
                      className="group flex min-w-0 items-center justify-between gap-3 rounded-xl border border-[#E6E1D6] bg-white px-3.5 py-3.5 shadow-sm transition-all duration-200 hover:-translate-y-0.5 hover:border-edu-teal hover:shadow-md sm:gap-4 sm:px-4 sm:py-4"
                    >
                      <div className="flex min-w-0 flex-1 items-start gap-3 sm:items-center sm:gap-4">
                        <span
                          className={`mt-0.5 flex h-10 w-10 shrink-0 items-center justify-center rounded-lg sm:mt-0 sm:h-11 sm:w-11 ${
                            isPeach
                              ? "bg-edu-peach text-edu-coral"
                              : "bg-edu-mint text-edu-teal"
                          }`}
                        >
                          <FileText aria-hidden="true" className="h-5 w-5" />
                        </span>
                        <div className="min-w-0 flex-1">
                          <p
                            className={`text-[11px] font-bold uppercase tracking-[0.12em] ${
                              isPeach ? "text-edu-coral" : "text-[#2D6E75]"
                            }`}
                          >
                            Research
                          </p>
                          <p className="mt-0.5 line-clamp-2 break-words text-sm font-bold leading-snug text-edu-teal group-hover:underline sm:truncate">
                            {study.title}
                          </p>
                          <p className="mt-0.5 truncate text-xs text-[#6B8083]">
                            {authors} · {getProgramCode(study.programs)} ·{" "}
                            {study.year}
                          </p>
                        </div>
                      </div>

                      <ArrowUpRight
                        aria-hidden="true"
                        className="h-4 w-4 shrink-0 text-[#6B8083] transition-colors group-hover:text-edu-coral"
                      />
                    </Link>
                  );
                })
              )}
            </div>

            {/* Right: Submit a study card */}
            <div className="min-w-0 space-y-4">
              <div className="flex h-full min-h-[240px] flex-col justify-between rounded-2xl bg-edu-teal p-6 text-edu-cream shadow-md sm:min-h-[280px] sm:p-7">
                <div>
                  <p className="text-[11px] font-bold uppercase tracking-[0.16em] text-edu-gold">
                    For students &amp; advisers
                  </p>
                  <h3 className="mt-2.5 text-xl font-extrabold leading-tight tracking-tight text-edu-cream sm:text-2xl">
                    Have a finished study?
                  </h3>
                  <p className="mt-3 text-sm leading-relaxed text-[#C8D8D8]">
                    Upload your PDF and study details so your adviser or admin
                    can review and publish it.
                  </p>
                </div>

                <div className="mt-7 flex flex-wrap items-end justify-between gap-4 border-t border-white/15 pt-5 sm:mt-8">
                  <div>
                    <p className="text-sm font-bold text-edu-cream">
                      PDF format
                    </p>
                    <p className="text-xs text-[#A9C0C2]">
                      Reviewed before publishing
                    </p>
                  </div>
                  <Link
                    href="/upload"
                    className="group inline-flex shrink-0 items-center gap-1.5 whitespace-nowrap rounded-full bg-edu-gold px-4 py-2 text-xs font-bold text-edu-teal transition-colors hover:bg-[#F3CB72]"
                  >
                    <span>Submit a study</span>
                    <ArrowRight
                      aria-hidden="true"
                      className="h-3.5 w-3.5 transition-transform duration-200 group-hover:translate-x-0.5"
                    />
                  </Link>
                </div>
              </div>
            </div>
          </div>

          {/* Optional live announcements strip (shown only when announcements exist) */}
          {announcementList.length > 0 && (
            <div className="mt-6 rounded-2xl border border-[#E6E1D6] bg-white p-5 shadow-sm">
              <p className="text-[11px] font-bold uppercase tracking-[0.16em] text-edu-coral">
                Announcements
              </p>
              <ul className="mt-3 grid grid-cols-1 gap-4 md:grid-cols-3">
                {announcementList.map((item) => (
                  <li
                    key={item.id}
                    className="min-w-0 rounded-xl border border-[#EFEAE0] bg-[#FAF8F3] p-4"
                  >
                    <p className="break-words text-sm font-bold text-edu-teal">
                      {item.title}
                    </p>
                    <p className="mt-1 line-clamp-3 break-words text-xs leading-relaxed text-[#5E7478]">
                      {item.body}
                    </p>
                  </li>
                ))}
              </ul>
            </div>
          )}
        </section>

        {/* 5. Explore the Research Areas (01–10 animated dark-teal flip) */}
        <section className="min-w-0">
          <p className="text-[11px] font-bold uppercase tracking-[0.16em] text-edu-coral">
            Research areas
          </p>
          <h2 className="mt-1.5 text-2xl font-extrabold tracking-tight text-edu-teal sm:text-3xl">
            Explore the research areas
          </h2>
          <p className="mt-1.5 text-sm text-[#5E7478]">
            Ten topics that organize studies across all programs.
          </p>

          {/* grid-flow-col + grid-rows-5 places 01–05 on left, 06–10 on right on desktop */}
          <div className="mt-6 grid grid-cols-1 gap-3 md:grid-flow-col md:grid-rows-5 md:gap-x-5 md:gap-y-3">
            {areaList.map((area) => {
              const numLabel = String(area.sort_order).padStart(2, "0");
              return (
                <Link
                  key={area.id}
                  href={`/areas/${area.slug}`}
                  className="edu-area-row group flex min-w-0 items-center justify-between gap-3 rounded-xl border border-[#E6E1D6] bg-[#FBF9F4] px-4 py-3.5 hover:border-edu-teal hover:bg-edu-teal sm:gap-4 sm:px-5 sm:py-4"
                >
                  <div className="flex min-w-0 flex-1 items-center gap-3 sm:gap-4">
                    <span className="w-7 shrink-0 text-base font-extrabold tabular-nums text-edu-coral transition-colors group-hover:text-edu-gold">
                      {numLabel}
                    </span>
                    <div className="min-w-0 flex-1">
                      <p className="line-clamp-2 break-words text-sm font-bold leading-snug text-edu-teal transition-colors group-hover:text-edu-cream sm:truncate">
                        {area.name}
                      </p>
                      <p className="mt-0.5 truncate text-[11px] font-semibold uppercase tracking-[0.1em] text-[#7A8F92] transition-colors group-hover:text-[#B5CCCE]">
                        {getAreaShortLabel(area.slug, area.sort_order)}
                      </p>
                    </div>
                  </div>

                  <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-edu-mint text-edu-teal transition-colors group-hover:bg-edu-gold group-hover:text-edu-teal">
                    <ArrowUpRight
                      aria-hidden="true"
                      className="h-4 w-4 transition-transform duration-200 group-hover:-translate-y-0.5 group-hover:translate-x-0.5"
                    />
                  </span>
                </Link>
              );
            })}
          </div>
        </section>
      </div>
    </>
  );
}

function HomepageSkeleton() {
  return (
    <div className="space-y-8">
      <div className="h-[460px] animate-pulse bg-edu-teal" />
      <div className="mx-auto max-w-6xl space-y-6 px-4 sm:px-6">
        <div className="h-24 animate-pulse rounded-xl bg-white" />
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
          <div className="h-48 animate-pulse rounded-2xl bg-edu-mint" />
          <div className="h-48 animate-pulse rounded-2xl bg-edu-mint" />
          <div className="h-48 animate-pulse rounded-2xl bg-edu-gold" />
          <div className="h-48 animate-pulse rounded-2xl bg-edu-peach" />
        </div>
      </div>
    </div>
  );
}

export default function HomePage() {
  return (
    <div className="flex min-h-screen flex-col overflow-x-clip">
      <SiteHeader />
      <main className="min-w-0 flex-1 overflow-x-clip">
        <Suspense fallback={<HomepageSkeleton />}>
          <HomepageData />
        </Suspense>
      </main>
      <SiteFooter />
    </div>
  );
}

"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { ArrowRight, Search, SlidersHorizontal, X } from "lucide-react";

type FilterProgram = {
  id: number | string;
  code: string;
  name: string | null;
};

type FilterArea = {
  id: number | string;
  slug: string;
  name: string;
  sort_order: number;
};

type BrowseFiltersProps = {
  q: string;
  programParam: string;
  areaParam: string;
  yearParam: string;
  authorParam: string;
  sortParam: "newest" | "oldest" | "title";
  viewParam: "all" | "program" | "year" | "author";
  selectedProgramCode: string;
  selectedAreaSlug: string;
  programList: FilterProgram[];
  areaList: FilterArea[];
  availableYears: number[];
  hasActiveFilters: boolean;
  resetHref: string;
};

export function BrowseFilters({
  q,
  programParam,
  areaParam,
  yearParam,
  authorParam,
  sortParam,
  viewParam,
  selectedProgramCode,
  selectedAreaSlug,
  programList,
  areaList,
  availableYears,
  hasActiveFilters,
  resetHref,
}: BrowseFiltersProps) {
  const [open, setOpen] = useState(false);

  // Lock page scroll and close on Escape while the phone filter sheet is open.
  useEffect(() => {
    if (!open) return;

    const previousOverflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";

    function handleKeyDown(event: KeyboardEvent) {
      if (event.key === "Escape") setOpen(false);
    }
    document.addEventListener("keydown", handleKeyDown);

    return () => {
      document.body.style.overflow = previousOverflow;
      document.removeEventListener("keydown", handleKeyDown);
    };
  }, [open]);

  const activeFilterCount = [
    programParam,
    areaParam,
    yearParam,
    authorParam,
    sortParam !== "newest" ? sortParam : "",
  ].filter(Boolean).length;

  const sheetOpenClasses =
    "fixed inset-x-0 bottom-0 z-50 max-h-[85vh] overflow-y-auto rounded-t-3xl border-t border-[#E6E1D6] bg-white px-5 pb-[max(1.25rem,env(safe-area-inset-bottom))] pt-4 shadow-2xl lg:static lg:mt-4 lg:max-h-none lg:overflow-visible lg:rounded-none lg:border-0 lg:border-t lg:border-[#EFEAE0] lg:bg-transparent lg:p-0 lg:pt-4 lg:shadow-none";

  const sheetClosedClasses =
    "hidden lg:mt-4 lg:block lg:border-t lg:border-[#EFEAE0] lg:pt-4";

  const fieldLabelClasses =
    "mb-1.5 block text-[11px] font-bold uppercase tracking-[0.08em] text-[#5E7478]";

  const fieldClasses =
    "h-11 w-full rounded-xl border border-[#E0DBD0] bg-[#FBF9F4] px-3 text-base font-medium text-edu-teal focus:border-edu-teal focus:bg-white focus:outline-none focus:ring-2 focus:ring-edu-gold sm:text-sm";

  return (
    <>
      {open && (
        <button
          type="button"
          aria-label="Close filters"
          onClick={() => setOpen(false)}
          className="edu-backdrop-in fixed inset-0 z-40 bg-[#073B42]/55 lg:hidden"
        />
      )}

      <form
        action="/browse"
        method="get"
        className="rounded-2xl border border-[#E6E1D6] bg-white p-4 shadow-sm sm:p-5"
      >
        {viewParam !== "all" && (
          <input type="hidden" name="view" value={viewParam} />
        )}

        {/* Search field + actions */}
        <div className="flex flex-col gap-3 lg:flex-row lg:items-center">
          <div className="relative min-w-0 flex-1">
            <Search
              aria-hidden="true"
              className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-[#5E7478]"
            />
            <input
              type="text"
              name="q"
              defaultValue={q}
              placeholder="Search title, abstract, author, or keyword..."
              className="h-12 w-full rounded-xl border border-[#E0DBD0] bg-[#FBF9F4] pl-10 pr-4 text-base text-edu-teal placeholder:text-[#5E7478] focus:border-edu-teal focus:bg-white focus:outline-none focus:ring-2 focus:ring-edu-gold sm:text-sm"
            />
          </div>

          {/* Phone: search now, filters in a bottom sheet */}
          <div className="flex items-center gap-2 lg:hidden">
            <button
              type="button"
              onClick={() => setOpen(true)}
              aria-expanded={open}
              aria-controls="browse-filter-panel"
              className="edu-press inline-flex flex-1 items-center justify-center gap-2 rounded-xl border border-[#D9E5E3] bg-edu-mint px-3 py-3 text-sm font-bold text-edu-teal"
            >
              <SlidersHorizontal aria-hidden="true" className="h-4 w-4" />
              <span>Filters</span>
              {activeFilterCount > 0 && (
                <span className="inline-flex h-5 min-w-5 items-center justify-center rounded-full bg-edu-teal px-1.5 text-[11px] font-bold tabular-nums text-edu-cream">
                  {activeFilterCount}
                </span>
              )}
            </button>
            <button
              type="submit"
              className="edu-press inline-flex flex-1 items-center justify-center gap-1.5 rounded-xl bg-edu-coral px-3 py-3 text-sm font-semibold text-white shadow-sm"
            >
              <span>Search</span>
              <ArrowRight aria-hidden="true" className="h-3.5 w-3.5" />
            </button>
          </div>

          {/* Desktop: search + apply in one row */}
          <div className="hidden items-center gap-3 lg:flex">
            {hasActiveFilters && (
              <Link
                href={resetHref}
                className="shrink-0 rounded-lg px-2 py-1.5 text-xs font-semibold text-edu-coral transition-colors hover:bg-edu-cream-soft"
              >
                Clear all filters
              </Link>
            )}

            <button
              type="submit"
              className="group inline-flex flex-1 items-center justify-center gap-1.5 rounded-xl bg-edu-coral px-6 py-2.5 text-sm font-semibold text-white shadow-sm transition-colors hover:bg-[#9E3A22] lg:flex-none"
            >
              <span>Apply filters</span>
              <ArrowRight
                aria-hidden="true"
                className="h-3.5 w-3.5 transition-transform duration-200 group-hover:translate-x-0.5"
              />
            </button>
          </div>
        </div>

        {/* Filter fields: bottom sheet on phones, inline row on desktop */}
        <div
          id="browse-filter-panel"
          className={open ? sheetOpenClasses : sheetClosedClasses}
        >
          <div className="mb-4 flex items-center justify-between lg:hidden">
            <p className="text-base font-extrabold text-edu-teal">Filters</p>
            <button
              type="button"
              onClick={() => setOpen(false)}
              aria-label="Close filters"
              className="flex h-10 w-10 items-center justify-center rounded-full bg-edu-cream-soft text-edu-teal"
            >
              <X aria-hidden="true" className="h-4 w-4" />
            </button>
          </div>

          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-6">
            <div className="min-w-0">
              <label htmlFor="browse-program" className={fieldLabelClasses}>
                Program
              </label>
              <select
                id="browse-program"
                name="program"
                defaultValue={selectedProgramCode || programParam}
                className={fieldClasses}
              >
                <option value="">All programs</option>
                {programList.map((program) => (
                  <option key={program.id} value={program.code}>
                    {program.code}
                  </option>
                ))}
              </select>
            </div>

            <div className="min-w-0 lg:col-span-2">
              <label htmlFor="browse-area" className={fieldLabelClasses}>
                Research area
              </label>
              <select
                id="browse-area"
                name="area"
                defaultValue={selectedAreaSlug || areaParam}
                className={fieldClasses}
              >
                <option value="">
                  {areaList.length > 0
                    ? `All ${areaList.length} areas`
                    : "All areas"}
                </option>
                {areaList.map((area) => (
                  <option key={area.id} value={area.slug}>
                    {String(area.sort_order).padStart(2, "0")}. {area.name}
                  </option>
                ))}
              </select>
            </div>

            <div className="min-w-0">
              <label htmlFor="browse-year" className={fieldLabelClasses}>
                Year
              </label>
              <select
                id="browse-year"
                name="year"
                defaultValue={yearParam}
                className={fieldClasses}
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
              <label htmlFor="browse-author" className={fieldLabelClasses}>
                Author
              </label>
              <input
                id="browse-author"
                type="text"
                name="author"
                defaultValue={authorParam}
                placeholder="Name of author"
                className={`${fieldClasses} placeholder:font-normal placeholder:text-[#5E7478]`}
              />
            </div>

            <div className="min-w-0">
              <label htmlFor="browse-sort" className={fieldLabelClasses}>
                Sort
              </label>
              <select
                id="browse-sort"
                name="sort"
                defaultValue={sortParam}
                className={fieldClasses}
              >
                <option value="newest">Newest added</option>
                <option value="oldest">Oldest year</option>
                <option value="title">Title (A–Z)</option>
              </select>
            </div>
          </div>

          {/* Phone sheet actions */}
          <div className="mt-4 flex items-center gap-3 lg:hidden">
            {hasActiveFilters && (
              <Link
                href={resetHref}
                onClick={() => setOpen(false)}
                className="shrink-0 rounded-xl px-3 py-3 text-xs font-bold text-edu-coral"
              >
                Clear all
              </Link>
            )}
            <button
              type="submit"
              className="edu-press inline-flex flex-1 items-center justify-center gap-1.5 rounded-xl bg-edu-coral px-5 py-3.5 text-sm font-semibold text-white shadow-sm transition-colors hover:bg-[#9E3A22]"
            >
              <span>Apply filters</span>
              <ArrowRight aria-hidden="true" className="h-3.5 w-3.5" />
            </button>
          </div>
        </div>
      </form>
    </>
  );
}

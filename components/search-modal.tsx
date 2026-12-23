"use client";

import { useCallback, useEffect, useRef, useState, type FormEvent } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { ArrowRight, Clock, Search, X } from "lucide-react";

export type SearchProgramOption = {
  id: string | number;
  code: string;
};

type SearchModalProps = {
  isOpen: boolean;
  onClose: () => void;
  recentSearches: string[];
  programs: SearchProgramOption[];
};

export function SearchModal({
  isOpen,
  onClose,
  recentSearches,
  programs,
}: SearchModalProps) {
  const router = useRouter();
  const inputRef = useRef<HTMLInputElement>(null);
  const [query, setQuery] = useState("");

  // Auto-focus the search input once each time the modal opens
  useEffect(() => {
    if (!isOpen) return;
    inputRef.current?.focus();
  }, [isOpen]);

  // Lock background page scroll and listen for Escape while open
  useEffect(() => {
    if (!isOpen) return;

    const previousOverflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";

    function handleKeyDown(event: KeyboardEvent) {
      if (event.key === "Escape") onClose();
    }

    document.addEventListener("keydown", handleKeyDown);
    return () => {
      document.body.style.overflow = previousOverflow;
      document.removeEventListener("keydown", handleKeyDown);
    };
  }, [isOpen, onClose]);

  function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const trimmed = query.trim();

    if (!trimmed) {
      inputRef.current?.focus();
      return;
    }

    setQuery("");
    onClose();
    router.push(`/browse?q=${encodeURIComponent(trimmed)}`);
  }

  function handleClose() {
    setQuery("");
    onClose();
  }

  if (!isOpen) return null;

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="edu-search-modal-title"
      onClick={handleClose}
      className="edu-backdrop-in fixed inset-0 z-50 flex items-center justify-center bg-[#062B30]/80 p-4 backdrop-blur-sm"
    >
      {/* Inner card stops clicks from bubbling out to the backdrop */}
      <div
        onClick={(event) => event.stopPropagation()}
        className="edu-modal-in relative w-full max-w-xl rounded-3xl border border-[#E6E1D6] bg-edu-cream p-6 text-edu-teal shadow-2xl sm:p-8"
      >
        {/* Top bar: eyebrow + mint close button */}
        <div className="flex items-start justify-between gap-4">
          <div>
            <p className="text-[10px] font-bold uppercase tracking-[0.16em] text-edu-coral">
              Search the repository
            </p>
            <h2
              id="edu-search-modal-title"
              className="mt-1.5 text-2xl font-extrabold tracking-tight text-edu-teal sm:text-[26px]"
            >
              What are you looking for?
            </h2>
          </div>

          <button
            type="button"
            onClick={handleClose}
            aria-label="Close search"
            className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg bg-edu-mint text-edu-teal transition-colors hover:bg-[#CBE0DC]"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        {/* Search input form */}
        <form
          onSubmit={handleSubmit}
          className="mt-5 flex items-center gap-2 rounded-xl border border-[#E0DBD0] bg-white px-3.5 py-2 shadow-sm focus-within:border-edu-teal focus-within:ring-2 focus-within:ring-edu-gold"
        >
          <Search
            aria-hidden="true"
            className="h-4 w-4 shrink-0 text-[#5E7478]"
          />
          <input
            ref={inputRef}
            type="text"
            value={query}
            onChange={(event) => setQuery(event.target.value)}
            placeholder="Search a title, author, keyword, or program..."
            className="w-full min-w-0 bg-transparent py-1 text-sm text-edu-teal placeholder:text-[#7D9194] focus:outline-none"
          />
          <button
            type="submit"
            className="shrink-0 rounded-lg bg-edu-coral px-3.5 py-1.5 text-xs font-semibold text-white transition-colors hover:bg-[#BE4528]"
          >
            Search
          </button>
        </form>

        {/* Recent searches section (live from Supabase recent_searches) */}
        <div className="mt-6">
          <p className="text-[10px] font-bold uppercase tracking-[0.14em] text-edu-coral">
            Recent searches
          </p>

          {recentSearches.length === 0 ? (
            <p className="mt-2.5 rounded-xl border border-[#E6E1D6] bg-edu-cream-soft px-4 py-3 text-xs text-[#5E7478]">
              No recent searches yet. Type a keyword above to get started.
            </p>
          ) : (
            <ul className="mt-2.5 space-y-2">
              {recentSearches.map((term) => (
                <li key={term.toLowerCase()}>
                  <Link
                    href={`/browse?q=${encodeURIComponent(term)}`}
                    onClick={handleClose}
                    className="group flex items-center justify-between gap-3 rounded-xl bg-edu-cream-soft px-4 py-2.5 text-sm font-medium text-edu-teal transition-colors hover:bg-edu-mint"
                  >
                    <span className="flex min-w-0 items-center gap-2.5">
                      <Clock
                        aria-hidden="true"
                        className="h-4 w-4 shrink-0 text-[#6B8083]"
                      />
                      <span className="truncate">{term}</span>
                    </span>
                    <ArrowRight
                      aria-hidden="true"
                      className="h-4 w-4 shrink-0 text-edu-coral transition-transform duration-200 group-hover:translate-x-0.5"
                    />
                  </Link>
                </li>
              ))}
            </ul>
          )}
        </div>

        {/* Explore by program pills */}
        {programs.length > 0 && (
          <div className="mt-6">
            <p className="text-[10px] font-bold uppercase tracking-[0.14em] text-edu-coral">
              Explore by program
            </p>
            <div className="mt-2.5 flex flex-wrap gap-2">
              {programs.map((program) => (
                <Link
                  key={program.id}
                  href={`/browse?program=${encodeURIComponent(program.code)}`}
                  onClick={handleClose}
                  className="rounded-full border border-[#CBE0DC] bg-edu-mint px-3.5 py-1.5 text-xs font-bold uppercase tracking-wide text-edu-teal transition-colors hover:border-edu-teal hover:bg-edu-teal hover:text-edu-cream"
                >
                  {program.code}
                </Link>
              ))}
            </div>
          </div>
        )}

        <p className="mt-5 text-[11px] text-[#6B8083]">
          Choose a recent search or a program to start exploring.
        </p>
      </div>
    </div>
  );
}

/**
 * V4 Hero pill search bar that opens the SearchModal on click/Enter.
 * Keeps the exact same look as the static hero form inside app/page.tsx.
 */
export function HeroSearchTrigger({
  recentSearches,
  programs,
}: {
  recentSearches: string[];
  programs: SearchProgramOption[];
}) {
  const [isOpen, setIsOpen] = useState(false);

  const handleClose = useCallback(() => {
    setIsOpen(false);
  }, []);

  return (
    <>
      <button
        type="button"
        onClick={() => setIsOpen(true)}
        aria-haspopup="dialog"
        aria-expanded={isOpen}
        className="group mt-8 flex w-full max-w-xl items-center justify-between gap-2 rounded-full bg-white p-1.5 text-left shadow-xl transition-shadow hover:shadow-2xl focus:outline-none focus:ring-2 focus:ring-edu-gold"
      >
        <span className="flex min-w-0 flex-1 items-center">
          <Search
            aria-hidden="true"
            className="ml-3.5 h-4 w-4 shrink-0 text-[#5E7478]"
          />
          <span className="truncate px-3 py-2 text-sm text-[#7D9194]">
            Search by title, author, keyword, or program...
          </span>
        </span>
        <span className="inline-flex shrink-0 items-center gap-1.5 rounded-full bg-edu-coral px-5 py-2.5 text-sm font-semibold text-white transition-colors group-hover:bg-[#BE4528]">
          <span>Search</span>
          <ArrowRight
            aria-hidden="true"
            className="h-3.5 w-3.5 transition-transform duration-200 group-hover:translate-x-0.5"
          />
        </span>
      </button>

      <SearchModal
        isOpen={isOpen}
        onClose={handleClose}
        recentSearches={recentSearches}
        programs={programs}
      />
    </>
  );
}

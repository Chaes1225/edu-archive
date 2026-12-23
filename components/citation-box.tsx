"use client";

import { useEffect, useRef, useState } from "react";
import { Check, Copy } from "lucide-react";

type CitationStyle = "apa" | "mla" | "chicago";

type CitationBoxProps = {
  title: string;
  authors: string[];
  year: number;
};

const INSTITUTION = "Bicol State College of Applied Sciences and Technology";

const STYLE_TABS: { id: CitationStyle; label: string }[] = [
  { id: "apa", label: "APA 7" },
  { id: "mla", label: "MLA 9" },
  { id: "chicago", label: "Chicago" },
];

function cleanAuthorNames(authors: string[]): string[] {
  const cleaned = authors.map((name) => name.trim()).filter(Boolean);
  return cleaned.length > 0 ? cleaned : ["Author unknown"];
}

function formatAuthorsForStyle(
  authors: string[],
  style: CitationStyle,
): string {
  const list = cleanAuthorNames(authors);
  if (list.length === 1) return list[0];

  if (style === "apa") {
    if (list.length === 2) return `${list[0]}, & ${list[1]}`;
    return `${list.slice(0, -1).join(", ")}, & ${list[list.length - 1]}`;
  }

  if (style === "mla") {
    if (list.length === 2) return `${list[0]}, and ${list[1]}`;
    return `${list[0]}, et al.`;
  }

  // Chicago
  if (list.length === 2) return `${list[0]}, and ${list[1]}`;
  return `${list.slice(0, -1).join(", ")}, and ${list[list.length - 1]}`;
}

function normalizeTitle(rawTitle: string): string {
  return rawTitle.trim().replace(/\.+$/, "") || "Untitled study";
}

function endsWithSentencePunctuation(text: string): boolean {
  return /[?!]$/.test(text);
}

function ensureTrailingPeriod(text: string): string {
  const trimmed = text.trim();
  return trimmed.endsWith(".") ? trimmed : `${trimmed}.`;
}

export function CitationBox({ title, authors, year }: CitationBoxProps) {
  const [activeStyle, setActiveStyle] = useState<CitationStyle>("apa");
  const [copied, setCopied] = useState(false);
  const [copyError, setCopyError] = useState<string | null>(null);
  const timerRef = useRef<number | null>(null);

  useEffect(() => {
    return () => {
      if (timerRef.current !== null) {
        window.clearTimeout(timerRef.current);
      }
    };
  }, []);

  const safeTitle = normalizeTitle(title);
  const titleInQuotes = endsWithSentencePunctuation(safeTitle)
    ? safeTitle
    : `${safeTitle}.`;
  const authorText = ensureTrailingPeriod(
    formatAuthorsForStyle(authors, activeStyle),
  );

  // Plain text copied to clipboard
  let plainCitation = "";
  if (activeStyle === "apa") {
    plainCitation = `${authorText} (${year}). ${safeTitle} [Undergraduate research, ${INSTITUTION}]. EDU Archive.`;
  } else if (activeStyle === "mla") {
    plainCitation = `${authorText} "${titleInQuotes}" Undergraduate research, ${INSTITUTION}, ${year}. EDU Archive.`;
  } else {
    plainCitation = `${authorText} ${year}. "${titleInQuotes}" Undergraduate research, ${INSTITUTION}. EDU Archive.`;
  }

  function handleSelectStyle(style: CitationStyle) {
    setActiveStyle(style);
    setCopied(false);
    setCopyError(null);
  }

  async function handleCopy() {
    setCopyError(null);
    try {
      await navigator.clipboard.writeText(plainCitation);
      setCopied(true);
      if (timerRef.current !== null) {
        window.clearTimeout(timerRef.current);
      }
      timerRef.current = window.setTimeout(() => setCopied(false), 2000);
    } catch {
      setCopyError(
        "Could not copy automatically. Select the citation text above and press Ctrl + C.",
      );
    }
  }

  return (
    <section
      aria-labelledby="citation-heading"
      className="rounded-2xl border border-[#E6E1D6] bg-white p-6 shadow-sm sm:p-7"
    >
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <p className="text-[11px] font-bold uppercase tracking-[0.14em] text-edu-coral">
            Cite this study
          </p>
          <h2
            id="citation-heading"
            className="mt-1 text-lg font-extrabold tracking-tight text-edu-teal"
          >
            Suggested citation
          </h2>
        </div>

        <button
          type="button"
          onClick={handleCopy}
          className={`inline-flex items-center gap-1.5 rounded-full px-4 py-2 text-xs font-bold transition-colors ${
            copied
              ? "bg-edu-gold text-edu-teal"
              : "bg-edu-teal text-edu-cream hover:bg-edu-teal-dark"
          }`}
        >
          {copied ? (
            <>
              <Check aria-hidden="true" className="h-3.5 w-3.5" />
              <span>Copied</span>
            </>
          ) : (
            <>
              <Copy aria-hidden="true" className="h-3.5 w-3.5" />
              <span>Copy citation</span>
            </>
          )}
        </button>
      </div>

      {/* Style tabs */}
      <div
        role="tablist"
        aria-label="Citation format"
        className="mt-4 flex flex-wrap gap-2"
      >
        {STYLE_TABS.map((tab) => {
          const isActive = activeStyle === tab.id;
          return (
            <button
              key={tab.id}
              type="button"
              role="tab"
              aria-selected={isActive}
              onClick={() => handleSelectStyle(tab.id)}
              className={`rounded-full px-3.5 py-1.5 text-xs font-bold transition-colors ${
                isActive
                  ? "bg-edu-mint text-edu-teal ring-1 ring-edu-teal"
                  : "border border-[#E6E1D6] bg-[#FBF9F4] text-[#4D6468] hover:border-edu-teal hover:text-edu-teal"
              }`}
            >
              {tab.label}
            </button>
          );
        })}
      </div>

      {/* Formatted preview */}
      <div className="mt-4 rounded-xl border border-[#EFEAE0] bg-[#FBF9F4] p-4 text-sm leading-relaxed text-edu-teal">
        {activeStyle === "apa" ? (
          <p className="select-all">
            {authorText} ({year}). <em>{safeTitle}</em> [Undergraduate research,{" "}
            {INSTITUTION}]. EDU Archive.
          </p>
        ) : activeStyle === "mla" ? (
          <p className="select-all">
            {authorText} &ldquo;{titleInQuotes}&rdquo; Undergraduate research,{" "}
            {INSTITUTION}, {year}. <em>EDU Archive</em>.
          </p>
        ) : (
          <p className="select-all">
            {authorText} {year}. &ldquo;{titleInQuotes}&rdquo; Undergraduate
            research, {INSTITUTION}. <em>EDU Archive</em>.
          </p>
        )}
      </div>

      {copyError && (
        <p role="alert" className="mt-2.5 text-xs font-medium text-edu-coral">
          {copyError}
        </p>
      )}

      <p className="mt-3 text-[11px] leading-relaxed text-[#6B8083]">
        Double-check author initials (e.g., Last, F. M.) and apply italics when
        pasting into your document.
      </p>
    </section>
  );
}

"use client";

import { useEffect, useRef, useState, type KeyboardEvent } from "react";
import Link from "next/link";
import { Check, Copy, Lock } from "lucide-react";
import { CopyGuard } from "@/components/copy-guard";

type CitationStyle = "apa" | "mla" | "chicago" | "ieee";

type CitationBoxProps = {
  title: string;
  authors: string[];
  year: number;
  canCopy: boolean; // guests can read citations but cannot copy them
  loginHref: string; // sign-in link for guests
};

const INSTITUTION = "Bicol State College of Applied Sciences and Technology";

const STYLE_TABS: { id: CitationStyle; label: string }[] = [
  { id: "apa", label: "APA 7" },
  { id: "mla", label: "MLA 9" },
  { id: "chicago", label: "Chicago" },
  { id: "ieee", label: "IEEE" },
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

// IEEE uses initials first: "Juan Dela Cruz" becomes "J. D. Cruz".
function toIeeeName(rawName: string): string {
  const name = rawName.replace(/\s+/g, " ").trim();
  let given: string[];
  let last: string;

  if (name.includes(",")) {
    const [lastPart, ...rest] = name.split(",");
    last = lastPart.trim();
    given = rest.join(" ").trim().split(" ").filter(Boolean);
  } else {
    const parts = name.split(" ");
    if (parts.length === 1) return parts[0];
    last = parts[parts.length - 1];
    given = parts.slice(0, -1);
  }

  const initials = given
    .map((part) =>
      part
        .split("-")
        .filter(Boolean)
        .map((segment) => `${segment[0].toUpperCase()}.`)
        .join("-"),
    )
    .join(" ");

  return initials ? `${initials} ${last}` : last;
}

function formatAuthorsIeee(authors: string[]): string {
  const list = cleanAuthorNames(authors).map(toIeeeName);
  if (list.length === 1) return list[0];
  if (list.length > 6) return `${list[0]} et al.`;
  if (list.length === 2) return `${list[0]} and ${list[1]}`;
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

export function CitationBox({
  title,
  authors,
  year,
  canCopy,
  loginHref,
}: CitationBoxProps) {
  const [activeStyle, setActiveStyle] = useState<CitationStyle>("apa");
  const [copied, setCopied] = useState(false);
  const [copyError, setCopyError] = useState<string | null>(null);
  const timerRef = useRef<number | null>(null);
  const tabRefs = useRef<Record<CitationStyle, HTMLButtonElement | null>>({
    apa: null,
    mla: null,
    chicago: null,
    ieee: null,
  });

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
  const ieeeAuthors = formatAuthorsIeee(authors);
  const ieeeTitle = endsWithSentencePunctuation(safeTitle)
    ? safeTitle
    : `${safeTitle},`;

  // Plain text copied to clipboard
  let plainCitation = "";
  if (activeStyle === "apa") {
    plainCitation = `${authorText} (${year}). ${safeTitle} [Undergraduate research, ${INSTITUTION}]. EDU Archive.`;
  } else if (activeStyle === "mla") {
    plainCitation = `${authorText} "${titleInQuotes}" Undergraduate research, ${INSTITUTION}, ${year}. EDU Archive.`;
  } else if (activeStyle === "chicago") {
    plainCitation = `${authorText} ${year}. "${titleInQuotes}" Undergraduate research, ${INSTITUTION}. EDU Archive.`;
  } else {
    plainCitation = `[1] ${ieeeAuthors}, "${ieeeTitle}" Undergraduate research, ${INSTITUTION}, ${year}.`;
  }

  function handleSelectStyle(style: CitationStyle) {
    setActiveStyle(style);
    setCopied(false);
    setCopyError(null);
  }

  // Arrow keys, Home, and End move between citation style tabs.
  function handleTabKeyDown(event: KeyboardEvent<HTMLDivElement>) {
    const currentIndex = STYLE_TABS.findIndex((tab) => tab.id === activeStyle);
    let nextIndex = -1;

    if (event.key === "ArrowRight") {
      nextIndex = (currentIndex + 1) % STYLE_TABS.length;
    } else if (event.key === "ArrowLeft") {
      nextIndex = (currentIndex - 1 + STYLE_TABS.length) % STYLE_TABS.length;
    } else if (event.key === "Home") {
      nextIndex = 0;
    } else if (event.key === "End") {
      nextIndex = STYLE_TABS.length - 1;
    }

    if (nextIndex < 0) return;
    event.preventDefault();
    const nextTab = STYLE_TABS[nextIndex];
    handleSelectStyle(nextTab.id);
    tabRefs.current[nextTab.id]?.focus();
  }

  async function handleCopy() {
    if (!canCopy) return;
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

  // Plain text under a divider, not a box inside the card.
  const previewClassName = "text-sm leading-relaxed text-edu-teal";

  // Signed-in users can select the whole citation. Guests cannot select it at all.
  const textClass = canCopy
    ? "select-all max-w-[520px]"
    : "select-none max-w-[520px]";

  const previewContent =
    activeStyle === "apa" ? (
      <p className={textClass}>
        {authorText} ({year}). <em>{safeTitle}</em> [Undergraduate research,{" "}
        {INSTITUTION}]. EDU Archive.
      </p>
    ) : activeStyle === "mla" ? (
      <p className={textClass}>
        {authorText} &ldquo;{titleInQuotes}&rdquo; Undergraduate research,{" "}
        {INSTITUTION}, {year}. <em>EDU Archive</em>.
      </p>
    ) : activeStyle === "chicago" ? (
      <p className={textClass}>
        {authorText} {year}. &ldquo;{titleInQuotes}&rdquo; Undergraduate
        research, {INSTITUTION}. <em>EDU Archive</em>.
      </p>
    ) : (
      <p className={textClass}>
        [1] {ieeeAuthors}, &ldquo;{ieeeTitle}&rdquo; Undergraduate research,{" "}
        {INSTITUTION}, {year}.
      </p>
    );

  return (
    <section
      aria-labelledby="citation-heading"
      className="rounded-2xl border border-[#E6E1D6] bg-white p-6 shadow-sm sm:p-7"
    >
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h2
            id="citation-heading"
            className="text-lg font-extrabold tracking-tight text-edu-teal"
          >
            Suggested citation
          </h2>
        </div>

        {canCopy ? (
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
        ) : (
          <Link
            href={loginHref}
            className="inline-flex items-center gap-1.5 rounded-full bg-edu-teal px-4 py-2 text-xs font-bold text-edu-cream transition-colors hover:bg-edu-teal-dark"
          >
            <Lock aria-hidden="true" className="h-3.5 w-3.5" />
            <span>Sign in to copy</span>
          </Link>
        )}
      </div>

      {/* Style tabs */}
      <div
        role="tablist"
        aria-label="Citation format"
        onKeyDown={handleTabKeyDown}
        className="mt-4 flex flex-wrap gap-2"
      >
        {STYLE_TABS.map((tab) => {
          const isActive = activeStyle === tab.id;
          return (
            <button
              key={tab.id}
              id={`citation-tab-${tab.id}`}
              ref={(node) => {
                tabRefs.current[tab.id] = node;
              }}
              type="button"
              role="tab"
              aria-selected={isActive}
              aria-controls="citation-panel"
              tabIndex={isActive ? 0 : -1}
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

      {/* Formatted preview. Guests can read it but cannot select or copy it. */}
      <div
        id="citation-panel"
        role="tabpanel"
        aria-labelledby={`citation-tab-${activeStyle}`}
        className="mt-4 border-t border-[#EFEAE0] pt-4"
      >
        {canCopy ? (
          <div className={previewClassName}>{previewContent}</div>
        ) : (
          <CopyGuard className={previewClassName}>{previewContent}</CopyGuard>
        )}
      </div>

      {copyError && (
        <p role="alert" className="mt-2.5 text-xs font-medium text-edu-coral">
          {copyError}
        </p>
      )}

      <p className="mt-3 text-xs leading-relaxed text-[#5E7478]">
        {canCopy
          ? "Double-check author initials (e.g., Last, F. M.) and apply italics when pasting into your document."
          : "Sign in to copy this citation. Guests can read the citation but cannot copy it."}
      </p>
    </section>
  );
}

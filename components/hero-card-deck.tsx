"use client";

import { useEffect, useRef, useState } from "react";
import Link from "next/link";
import { ArrowUpRight, FileText } from "lucide-react";

export type HeroDeckCard = {
  id: string;
  programCode: string;
  researchType: string;
  yearLabel: string;
  title: string;
  authors: string;
  abstract?: string;
  href: string;
  isPlaceholder?: boolean;
};

// Shown automatically while the database has 0 published studies.
// Lists the four real COED programs: BEED, BSED, BTLED, BTVTED.
const DEFAULT_PLACEHOLDER_CARDS: HeroDeckCard[] = [
  {
    id: "placeholder-beed",
    programCode: "BEED",
    researchType: "Undergraduate research",
    yearLabel: "",
    title: "Explore BEED undergraduate research",
    authors: "No published studies yet — view collection",
    href: "/browse?program=BEED",
    isPlaceholder: true,
  },
  {
    id: "placeholder-bsed",
    programCode: "BSED",
    researchType: "Undergraduate research",
    yearLabel: "",
    title: "Explore BSED undergraduate research",
    authors: "No published studies yet — view collection",
    href: "/browse?program=BSED",
    isPlaceholder: true,
  },
  {
    id: "placeholder-btled",
    programCode: "BTLED",
    researchType: "Undergraduate research",
    yearLabel: "",
    title: "Explore BTLED undergraduate research",
    authors: "No published studies yet — view collection",
    href: "/browse?program=BTLED",
    isPlaceholder: true,
  },
  {
    id: "placeholder-btvted",
    programCode: "BTVTED",
    researchType: "Undergraduate research",
    yearLabel: "",
    title: "Explore BTVTED undergraduate research",
    authors: "No published studies yet — view collection",
    href: "/browse?program=BTVTED",
    isPlaceholder: true,
  },
];

// Visual themes cycling Cream -> Gold -> Peach (matching V4 prototype)
const CARD_THEMES = [
  {
    surface: "bg-[#FFFDF8] border-[#E8E2D4]",
    tabStrip: "bg-edu-coral",
    divider: "border-black/10",
    bar: "bg-[#CFCAC0]",
    muted: "text-[#4D6468]",
  },
  {
    surface: "bg-edu-gold border-[#DFAD47]",
    tabStrip: "bg-edu-teal-dark",
    divider: "border-black/10",
    bar: "bg-[#C99B3E]",
    muted: "text-[#424628]",
  },
  {
    surface: "bg-edu-peach border-[#EBC6B5]",
    tabStrip: "bg-edu-coral",
    divider: "border-black/10",
    bar: "bg-[#DEC0B2]",
    muted: "text-[#634E46]",
  },
] as const;

export function HeroCardDeck({ cards = [] }: { cards?: HeroDeckCard[] }) {
  const deckCards =
    cards.length > 0 ? cards.slice(0, 3) : DEFAULT_PLACEHOLDER_CARDS;
  const total = deckCards.length;

  const [activeIndex, setActiveIndex] = useState(0);
  const [isPaused, setIsPaused] = useState(false);
  const [reducedMotion, setReducedMotion] = useState(false);

  // Respect OS "Reduce motion" settings without causing SSR mismatches
  useEffect(() => {
    const media = window.matchMedia("(prefers-reduced-motion: reduce)");
    setReducedMotion(media.matches);

    const handleChange = (event: MediaQueryListEvent) => {
      setReducedMotion(event.matches);
    };
    media.addEventListener("change", handleChange);
    return () => media.removeEventListener("change", handleChange);
  }, []);

  // Auto-cycle every 4.2s unless paused (hover/focus) or reduced motion is on
  useEffect(() => {
    if (total <= 1 || isPaused || reducedMotion) return;

    const timer = window.setInterval(() => {
      setActiveIndex((prev) => (prev + 1) % total);
    }, 4200);

    // Cleanup stops old timers before creating a new one
    return () => window.clearInterval(timer);
  }, [isPaused, reducedMotion, total]);

  const safeIndex = activeIndex % total;
  const leftIndex = (safeIndex + total - 1) % total;
  const rightIndex = (safeIndex + 1) % total;

  const activeCard = deckCards[safeIndex];
  const activeTheme = CARD_THEMES[safeIndex % CARD_THEMES.length];

  // Decorative themes for the fanned side cards (keeps stack rich even with 1 study)
  const leftTheme =
    total > 1 ? CARD_THEMES[leftIndex % CARD_THEMES.length] : CARD_THEMES[2];
  const rightTheme =
    total > 1 ? CARD_THEMES[rightIndex % CARD_THEMES.length] : CARD_THEMES[1];
  const leftCard = total > 1 ? deckCards[leftIndex] : null;
  const rightCard = total > 1 ? deckCards[rightIndex] : null;

  // Swipe start point for touch screens
  const touchStart = useRef<{ x: number; y: number } | null>(null);

  const goPrev = () =>
    setActiveIndex((prev) => (prev - 1 + total) % total);
  const goNext = () => setActiveIndex((prev) => (prev + 1) % total);

  return (
    <div
      role="region"
      aria-roledescription="carousel"
      aria-label="Featured studies"
      tabIndex={0}
      className="w-full"
      onKeyDown={(event) => {
        if (total <= 1) return;
        if (event.key === "ArrowLeft") {
          event.preventDefault();
          goPrev();
        } else if (event.key === "ArrowRight") {
          event.preventDefault();
          goNext();
        }
      }}
      onTouchStart={(event) => {
        const touch = event.touches[0];
        touchStart.current = { x: touch.clientX, y: touch.clientY };
        setIsPaused(true);
      }}
      onTouchEnd={(event) => {
        const start = touchStart.current;
        touchStart.current = null;
        setIsPaused(false);
        if (!start || total <= 1) return;
        const touch = event.changedTouches[0];
        const dx = touch.clientX - start.x;
        const dy = touch.clientY - start.y;
        if (Math.abs(dx) < 40 || Math.abs(dx) <= Math.abs(dy)) return;
        if (dx < 0) goNext();
        else goPrev();
      }}
      onMouseEnter={() => setIsPaused(true)}
      onMouseLeave={() => setIsPaused(false)}
      onFocus={() => setIsPaused(true)}
      onBlur={() => setIsPaused(false)}
    >
      {/* Phones and tablets: swipeable peek rail. The next card peeks in from the edge. */}
      <div className="lg:hidden">
        <div className="-mx-4 flex snap-x snap-mandatory scroll-pl-4 gap-3 overflow-x-auto px-4 pb-2 [-ms-overflow-style:none] [scrollbar-width:none] sm:-mx-6 sm:scroll-pl-6 sm:px-6 [&::-webkit-scrollbar]:hidden">
          {deckCards.map((card, index) => {
            const theme = CARD_THEMES[index % CARD_THEMES.length];
            return (
              <Link
                key={card.id}
                href={card.href}
                className={`group flex min-h-[236px] w-[80%] max-w-[290px] shrink-0 snap-start flex-col justify-between rounded-[20px] border p-5 shadow-lg ${theme.surface}`}
              >
                <div>
                  <p className="text-2xl font-extrabold uppercase leading-none tracking-tight text-edu-teal">
                    {card.programCode}
                  </p>
                  <p
                    className={`mt-1.5 text-[11px] font-bold uppercase tracking-[0.12em] ${theme.muted}`}
                  >
                    {[card.researchType, card.yearLabel]
                      .filter(Boolean)
                      .join(" · ")}
                  </p>

                  <div className={`my-3 border-t ${theme.divider}`} />

                  <h2 className="line-clamp-3 text-[17px] font-bold leading-snug tracking-tight text-edu-teal [overflow-wrap:anywhere]">
                    {card.title}
                  </h2>
                  <p
                    className={`mt-1.5 line-clamp-2 text-xs font-medium ${theme.muted}`}
                  >
                    {card.authors}
                  </p>
                </div>

                <div
                  className={`mt-4 flex items-center justify-between border-t pt-3 text-xs font-semibold text-edu-teal ${theme.divider}`}
                >
                  <span className="inline-flex items-center gap-1.5">
                    <FileText aria-hidden="true" className="h-3.5 w-3.5" />
                    <span>
                      {card.isPlaceholder
                        ? `Explore ${card.programCode}`
                        : "Read study"}
                    </span>
                  </span>
                  <ArrowUpRight
                    aria-hidden="true"
                    className="h-4 w-4 transition-transform duration-200 group-active:translate-x-0.5"
                  />
                </div>
              </Link>
            );
          })}
        </div>
      </div>

      {/* Desktop: fanned deck with auto-cycle */}
      <div className="mx-auto hidden w-full max-w-[360px] rounded-2xl lg:block">
        {/* Fanned 3-card container. The front card sets the height. The back cards pin to its top and bottom edges, so all three keep the same size. */}
        <div className="relative mx-auto w-full pt-4">
          {/* Left peeking back card (previous) */}
          <div
            aria-hidden="true"
            onClick={() => total > 1 && setActiveIndex(leftIndex)}
            className={`absolute bottom-0 left-0 top-4 w-[82%] origin-bottom-left -rotate-[8deg] rounded-[22px] border p-6 shadow-lg transition-all duration-500 ${leftTheme.surface} ${
              total > 1 ? "cursor-pointer hover:-rotate-[10deg]" : ""
            }`}
          >
            <span
              className={`absolute -top-2 left-10 h-2.5 w-14 rounded-t-md ${leftTheme.tabStrip}`}
            />
            {leftCard && (
              <p className="truncate text-lg font-extrabold tracking-tight text-edu-teal opacity-60">
                {leftCard.programCode}
              </p>
            )}
          </div>

          {/* Right peeking back card (next) */}
          <div
            aria-hidden="true"
            onClick={() => total > 1 && setActiveIndex(rightIndex)}
            className={`absolute bottom-0 right-0 top-4 w-[82%] origin-bottom-right rotate-[6deg] rounded-[22px] border p-6 shadow-lg transition-all duration-500 ${rightTheme.surface} ${
              total > 1 ? "cursor-pointer hover:rotate-[8deg]" : ""
            }`}
          >
            <span
              className={`absolute -top-2 right-10 h-2.5 w-14 rounded-t-md ${rightTheme.tabStrip}`}
            />
            {rightCard && (
              <p className="truncate text-right text-lg font-extrabold tracking-tight text-edu-teal opacity-60">
                {rightCard.programCode}
              </p>
            )}
          </div>

          {/* Front active card — changing `key` replays .edu-deck-enter */}
          <Link
            key={activeCard.id}
            href={activeCard.href}
            className={`edu-deck-enter group relative z-10 mx-auto flex min-h-[380px] w-[86%] flex-col justify-between rounded-[22px] border p-7 shadow-2xl transition-transform duration-300 hover:-translate-y-1 ${activeTheme.surface}`}
          >
            <div>
              {/* Program badge heading */}
              <p className="text-3xl font-extrabold uppercase leading-none tracking-tight text-edu-teal">
                {activeCard.programCode}
              </p>
              <p
                className={`mt-2 text-[11px] font-bold uppercase tracking-[0.12em] ${activeTheme.muted}`}
              >
                {[activeCard.researchType, activeCard.yearLabel]
                  .filter(Boolean)
                  .join(" · ")}
              </p>

              {/* Divider */}
              <div className={`my-4 border-t ${activeTheme.divider}`} />

              {/* Study title & authors */}
              <h2 className="text-xl font-bold leading-snug tracking-tight text-edu-teal [overflow-wrap:anywhere]">
                {activeCard.title}
              </h2>
              <p
                className={`mt-1.5 line-clamp-2 text-xs font-medium ${activeTheme.muted}`}
              >
                {activeCard.authors}
              </p>

              {/* Short abstract preview when available, otherwise clean V4 preview lines */}
              {!activeCard.isPlaceholder && activeCard.abstract ? (
                <p
                  className={`mt-5 line-clamp-5 text-xs leading-relaxed [overflow-wrap:anywhere] ${activeTheme.muted}`}
                >
                  {activeCard.abstract}
                </p>
              ) : (
                <div aria-hidden="true" className="mt-8 space-y-2.5">
                  <span
                    className={`block h-1.5 w-full rounded-full opacity-55 ${activeTheme.bar}`}
                  />
                  <span
                    className={`block h-1.5 w-11/12 rounded-full opacity-55 ${activeTheme.bar}`}
                  />
                  <span
                    className={`block h-1.5 w-4/5 rounded-full opacity-55 ${activeTheme.bar}`}
                  />
                  <span
                    className={`block h-1.5 w-2/3 rounded-full opacity-40 ${activeTheme.bar}`}
                  />
                </div>
              )}
            </div>

            {/* Bottom footer strip */}
            <div
              className={`mt-6 flex items-center justify-between border-t pt-3.5 text-xs font-semibold text-edu-teal ${activeTheme.divider}`}
            >
              <span className="inline-flex items-center gap-1.5">
                <FileText aria-hidden="true" className="h-3.5 w-3.5" />
                <span>
                  {activeCard.isPlaceholder
                    ? `Explore ${activeCard.programCode}`
                    : "Read study"}
                </span>
              </span>
              <ArrowUpRight
                aria-hidden="true"
                className="h-4 w-4 transition-transform duration-200 group-hover:-translate-y-0.5 group-hover:translate-x-0.5"
              />
            </div>
          </Link>
        </div>

        {/* Clickable dot switcher (mirrors V3 Motion components panel) */}
        {total > 1 && (
          <div
            className="mt-4 flex items-center justify-center gap-2"
            aria-label="Featured study cards"
          >
            {deckCards.map((card, index) => {
              const isActive = index === safeIndex;
              return (
                <button
                  key={card.id}
                  type="button"
                  aria-label={`Show ${card.programCode} card`}
                  aria-pressed={isActive}
                  onClick={() => setActiveIndex(index)}
                  className={`flex h-6 w-6 items-center justify-center rounded-full border transition-all active:scale-90 ${
                    isActive
                      ? "border-edu-gold bg-[#0A4E57]"
                      : "border-white/25 bg-transparent hover:border-white/60"
                  }`}
                >
                  <span
                    className={`rounded-full transition-all ${
                      isActive
                        ? "h-2 w-2 bg-edu-gold"
                        : "h-1.5 w-1.5 bg-white/50"
                    }`}
                  />
                </button>
              );
            })}
          </div>
        )}

        {/* Autoplay progress bar */}
        {total > 1 && !reducedMotion && (
          <div
            aria-hidden="true"
            className="mx-auto mt-2.5 h-0.5 w-24 overflow-hidden rounded-full bg-white/15"
          >
            <span
              key={safeIndex}
              className="edu-deck-progress block h-full rounded-full bg-edu-gold"
              style={{ animationPlayState: isPaused ? "paused" : "running" }}
            />
          </div>
        )}
      </div>
    </div>
  );
}

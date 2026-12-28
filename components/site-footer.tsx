import Link from "next/link";

const EXPLORE_LINKS = [
  { label: "Browse studies", href: "/browse" },
  { label: "Research areas", href: "/research-areas" },
  { label: "How it works", href: "/about#how-it-works" },
  { label: "Contact", href: "/about#contact" },
];

const LEGAL_LINKS = [
  { label: "Privacy", href: "/about#privacy" },
  { label: "Accessibility", href: "/about#accessibility" },
];


export function SiteFooter() {
  return (
    <footer className="bg-edu-teal-dark pb-[calc(4.5rem+env(safe-area-inset-bottom))] text-edu-cream md:pb-0">
      <div className="mx-auto max-w-6xl px-4 py-10 sm:px-6">
        <div className="flex flex-col justify-between gap-8 md:flex-row md:items-start">
          {/* Left: Brand lockup */}
          <div className="max-w-sm">
            <p className="text-base font-extrabold uppercase tracking-tight text-edu-cream">
              EDU ARCHIVE
            </p>
            <p className="mt-1.5 text-sm leading-relaxed text-edu-cream-soft">
              A digital home for education research at BISCAST.
            </p>
          </div>

          {/* Right: Explore links */}
          <div>
            <p className="text-[11px] font-bold uppercase tracking-[0.14em] text-edu-cream-soft">
              Explore
            </p>
            <nav
              aria-label="Footer navigation"
              className="mt-2.5 flex flex-wrap gap-x-5 gap-y-2 text-sm text-edu-cream-soft"
            >
              {EXPLORE_LINKS.map((link) => (
                <Link
                  key={link.label}
                  href={link.href}
                  className="transition-colors hover:text-edu-gold"
                >
                  {link.label}
                </Link>
              ))}
            </nav>
          </div>
        </div>

        {/* Bottom legal bar */}
        <div className="mt-8 flex flex-col items-start justify-between gap-3 border-t border-white/10 pt-5 text-xs text-edu-cream-soft sm:flex-row sm:items-center">
          <p>
            © 2026 EDU Archive · Bicol State College of Applied Sciences and
            Technology
          </p>
          <nav aria-label="Legal" className="flex items-center gap-4">
            {LEGAL_LINKS.map((link) => (
              <Link
                key={link.label}
                href={link.href}
                className="transition-colors hover:text-edu-gold"
              >
                {link.label}
              </Link>
            ))}
          </nav>
        </div>
      </div>
    </footer>
  );
}

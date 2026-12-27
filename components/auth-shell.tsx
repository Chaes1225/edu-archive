import type { ReactNode } from "react";
import Link from "next/link";
import { Archive, ArrowLeft, ArrowUpRight, FileText } from "lucide-react";
import type { AuthPanelData } from "@/lib/auth-panel";

type AuthShellProps = {
  data: AuthPanelData | null;
  children: ReactNode;
};

export function AuthShell({ data, children }: AuthShellProps) {
  const stats = [
    { label: "Published studies", value: data?.publishedCount ?? null },
    { label: "Research areas", value: data?.areaCount ?? null },
    { label: "Programs", value: data?.programCount ?? null },
  ];
  const latest = data?.latestStudy ?? null;

  return (
    <div className="min-h-screen bg-edu-cream text-edu-teal lg:grid lg:grid-cols-[minmax(0,1fr)_minmax(0,0.92fr)]">
      {/* Form side */}
      <div className="flex min-h-screen flex-col px-5 py-6 sm:px-10 sm:py-8 lg:py-10">
        <div className="flex items-center justify-between gap-3 sm:gap-4">
          <Link
            href="/"
            className="group flex min-w-0 items-center gap-2.5 rounded-lg focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-edu-teal focus-visible:ring-offset-2 focus-visible:ring-offset-edu-cream"
          >
            <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg bg-edu-teal text-edu-gold shadow-sm transition-colors group-hover:bg-edu-teal-dark">
              <Archive aria-hidden="true" className="h-[18px] w-[18px]" />
            </span>
            <span className="flex min-w-0 flex-col">
              <span className="text-sm font-extrabold uppercase leading-none tracking-tight text-edu-teal sm:text-[15px]">
                EDU ARCHIVE
              </span>
              <span className="mt-1 truncate text-[11px] font-semibold uppercase leading-none tracking-normal text-[#5E7478] sm:tracking-[0.08em]">
                BISCAST · College of Education
              </span>
            </span>
          </Link>

          <Link
            href="/"
            className="inline-flex shrink-0 items-center gap-1.5 whitespace-nowrap rounded-full border border-[#E0DBD0] bg-white/70 px-3 py-1.5 text-xs font-bold text-[#4D6468] transition-colors hover:border-edu-teal hover:text-edu-teal focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-edu-teal focus-visible:ring-offset-2 focus-visible:ring-offset-edu-cream sm:px-3.5"
          >
            <ArrowLeft aria-hidden="true" className="h-3.5 w-3.5 shrink-0" />
            <span className="sm:hidden">Home</span>
            <span className="hidden sm:inline">Back to home</span>
          </Link>
        </div>

        <main className="flex flex-1 items-start justify-center py-10 sm:py-14 xl:pt-20">
          <div className="w-full max-w-[400px]">{children}</div>
        </main>
      </div>

      {/* Brand side (desktop only) */}
      <aside className="relative hidden overflow-hidden bg-edu-teal text-edu-cream lg:flex lg:flex-col lg:p-12 xl:p-16">
        <div className="flex flex-1 flex-col justify-center">
          <div>
            <h2 className="text-4xl font-extrabold leading-[1.05] tracking-tight text-edu-cream xl:text-5xl">
              Research that
              <span className="block font-editorial text-[1.18em] font-normal leading-[0.98] tracking-normal">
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
            </h2>
            <p className="mt-7 max-w-sm text-sm leading-relaxed text-edu-cream-soft xl:text-base">
              Completed undergraduate research from the College of Education,
              in one place.
            </p>
          </div>

          <div className="mt-12 xl:mt-14">
            <dl className="grid grid-cols-3 gap-4 border-t border-white/15 pt-6">
            {stats.map((stat) => (
              <div key={stat.label}>
                <dt className="text-[11px] font-semibold uppercase tracking-[0.12em] text-edu-cream-soft">
                  {stat.label}
                </dt>
                <dd className="mt-1.5 font-editorial text-4xl leading-none text-edu-cream xl:text-[2.75rem]">
                  {stat.value === null ? (
                    <span className="inline-block h-9 w-10 animate-pulse rounded-md bg-white/10 align-middle" />
                  ) : (
                    stat.value
                  )}
                </dd>
              </div>
            ))}
          </dl>

            {latest && (
              <Link
                href={`/studies/${latest.id}`}
                className="group mt-8 block rounded-2xl border border-[#2A5C63] bg-[#0B464E] p-5 transition-colors hover:border-edu-gold/70 hover:bg-[#0E525B] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-edu-gold focus-visible:ring-offset-2 focus-visible:ring-offset-edu-teal"
              >
                <div className="flex items-center gap-2 text-[11px] font-bold uppercase tracking-[0.12em] text-edu-gold">
                  <FileText aria-hidden="true" className="h-3.5 w-3.5" />
                  <span>Latest published study</span>
                </div>
                <p className="mt-2 font-editorial text-lg leading-snug text-edu-cream">
                  {latest.title}
                </p>
                <div className="mt-3 flex items-center justify-between text-[11px] font-semibold text-edu-cream-soft">
                  <span>
                    {latest.programCode} · {latest.yearLabel}
                  </span>
                  <ArrowUpRight
                    aria-hidden="true"
                    className="h-4 w-4 transition-transform group-hover:-translate-y-0.5 group-hover:translate-x-0.5 group-hover:text-edu-gold"
                  />
                </div>
              </Link>
            )}
          </div>
        </div>

        <p className="relative mt-10 text-xs font-semibold uppercase tracking-[0.14em] text-edu-cream-soft">
          BISCAST · College of Education
        </p>
      </aside>
    </div>
  );
}

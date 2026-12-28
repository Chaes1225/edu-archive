import { Suspense, type ReactNode } from "react";
import Image from "next/image";
import Link from "next/link";
import { Archive, ArrowLeft, ArrowUpRight, BookOpen } from "lucide-react";
import type { AuthPanelData } from "@/lib/auth-panel";
import readingPhoto from "@/public/images/auth-reading.jpg";

type AuthShellProps = {
  panel?: Promise<AuthPanelData> | null;
  children: ReactNode;
};

async function MobileLatestStudy({
  panel,
}: {
  panel: Promise<AuthPanelData>;
}) {
  const data = await panel;
  if (!data.latestStudy) return null;

  return (
    <Link
      href={`/studies/${data.latestStudy.id}`}
      className="edu-fade-up group mt-4 flex max-w-[430px] items-center gap-3 rounded-2xl border border-white/20 bg-white/[0.12] p-2.5 pr-3 text-edu-cream backdrop-blur-md transition-colors hover:bg-white/[0.2] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-edu-gold"
      style={{ animationDelay: "560ms" }}
    >
      <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-edu-gold text-edu-teal">
        <BookOpen aria-hidden="true" className="h-4 w-4" />
      </span>
      <span className="min-w-0 flex-1">
        <span className="block text-[11px] font-bold uppercase tracking-[0.12em] text-edu-gold">
          Latest study · {data.latestStudy.programCode}{" "}
          {data.latestStudy.yearLabel}
        </span>
        <span className="mt-0.5 block truncate text-[13px] font-semibold leading-snug">
          {data.latestStudy.title}
        </span>
      </span>
      <ArrowUpRight
        aria-hidden="true"
        className="h-4 w-4 shrink-0 text-edu-cream transition-transform duration-300 group-hover:-translate-y-0.5 group-hover:translate-x-0.5"
      />
    </Link>
  );
}

async function ArchiveStats({
  panel,
}: {
  panel: Promise<AuthPanelData> | null;
}) {
  if (!panel) {
    return (
      <p className="mt-2 text-xs font-semibold text-[#5E7478]">
        Undergraduate research from the College of Education, in one place.
      </p>
    );
  }

  const data = await panel;
  const stats = [
    { label: "Published studies", value: data.publishedCount },
    { label: "Research areas", value: data.areaCount },
    { label: "Programs", value: data.programCount },
  ];

  return (
    <dl className="mt-3 grid grid-cols-3 gap-3">
      {stats.map((stat) => (
        <div key={stat.label}>
          <dd className="font-editorial text-2xl leading-none text-edu-teal">
            {stat.value}
          </dd>
          <dt className="mt-1 text-[11px] font-semibold uppercase leading-tight tracking-[0.06em] text-[#5E7478]">
            {stat.label}
          </dt>
        </div>
      ))}
    </dl>
  );
}

export function AuthShell({ panel = null, children }: AuthShellProps) {
  return (
    <div className="min-h-screen bg-gradient-to-br from-edu-cream via-[#F7F0E3] to-[#F2E3BE] text-edu-teal">
      {/* ---------- Mobile: photo hero + rising form sheet ---------- */}
      <div className="lg:hidden">
        <section className="relative h-[clamp(380px,56vh,470px)] overflow-hidden bg-edu-teal">
          <div className="edu-hero-in absolute inset-0">
            <Image
              src={readingPhoto}
              alt="A student in school uniform reading a book and writing notes beside a laptop in the library"
              fill
              priority
              placeholder="blur"
              sizes="100vw"
              className="edu-kenburns object-cover object-[60%_center]"
            />
          </div>
          <div
            aria-hidden="true"
            className="pointer-events-none absolute inset-0"
            style={{
              background:
                "linear-gradient(to bottom, rgba(7, 59, 66, 0.72) 0%, rgba(7, 59, 66, 0.16) 32%, rgba(7, 59, 66, 0.58) 60%, rgba(7, 59, 66, 0.96) 100%)",
            }}
          />

          <div className="absolute inset-x-0 top-0 z-10 flex items-center justify-between gap-3 px-5 pt-5 sm:px-10 sm:pt-7">
            <Link
              href="/"
              className="group flex min-w-0 items-center gap-2.5 rounded-full border border-white/25 bg-white/15 py-1.5 pl-1.5 pr-4 text-edu-cream backdrop-blur-md transition-colors hover:bg-white/25 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-edu-gold"
            >
              <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-edu-gold text-edu-teal shadow-sm transition-transform duration-300 group-active:scale-95">
                <Archive aria-hidden="true" className="h-4 w-4" />
              </span>
              <span className="text-sm font-extrabold uppercase leading-none tracking-tight">
                EDU ARCHIVE
              </span>
            </Link>

            <Link
              href="/"
              className="inline-flex shrink-0 items-center gap-1.5 rounded-full border border-white/30 bg-white/15 px-3.5 py-1.5 text-xs font-bold text-edu-cream backdrop-blur-md transition-colors hover:bg-white/25 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-edu-gold"
            >
              <ArrowLeft aria-hidden="true" className="h-3.5 w-3.5 shrink-0" />
              <span>Home</span>
            </Link>
          </div>

          <div className="absolute inset-x-0 bottom-0 z-10 px-5 pb-10 sm:px-10 sm:pb-12">
            <h1 className="font-editorial text-[2.15rem] leading-[1.04] text-edu-cream [text-shadow:0_2px_18px_rgba(7,59,66,0.55)] sm:text-[2.75rem]">
              <span className="edu-word" style={{ animationDelay: "120ms" }}>
                Research
              </span>{" "}
              <span className="edu-word" style={{ animationDelay: "180ms" }}>
                that
              </span>{" "}
              <span
                className="edu-word text-edu-gold"
                style={{ animationDelay: "240ms" }}
              >
                moves
              </span>{" "}
              <span
                className="edu-word text-edu-gold"
                style={{ animationDelay: "300ms" }}
              >
                education
              </span>{" "}
              <span className="edu-word" style={{ animationDelay: "360ms" }}>
                forward.
              </span>
            </h1>

            {panel && (
              <Suspense fallback={null}>
                <MobileLatestStudy panel={panel} />
              </Suspense>
            )}
          </div>
        </section>

        <div className="edu-sheet-in relative z-10 -mt-5 rounded-t-[30px] bg-[#FAF6EE]/95 px-5 pb-10 pt-7 shadow-[0_-18px_40px_-24px_rgba(7,59,66,0.45)] backdrop-blur-xl sm:px-10">
          <div className="mx-auto w-full max-w-[430px]">{children}</div>
        </div>
      </div>

      {/* ---------- Desktop: split form + photo panel ---------- */}
      <div className="hidden min-h-screen w-full grid-cols-1 lg:grid lg:grid-cols-[1fr_1.04fr] lg:p-3">
        {/* Form side */}
        <div className="flex flex-col px-5 py-6 sm:px-10 sm:py-8 lg:px-14 lg:py-10 xl:px-20">
          <div className="flex items-center justify-between gap-3 sm:gap-4">
            <Link
              href="/"
              className="group flex min-w-0 items-center gap-2.5 rounded-full border border-[#D9D2C3] bg-white/60 py-1.5 pl-1.5 pr-4 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-edu-teal focus-visible:ring-offset-2 focus-visible:ring-offset-edu-cream"
            >
              <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-edu-teal text-edu-gold shadow-sm transition-colors group-hover:bg-edu-teal-dark">
                <Archive aria-hidden="true" className="h-4 w-4" />
              </span>
              <span className="flex min-w-0 flex-col">
                <span className="text-sm font-extrabold uppercase leading-none tracking-tight text-edu-teal sm:text-[15px]">
                  EDU ARCHIVE
                </span>
                <span className="mt-1 hidden truncate text-[11px] font-semibold uppercase leading-none tracking-[0.08em] text-[#5E7478] sm:block">
                  BISCAST · College of Education
                </span>
              </span>
            </Link>

            <Link
              href="/"
              className="inline-flex shrink-0 items-center gap-1.5 whitespace-nowrap rounded-full border border-[#D9D2C3] bg-white/70 px-3 py-1.5 text-xs font-bold text-[#4D6468] transition-colors hover:border-edu-teal hover:text-edu-teal focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-edu-teal focus-visible:ring-offset-2 focus-visible:ring-offset-edu-cream sm:px-3.5"
            >
              <ArrowLeft aria-hidden="true" className="h-3.5 w-3.5 shrink-0" />
              <span className="sm:hidden">Home</span>
              <span className="hidden sm:inline">Back to home</span>
            </Link>
          </div>

          <main className="flex flex-1 items-center justify-center py-8 sm:py-10">
            <div className="edu-fade-up w-full max-w-[420px]">{children}</div>
          </main>

          <p className="hidden text-center text-[11px] font-semibold uppercase tracking-[0.14em] text-[#5E7478] lg:block">
            BISCAST · College of Education
          </p>
        </div>

        {/* Photo side (desktop only) */}
        <div className="relative hidden overflow-hidden bg-edu-teal lg:block lg:rounded-[30px]">
          <Image
            src={readingPhoto}
            alt="A student in school uniform reading a book and writing notes beside a laptop in the library"
            fill
            placeholder="blur"
            sizes="(min-width: 1024px) 52vw, 100vw"
            className="edu-kenburns object-cover object-center"
          />
          <div
            aria-hidden="true"
            className="pointer-events-none absolute inset-0"
            style={{
              background:
                "radial-gradient(ellipse at top left, rgba(7, 59, 66, 0.62) 0%, rgba(7, 59, 66, 0) 58%), linear-gradient(to top, rgba(7, 59, 66, 0.78) 0%, rgba(7, 59, 66, 0.12) 45%, rgba(7, 59, 66, 0.22) 100%)",
            }}
          />

          <div className="edu-float absolute left-6 top-6 z-10 max-w-[320px]">
            <p className="text-[11px] font-bold uppercase tracking-[0.14em] text-edu-gold">
              EDU Archive
            </p>
            <p className="mt-2 text-balance font-editorial text-[2rem] leading-[1.04] text-edu-cream [text-shadow:0_2px_16px_rgba(7,59,66,0.65)] xl:text-[2.25rem]">
              Research that <span className="text-edu-gold">moves education</span>{" "}
              forward.
            </p>
          </div>

          <div className="edu-float-slow absolute bottom-6 left-6 z-10 w-[min(320px,calc(100%-3rem))] rounded-2xl border border-white/70 bg-white/95 p-4 shadow-[0_20px_45px_-22px_rgba(7,59,66,0.6)] backdrop-blur">
            <div className="flex items-center gap-2 text-[11px] font-bold uppercase tracking-[0.12em] text-edu-coral">
              <BookOpen aria-hidden="true" className="h-3.5 w-3.5" />
              <span>In the archive</span>
            </div>
            <Suspense
              fallback={
                <div className="mt-3 grid grid-cols-3 gap-3" aria-hidden="true">
                  {[0, 1, 2].map((item) => (
                    <div key={item}>
                      <div className="h-6 w-10 animate-pulse rounded bg-edu-cream-soft" />
                      <div className="mt-2 h-3 w-16 animate-pulse rounded bg-edu-cream-soft" />
                    </div>
                  ))}
                </div>
              }
            >
              <ArchiveStats panel={panel} />
            </Suspense>
          </div>
        </div>
      </div>
    </div>
  );
}

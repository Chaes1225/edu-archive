import { Suspense } from "react";
import type { Metadata } from "next";
import { connection } from "next/server";
import Link from "next/link";
import {
  ArrowRight,
  BookOpen,
  CheckCircle2,
  Eye,
  GraduationCap,
  Layers,
  Lock,
  MapPin,
  Search,
  ShieldCheck,
} from "lucide-react";
import { createClient } from "@/lib/supabase/server";
import { SiteHeader } from "@/components/site-header";
import { SiteFooter } from "@/components/site-footer";

export const metadata: Metadata = {
  title: "About & Help — EDU Archive",
  description:
    "Learn how EDU Archive works, view participating College of Education programs, and review privacy, accessibility, and contact details.",
};

type ProgramRow = {
  id: number | string;
  code: string;
  name: string | null;
};

const QUICK_JUMP_LINKS = [
  { label: "How it works", href: "#how-it-works" },
  { label: "Contact", href: "#contact" },
  { label: "Privacy", href: "#privacy" },
  { label: "Accessibility", href: "#accessibility" },
];

const HOW_IT_WORKS_STEPS = [
  {
    step: "01",
    title: "Search or browse freely",
    description:
      "Anyone can search titles, abstracts, authors, and keywords on Browse, or explore all 10 research clusters filtered by program.",
    icon: Search,
    iconStyle: "bg-edu-mint text-edu-teal",
  },
  {
    step: "02",
    title: "Inspect records & copy citations",
    description:
      "Open any published study record to read its full abstract, jump to related studies, and copy formatted APA 7, MLA 9, or Chicago citations.",
    icon: Layers,
    iconStyle: "bg-edu-peach text-edu-coral",
  },
  {
    step: "03",
    title: "Sign in for PDFs & bookmarks",
    description:
      "Registered members can save studies to their personal library and open full-text PDF documents through temporary 5-minute signed links.",
    icon: Lock,
    iconStyle: "bg-edu-cream-soft text-edu-teal",
  },
];

async function AboutDynamicOverview() {
  // Run on every request, not during prerender. Supabase auth reads the
  // current time, which Next.js does not allow while prerendering.
  await connection();
  const supabase = await createClient();

  const [
    { count: studyCount, error: studyError },
    { count: areaCount, error: areaError },
    { data: programs, error: programError },
  ] = await Promise.all([
    supabase
      .from("studies")
      .select("id", { count: "exact", head: true })
      .eq("status", "published"),
    supabase.from("areas").select("id", { count: "exact", head: true }),
    supabase
      .from("programs")
      .select("id, code, name")
      .order("id", { ascending: true }),
  ]);

  const programList = (programs ?? []) as ProgramRow[];
  const hasLoadError = Boolean(studyError || areaError || programError);

  return (
    <div className="space-y-6">
      {hasLoadError && (
        <div className="rounded-xl border border-[#EBC6B5] bg-edu-peach px-4 py-3 text-xs font-medium text-edu-teal">
          Live archive counts could not be loaded right now. Try refreshing the
          page.
        </div>
      )}

      {/* Live Repository Counts */}
      <div className="grid gap-4 sm:grid-cols-3">
        <div className="flex items-center gap-4 rounded-2xl border border-[#E6E1D6] bg-white p-5 shadow-sm">
          <span className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-edu-mint text-edu-teal">
            <BookOpen aria-hidden="true" className="h-5 w-5" />
          </span>
          <div>
            <p className="text-2xl font-extrabold tabular-nums text-edu-teal">
              {studyError ? "—" : (studyCount ?? 0)}
            </p>
            <p className="text-xs font-semibold text-[#5E7478]">
              Published studies
            </p>
          </div>
        </div>

        <div className="flex items-center gap-4 rounded-2xl border border-[#E6E1D6] bg-white p-5 shadow-sm">
          <span className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-edu-peach text-edu-coral">
            <Layers aria-hidden="true" className="h-5 w-5" />
          </span>
          <div>
            <p className="text-2xl font-extrabold tabular-nums text-edu-teal">
              {areaError ? "—" : (areaCount ?? 0)}
            </p>
            <p className="text-xs font-semibold text-[#5E7478]">
              Research areas
            </p>
          </div>
        </div>

        <div className="flex items-center gap-4 rounded-2xl border border-[#E6E1D6] bg-white p-5 shadow-sm">
          <span className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-edu-cream-soft text-edu-teal">
            <GraduationCap aria-hidden="true" className="h-5 w-5" />
          </span>
          <div>
            <p className="text-2xl font-extrabold tabular-nums text-edu-teal">
              {programError ? "—" : programList.length}
            </p>
            <p className="text-xs font-semibold text-[#5E7478]">
              Degree programs
            </p>
          </div>
        </div>
      </div>

      {/* Participating Programs from Supabase */}
      {programList.length > 0 && (
        <div className="rounded-2xl border border-[#E6E1D6] bg-white p-6 shadow-sm sm:p-7">
          <p className="text-[11px] font-bold uppercase tracking-[0.14em] text-edu-coral">
            Participating programs
          </p>
          <h2 className="mt-1 text-lg font-extrabold tracking-tight text-edu-teal">
            College of Education collections
          </h2>

          <div className="mt-4 grid gap-3 sm:grid-cols-2">
            {programList.map((program) => (
              <Link
                key={program.id}
                href={`/research-areas?program=${encodeURIComponent(program.code)}`}
                className="group flex items-start justify-between gap-3 rounded-xl border border-[#EFEAE0] bg-[#FBF9F4] p-4 transition-colors hover:border-edu-teal hover:bg-edu-mint"
              >
                <div className="min-w-0">
                  <span className="inline-flex rounded-full bg-edu-teal px-2.5 py-0.5 text-[10px] font-bold uppercase tracking-[0.1em] text-edu-cream">
                    {program.code}
                  </span>
                  <p className="mt-2 text-xs font-semibold leading-snug text-edu-teal sm:text-sm">
                    {program.name || `${program.code} Program`}
                  </p>
                </div>
                <ArrowRight
                  aria-hidden="true"
                  className="mt-1 h-4 w-4 shrink-0 text-[#6B8083] transition-transform duration-200 group-hover:translate-x-0.5 group-hover:text-edu-teal"
                />
              </Link>
            ))}
          </div>
        </div>
      )}
    </div>
  );
}

function AboutStatsSkeleton() {
  return (
    <div className="space-y-6">
      <div className="grid gap-4 sm:grid-cols-3">
        {[1, 2, 3].map((item) => (
          <div
            key={item}
            className="h-24 animate-pulse rounded-2xl border border-[#E6E1D6] bg-white"
          />
        ))}
      </div>
      <div className="h-44 animate-pulse rounded-2xl border border-[#E6E1D6] bg-white" />
    </div>
  );
}

export default function AboutPage() {
  return (
    <div className="flex min-h-screen flex-col">
      <SiteHeader />

      <main className="flex-1">
        {/* V4 Soft Mint Header Banner */}
        <section className="border-b border-[#CBE0DC] bg-edu-mint text-edu-teal">
          <div className="mx-auto max-w-6xl px-4 py-12 sm:px-6 sm:py-14">
            <nav aria-label="Breadcrumb" className="text-xs text-[#4D6468]">
              <Link
                href="/"
                className="font-medium text-edu-teal hover:underline"
              >
                Home
              </Link>
              <span aria-hidden="true" className="mx-1.5">
                /
              </span>
              <span aria-current="page">About</span>
            </nav>

            <p className="mt-4 text-[11px] font-bold uppercase tracking-[0.16em] text-edu-coral">
              About &amp; help
            </p>
            <h1 className="mt-2 max-w-3xl text-3xl font-extrabold tracking-tight sm:text-4xl">
              Preserving College of Education undergraduate research
            </h1>
            <p className="mt-3 max-w-2xl text-sm leading-relaxed text-[#4D6468] sm:text-base">
              EDU Archive is the centralized digital research repository for the
              College of Education at Bicol State College of Applied Sciences
              and Technology (BISCAST), built to make approved undergraduate
              studies organized, searchable, and easy to cite.
            </p>

            {/* In-page anchor navigation */}
            <nav
              aria-label="About page sections"
              className="mt-7 flex flex-wrap gap-2"
            >
              {QUICK_JUMP_LINKS.map((item) => (
                <a
                  key={item.href}
                  href={item.href}
                  className="inline-flex items-center rounded-full border border-[#B7D3CE] bg-white px-4 py-2 text-xs font-bold text-edu-teal transition-colors hover:border-edu-teal hover:bg-edu-teal hover:text-edu-cream"
                >
                  {item.label}
                </a>
              ))}
            </nav>
          </div>
        </section>

        {/* Main Warm Cream Content */}
        <div className="mx-auto max-w-6xl space-y-10 px-4 py-12 sm:px-6 sm:py-14">
          {/* Live Snapshot & Programs */}
          <Suspense fallback={<AboutStatsSkeleton />}>
            <AboutDynamicOverview />
          </Suspense>

          {/* How It Works */}
          <section
            id="how-it-works"
            aria-labelledby="how-it-works-heading"
            className="scroll-mt-24 space-y-5"
          >
            <div>
              <p className="text-[11px] font-bold uppercase tracking-[0.16em] text-edu-coral">
                Guide
              </p>
              <h2
                id="how-it-works-heading"
                className="mt-1 text-2xl font-extrabold tracking-tight text-edu-teal sm:text-3xl"
              >
                How it works
              </h2>
              <p className="mt-1.5 max-w-2xl text-sm text-[#5E7478]">
                Every record goes through faculty and administrator review
                before appearing in the public catalog.
              </p>
            </div>

            <div className="grid gap-4 md:grid-cols-3">
              {HOW_IT_WORKS_STEPS.map((item) => {
                const Icon = item.icon;
                return (
                  <article
                    key={item.step}
                    className="rounded-2xl border border-[#E6E1D6] bg-white p-6 shadow-sm"
                  >
                    <div className="flex items-center justify-between">
                      <span
                        className={`flex h-11 w-11 items-center justify-center rounded-xl ${item.iconStyle}`}
                      >
                        <Icon aria-hidden="true" className="h-5 w-5" />
                      </span>
                      <span className="text-sm font-extrabold tabular-nums text-edu-coral">
                        {item.step}
                      </span>
                    </div>
                    <h3 className="mt-4 text-base font-extrabold text-edu-teal">
                      {item.title}
                    </h3>
                    <p className="mt-1.5 text-sm leading-relaxed text-[#5E7478]">
                      {item.description}
                    </p>
                  </article>
                );
              })}
            </div>

            <div className="flex flex-wrap gap-3 pt-1">
              <Link
                href="/browse"
                className="inline-flex items-center gap-1.5 rounded-full bg-edu-coral px-5 py-2.5 text-xs font-bold text-white shadow-sm transition-colors hover:bg-[#BE4528]"
              >
                <span>Browse the archive</span>
                <ArrowRight aria-hidden="true" className="h-3.5 w-3.5" />
              </Link>
              <Link
                href="/research-areas"
                className="inline-flex items-center rounded-full border border-[#CBE0DC] bg-edu-mint px-5 py-2.5 text-xs font-bold text-edu-teal transition-colors hover:border-edu-teal"
              >
                Explore research areas
              </Link>
            </div>
          </section>

          {/* Privacy & Accessibility */}
          <div className="grid gap-6 lg:grid-cols-2">
            {/* Privacy */}
            <section
              id="privacy"
              aria-labelledby="privacy-heading"
              className="scroll-mt-24 rounded-2xl border border-[#E6E1D6] bg-white p-6 shadow-sm sm:p-7"
            >
              <div className="flex items-center gap-3">
                <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-edu-mint text-edu-teal">
                  <ShieldCheck aria-hidden="true" className="h-5 w-5" />
                </span>
                <div>
                  <p className="text-[11px] font-bold uppercase tracking-[0.14em] text-edu-coral">
                    Data protection
                  </p>
                  <h2
                    id="privacy-heading"
                    className="text-xl font-extrabold tracking-tight text-edu-teal"
                  >
                    Privacy
                  </h2>
                </div>
              </div>

              <p className="mt-4 text-sm leading-relaxed text-[#4D6468]">
                EDU Archive handles personal and academic records in compliance
                with the Data Privacy Act of 2012 (Republic Act No. 10173).
                Unpublished manuscripts, student records, and system credentials
                are restricted and never exposed in the public catalog.
              </p>

              <ul className="mt-4 space-y-2.5 text-xs leading-relaxed text-[#4D6468] sm:text-sm">
                <li className="flex items-start gap-2.5">
                  <CheckCircle2
                    aria-hidden="true"
                    className="mt-0.5 h-4 w-4 shrink-0 text-edu-teal"
                  />
                  <span>
                    Role-based access separates Student/Researcher,
                    Faculty/Adviser, and Admin/Dean permissions.
                  </span>
                </li>
                <li className="flex items-start gap-2.5">
                  <CheckCircle2
                    aria-hidden="true"
                    className="mt-0.5 h-4 w-4 shrink-0 text-edu-teal"
                  />
                  <span>
                    Full-text PDFs are stored privately and opened via
                    short-lived 5-minute signed links for signed-in users only.
                  </span>
                </li>
                <li className="flex items-start gap-2.5">
                  <CheckCircle2
                    aria-hidden="true"
                    className="mt-0.5 h-4 w-4 shrink-0 text-edu-teal"
                  />
                  <span>
                    Saved studies and notifications are tied strictly to your
                    individual account.
                  </span>
                </li>
              </ul>
            </section>

            {/* Accessibility */}
            <section
              id="accessibility"
              aria-labelledby="accessibility-heading"
              className="scroll-mt-24 rounded-2xl border border-[#E6E1D6] bg-white p-6 shadow-sm sm:p-7"
            >
              <div className="flex items-center gap-3">
                <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-edu-peach text-edu-coral">
                  <Eye aria-hidden="true" className="h-5 w-5" />
                </span>
                <div>
                  <p className="text-[11px] font-bold uppercase tracking-[0.14em] text-edu-coral">
                    Inclusive access
                  </p>
                  <h2
                    id="accessibility-heading"
                    className="text-xl font-extrabold tracking-tight text-edu-teal"
                  >
                    Accessibility
                  </h2>
                </div>
              </div>

              <p className="mt-4 text-sm leading-relaxed text-[#4D6468]">
                The repository is designed for clear reading and navigation
                across desktop and mobile screens.
              </p>

              <ul className="mt-4 space-y-2.5 text-xs leading-relaxed text-[#4D6468] sm:text-sm">
                <li className="flex items-start gap-2.5">
                  <CheckCircle2
                    aria-hidden="true"
                    className="mt-0.5 h-4 w-4 shrink-0 text-edu-coral"
                  />
                  <span>
                    Structured landmarks, labeled form inputs, breadcrumbs, and
                    keyboard-focusable controls across pages.
                  </span>
                </li>
                <li className="flex items-start gap-2.5">
                  <CheckCircle2
                    aria-hidden="true"
                    className="mt-0.5 h-4 w-4 shrink-0 text-edu-coral"
                  />
                  <span>
                    High-contrast deep teal, cream, and coral typography paired
                    with tabular numerals for readable counts.
                  </span>
                </li>
                <li className="flex items-start gap-2.5">
                  <CheckCircle2
                    aria-hidden="true"
                    className="mt-0.5 h-4 w-4 shrink-0 text-edu-coral"
                  />
                  <span>
                    If you encounter an unreadable PDF scan or a navigation
                    barrier, report it to the College of Education repository
                    administrator so the record can be checked.
                  </span>
                </li>
              </ul>
            </section>
          </div>

          {/* Contact Card */}
          <section
            id="contact"
            aria-labelledby="contact-heading"
            className="scroll-mt-24 rounded-2xl bg-edu-teal p-7 text-edu-cream shadow-sm sm:p-9"
          >
            <div className="flex flex-col justify-between gap-6 md:flex-row md:items-center">
              <div className="max-w-2xl">
                <p className="text-[11px] font-bold uppercase tracking-[0.16em] text-edu-gold">
                  Contact &amp; inquiries
                </p>
                <h2
                  id="contact-heading"
                  className="mt-1.5 text-2xl font-extrabold tracking-tight sm:text-3xl"
                >
                  Reach the repository office
                </h2>
                <p className="mt-2.5 text-sm leading-relaxed text-[#C8D8D8]">
                  For submission questions, metadata corrections, access
                  requests, or privacy inquiries, coordinate directly with the
                  College of Education office or your program research adviser.
                </p>
                <p className="mt-4 inline-flex items-start gap-2 text-xs font-semibold text-edu-cream sm:text-sm">
                  <MapPin
                    aria-hidden="true"
                    className="mt-0.5 h-4 w-4 shrink-0 text-edu-gold"
                  />
                  <span>
                    College of Education (COED), Bicol State College of Applied
                    Sciences and Technology (BISCAST), Peñafrancia Avenue,
                    Barangay Peñafrancia, Naga City, Camarines Sur
                  </span>
                </p>
              </div>

              <div className="flex shrink-0 flex-wrap gap-3">
                <Link
                  href="/browse"
                  className="inline-flex items-center gap-1.5 rounded-full bg-edu-gold px-5 py-2.5 text-xs font-bold text-edu-teal transition-colors hover:bg-[#F3CB72]"
                >
                  <span>Browse studies</span>
                  <ArrowRight aria-hidden="true" className="h-3.5 w-3.5" />
                </Link>
              </div>
            </div>
          </section>
        </div>
      </main>

      <SiteFooter />
    </div>
  );
}

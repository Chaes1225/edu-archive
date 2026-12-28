import { Suspense } from "react";
import Link from "next/link";
import { connection } from "next/server";
import { Archive } from "lucide-react";
import { createClient } from "@/lib/supabase/server";
import { SiteNavLinks } from "@/components/site-nav-links";
import { HeaderUserActions } from "@/components/header-user-actions";
import { MobileTabBar, MobileTabBarFallback } from "@/components/mobile-tab-bar";

async function HeaderAuthSection() {
  // Run this on every request, not during prerender. Supabase auth reads the
  // current time, which Next.js does not allow while prerendering.
  await connection();
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();

  let profileData: { email: string; fullName: string; role: string } | null =
    null;
  let unreadCount = 0;

  if (user) {
    const [{ data: profile }, { count }] = await Promise.all([
      supabase
        .from("profiles")
        .select("full_name, email, role")
        .eq("id", user.id)
        .maybeSingle(),
      supabase
        .from("notifications")
        .select("id", { count: "exact", head: true })
        .eq("user_id", user.id)
        .eq("is_read", false),
    ]);

    profileData = {
      email: profile?.email ?? user.email ?? "",
      fullName: profile?.full_name || user.email?.split("@")[0] || "Member",
      role: profile?.role ?? "student",
    };
    unreadCount = count ?? 0;
  }

  return <HeaderUserActions user={profileData} unreadCount={unreadCount} />;
}

const NAV_FALLBACK_ITEMS = [
  { label: "Home", href: "/" },
  { label: "Browse", href: "/browse" },
  { label: "Research Areas", href: "/research-areas" },
  { label: "About", href: "/about" },
];

function NavLinksFallback() {
  return (
    <nav
      aria-label="Primary"
      className="flex items-center gap-6 overflow-x-auto"
    >
      {NAV_FALLBACK_ITEMS.map((item) => (
        <Link
          key={item.href}
          href={item.href}
          className="whitespace-nowrap py-2 text-sm font-medium text-[#4B6367]"
        >
          {item.label}
        </Link>
      ))}
    </nav>
  );
}

export function SiteHeader() {
  return (
    <>
    <header className="sticky top-0 z-40 w-full border-b border-[#E6E1D6] bg-edu-cream text-edu-teal">
      <div className="mx-auto flex h-16 max-w-6xl items-center justify-between gap-3 px-4 sm:px-6 md:h-[72px] md:gap-4">
        {/* V4 brand lockup */}
        <Link href="/" className="group flex min-w-0 items-center gap-2.5">
          <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg bg-edu-teal text-edu-gold shadow-sm transition-colors group-hover:bg-edu-teal-dark">
            <Archive aria-hidden="true" className="h-[18px] w-[18px]" />
          </span>
          <span className="flex min-w-0 flex-col">
            <span className="whitespace-nowrap text-sm font-extrabold uppercase leading-none tracking-tight text-edu-teal sm:text-[15px]">
              EDU ARCHIVE
            </span>
            <span className="mt-1 hidden text-[11px] font-semibold uppercase leading-none tracking-[0.08em] text-[#5E7478] sm:block">
              BISCAST · College of Education
            </span>
          </span>
        </Link>

        {/* Desktop navigation */}
        <div className="hidden md:block">
          <Suspense fallback={<NavLinksFallback />}>
            <SiteNavLinks />
          </Suspense>
        </div>

        {/* Right actions wrapped in Suspense so the bar renders immediately */}
        <Suspense
          fallback={
            <div className="flex shrink-0 items-center gap-2.5">
              <div className="h-9 w-9 animate-pulse rounded-lg bg-edu-mint" />
              <div className="h-9 w-24 animate-pulse rounded-full bg-[#DCE6E5]" />
            </div>
          }
        >
          <HeaderAuthSection />
        </Suspense>
      </div>

    </header>
    {/* usePathname() must sit inside Suspense so prerendered pages can build */}
    <Suspense fallback={<MobileTabBarFallback />}>
      <MobileTabBar />
    </Suspense>
    </>
  );
}

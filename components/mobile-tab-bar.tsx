"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { Home, Info, Layers, Search } from "lucide-react";

const TABS = [
  {
    label: "Home",
    href: "/",
    icon: Home,
    match: (p: string) => p === "/",
  },
  {
    label: "Browse",
    href: "/browse",
    icon: Search,
    match: (p: string) => p.startsWith("/browse") || p.startsWith("/studies"),
  },
  {
    label: "Areas",
    href: "/research-areas",
    icon: Layers,
    match: (p: string) =>
      p.startsWith("/research-areas") || p.startsWith("/areas"),
  },
  {
    label: "About",
    href: "/about",
    icon: Info,
    match: (p: string) => p.startsWith("/about") || p.startsWith("/help"),
  },
];

// pathname is null in the prerender fallback: no tab is marked active yet.
function TabBar({ pathname }: { pathname: string | null }) {
  // Admin, auth and protected pages keep their own navigation.
  if (
    pathname &&
    (pathname.startsWith("/admin") ||
      pathname.startsWith("/auth") ||
      pathname.startsWith("/protected"))
  ) {
    return null;
  }

  return (
    <nav
      aria-label="Primary mobile"
      className="fixed inset-x-0 bottom-0 z-50 border-t border-[#E6E1D6] bg-edu-cream pb-[env(safe-area-inset-bottom)] shadow-[0_-8px_24px_-16px_rgba(7,59,66,0.35)] md:hidden"
    >
      <ul className="mx-auto flex max-w-md items-stretch">
        {TABS.map(({ label, href, icon: Icon, match }) => {
          const isActive = pathname ? match(pathname) : false;
          return (
            <li key={href} className="flex-1">
              <Link
                href={href}
                aria-current={isActive ? "page" : undefined}
                className={`flex min-h-[60px] flex-col items-center justify-center gap-1 px-1 pb-1.5 pt-2 text-[11px] transition-colors ${
                  isActive
                    ? "font-bold text-edu-teal"
                    : "font-semibold text-[#5E7478] hover:text-edu-teal"
                }`}
              >
                <span
                  className={`flex h-7 w-12 items-center justify-center rounded-full transition-colors ${
                    isActive ? "bg-edu-teal text-edu-gold" : ""
                  }`}
                >
                  <Icon
                    aria-hidden="true"
                    className="h-[19px] w-[19px]"
                    strokeWidth={isActive ? 2.4 : 2}
                  />
                </span>
                <span>{label}</span>
              </Link>
            </li>
          );
        })}
      </ul>
    </nav>
  );
}

export function MobileTabBar() {
  const pathname = usePathname();
  return <TabBar pathname={pathname} />;
}

// Shown while the real bar streams in, so prerendered pages do not wait.
export function MobileTabBarFallback() {
  return <TabBar pathname={null} />;
}

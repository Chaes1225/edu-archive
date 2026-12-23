"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";

const NAV_ITEMS = [
  {
    label: "Home",
    href: "/",
    match: (p: string) => p === "/",
  },
  {
    label: "Browse",
    href: "/browse",
    match: (p: string) => p.startsWith("/browse") || p.startsWith("/studies"),
  },
  {
    label: "Research Areas",
    href: "/research-areas",
    match: (p: string) =>
      p.startsWith("/research-areas") || p.startsWith("/areas"),
  },
  {
    label: "About",
    href: "/about",
    match: (p: string) => p.startsWith("/about") || p.startsWith("/help"),
  },
];

export function SiteNavLinks() {
  const pathname = usePathname();

  return (
    <nav
      aria-label="Primary"
      className="flex items-center gap-6 overflow-x-auto"
    >
      {NAV_ITEMS.map((item) => {
        const isActive = item.match(pathname);

        return (
          <Link
            key={item.href}
            href={item.href}
            aria-current={isActive ? "page" : undefined}
            className={`group relative whitespace-nowrap py-2 text-sm transition-colors ${
              isActive
                ? "font-semibold text-edu-teal"
                : "font-medium text-[#4B6367] hover:text-edu-teal"
            }`}
          >
            {item.label}
            {/* Animated terracotta/coral underline */}
            <span
              aria-hidden="true"
              className={`absolute bottom-0 left-0 h-[2px] w-full origin-left rounded-full bg-edu-coral transition-transform duration-200 ${
                isActive ? "scale-x-100" : "scale-x-0 group-hover:scale-x-100"
              }`}
            />
          </Link>
        );
      })}
    </nav>
  );
}

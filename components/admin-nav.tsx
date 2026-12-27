import Link from "next/link";
import { ClipboardCheck, LayoutDashboard, Users } from "lucide-react";

export type AdminNavKey = "overview" | "reviews" | "users";

const TABS: {
  key: AdminNavKey;
  label: string;
  href: string;
  icon: typeof LayoutDashboard;
  adminOnly?: boolean;
}[] = [
  {
    key: "overview",
    label: "Overview",
    href: "/admin",
    icon: LayoutDashboard,
  },
  {
    key: "reviews",
    label: "Review queue",
    href: "/admin/reviews",
    icon: ClipboardCheck,
  },
  {
    key: "users",
    label: "Users",
    href: "/admin/users",
    icon: Users,
    adminOnly: true,
  },
];

export function AdminNav({
  isAdmin,
  active,
}: {
  isAdmin: boolean;
  active: AdminNavKey;
}) {
  const tabs = TABS.filter((tab) => !tab.adminOnly || isAdmin);

  return (
    <nav aria-label="Admin sections" className="mt-7 flex flex-wrap gap-2">
      {tabs.map((tab) => {
        const isActive = tab.key === active;
        const Icon = tab.icon;

        return (
          <Link
            key={tab.key}
            href={tab.href}
            aria-current={isActive ? "page" : undefined}
            className={`inline-flex items-center gap-1.5 rounded-full border px-4 py-2 text-xs font-bold transition-colors ${
              isActive
                ? "border-edu-teal bg-edu-teal text-edu-cream"
                : "border-[#B7D3CE] bg-white text-edu-teal hover:border-edu-teal"
            }`}
          >
            <Icon aria-hidden="true" className="h-3.5 w-3.5" />
            <span>{tab.label}</span>
          </Link>
        );
      })}
    </nav>
  );
}

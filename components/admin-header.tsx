import Link from "next/link";
import { AdminNav, type AdminNavKey } from "@/components/admin-nav";

type AdminHeaderProps = {
  eyebrow: string;
  title: string;
  subtitle: string;
  active: AdminNavKey;
  isAdmin?: boolean;
  showNav?: boolean;
};

export function AdminHeader({
  eyebrow,
  title,
  subtitle,
  active,
  isAdmin = false,
  showNav = true,
}: AdminHeaderProps) {
  const showSectionCrumb = showNav && active !== "overview";

  return (
    <section className="border-b border-[#CBE0DC] bg-edu-mint text-edu-teal">
      <div className="mx-auto max-w-6xl px-4 py-10 sm:px-6 sm:py-12">
        <nav aria-label="Breadcrumb" className="text-xs text-[#4D6468]">
          <Link href="/" className="font-medium text-edu-teal hover:underline">
            Home
          </Link>
          {showSectionCrumb && (
            <>
              <span aria-hidden="true" className="mx-1.5">
                /
              </span>
              <Link
                href="/admin"
                className="font-medium text-edu-teal hover:underline"
              >
                Admin
              </Link>
            </>
          )}
          <span aria-hidden="true" className="mx-1.5">
            /
          </span>
          <span aria-current="page">{title}</span>
        </nav>

        <p className="mt-4 text-[11px] font-bold uppercase tracking-[0.16em] text-edu-coral">
          {eyebrow}
        </p>
        <h1 className="mt-2 text-3xl font-extrabold tracking-tight sm:text-4xl">
          {title}
        </h1>
        <p className="mt-2 max-w-2xl text-sm text-[#4D6468] sm:text-base">
          {subtitle}
        </p>

        {showNav && <AdminNav isAdmin={isAdmin} active={active} />}
      </div>
    </section>
  );
}

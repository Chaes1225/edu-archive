"use client";

import { useEffect, useRef, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  Bookmark,
  ChevronDown,
  ClipboardCheck,
  LayoutDashboard,
  LogOut,
  Upload,
} from "lucide-react";
import { createClient } from "@/lib/supabase/client";
import { NotificationsDropdown } from "@/components/notifications-dropdown";

type HeaderUser = {
  email: string;
  fullName?: string | null;
  role?: string | null;
};

type HeaderUserActionsProps = {
  user: HeaderUser | null;
  unreadCount?: number;
};

function formatRoleLabel(role?: string | null): string {
  const normalized = (role ?? "student").toLowerCase();
  if (normalized === "admin") return "Admin";
  if (normalized === "faculty") return "Faculty adviser";
  return "Student";
}

export function HeaderUserActions({
  user,
  unreadCount = 0,
}: HeaderUserActionsProps) {
  const router = useRouter();
  const accountMenuRef = useRef<HTMLDivElement | null>(null);

  const [openMenu, setOpenMenu] = useState<"notifications" | "account" | null>(
    null,
  );
  const [signingOut, setSigningOut] = useState(false);

  // Close account menu on outside click or Escape key
  useEffect(() => {
    if (openMenu !== "account") return;

    function handleClickOutside(event: MouseEvent) {
      if (
        accountMenuRef.current &&
        !accountMenuRef.current.contains(event.target as Node)
      ) {
        setOpenMenu(null);
      }
    }

    function handleKeyDown(event: KeyboardEvent) {
      if (event.key === "Escape") {
        setOpenMenu(null);
      }
    }

    document.addEventListener("mousedown", handleClickOutside);
    document.addEventListener("keydown", handleKeyDown);
    return () => {
      document.removeEventListener("mousedown", handleClickOutside);
      document.removeEventListener("keydown", handleKeyDown);
    };
  }, [openMenu]);

  async function handleSignOut() {
    setSigningOut(true);
    setOpenMenu(null);

    const supabase = createClient();
    await supabase.auth.signOut();

    setSigningOut(false);
    router.push("/");
    router.refresh();
  }

  // Signed-out header actions
  if (!user) {
    return (
      <div className="flex shrink-0 items-center gap-2 sm:gap-2.5">
        <Link
          href="/bookmarks"
          aria-label="Saved studies"
          title="Saved studies"
          className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl border border-[#CBE0DC] bg-edu-mint text-edu-teal transition-colors hover:border-edu-teal hover:bg-edu-teal hover:text-edu-cream"
        >
          <Bookmark aria-hidden="true" className="h-4 w-4" />
        </Link>

        <Link
          href="/auth/login"
          className="inline-flex h-9 shrink-0 items-center justify-center whitespace-nowrap rounded-full bg-edu-teal px-3.5 text-xs font-bold text-edu-cream shadow-sm transition-colors hover:bg-edu-teal-dark sm:px-4"
        >
          Sign in
        </Link>
      </div>
    );
  }

  const displayName =
    user.fullName?.trim() || user.email.split("@")[0] || "Account";
  const initial = displayName.charAt(0).toUpperCase() || "A";
  const normalizedRole = (user.role ?? "student").toLowerCase();
  const isStaff = normalizedRole === "admin" || normalizedRole === "faculty";
  const isAdmin = normalizedRole === "admin";

  return (
    <div className="flex shrink-0 items-center gap-2 sm:gap-2.5">
      {/* Facebook-style Bell dropdown */}
      <NotificationsDropdown
        initialUnreadCount={unreadCount}
        isOpen={openMenu === "notifications"}
        onToggle={() =>
          setOpenMenu((prev) =>
            prev === "notifications" ? null : "notifications",
          )
        }
        onClose={() =>
          setOpenMenu((prev) => (prev === "notifications" ? null : prev))
        }
      />

      {/* Saved studies button (desktop/tablet; inside account menu on phones) */}
      <Link
        href="/bookmarks"
        aria-label="Saved studies"
        title="Saved studies"
        className="hidden h-9 w-9 shrink-0 items-center justify-center rounded-xl border border-[#CBE0DC] bg-edu-mint text-edu-teal transition-colors hover:border-edu-teal hover:bg-edu-teal hover:text-edu-cream sm:flex"
      >
        <Bookmark aria-hidden="true" className="h-4 w-4" />
      </Link>

      {/* Account dropdown: compact initial circle on phones, full name on sm+ */}
      <div ref={accountMenuRef} className="relative shrink-0">
        <button
          type="button"
          onClick={() =>
            setOpenMenu((prev) => (prev === "account" ? null : "account"))
          }
          aria-label={`Account menu for ${displayName}`}
          aria-expanded={openMenu === "account"}
          aria-haspopup="menu"
          className="inline-flex h-9 w-9 shrink-0 items-center justify-center whitespace-nowrap rounded-full bg-edu-teal text-xs font-bold text-edu-cream shadow-sm transition-colors hover:bg-edu-teal-dark sm:w-auto sm:max-w-[160px] sm:gap-1.5 sm:px-3.5"
        >
          <span className="sm:hidden" aria-hidden="true">
            {initial}
          </span>
          <span className="hidden truncate sm:inline">{displayName}</span>
          <ChevronDown
            aria-hidden="true"
            className={`hidden h-3.5 w-3.5 shrink-0 transition-transform duration-200 sm:block ${
              openMenu === "account" ? "rotate-180" : ""
            }`}
          />
        </button>

        {openMenu === "account" && (
          <div
            role="menu"
            className="absolute right-0 top-full z-50 mt-2 w-56 rounded-2xl border border-[#E6E1D6] bg-white p-2 shadow-xl"
          >
            <div className="border-b border-[#EFEAE0] px-3 pb-2.5 pt-1.5">
              <p className="truncate text-sm font-extrabold text-edu-teal">
                {displayName}
              </p>
              <p className="truncate text-[11px] text-[#6B8083]">{user.email}</p>
              <span className="mt-1.5 inline-flex rounded-full bg-edu-mint px-2 py-0.5 text-[10px] font-bold uppercase tracking-[0.08em] text-edu-teal">
                {formatRoleLabel(user.role)}
              </span>
            </div>

            <div className="mt-1.5 space-y-0.5">
              <Link
                href="/upload"
                role="menuitem"
                onClick={() => setOpenMenu(null)}
                className="flex items-center gap-2.5 rounded-xl px-3 py-2 text-xs font-semibold text-edu-teal transition-colors hover:bg-edu-mint"
              >
                <Upload aria-hidden="true" className="h-4 w-4 text-[#4D6468]" />
                <span>Submit a study</span>
              </Link>

              <Link
                href="/bookmarks"
                role="menuitem"
                onClick={() => setOpenMenu(null)}
                className="flex items-center gap-2.5 rounded-xl px-3 py-2 text-xs font-semibold text-edu-teal transition-colors hover:bg-edu-mint"
              >
                <Bookmark
                  aria-hidden="true"
                  className="h-4 w-4 text-[#4D6468]"
                />
                <span>Saved studies</span>
              </Link>

              {isStaff && (
                <Link
                  href={isAdmin ? "/admin" : "/admin/reviews"}
                  role="menuitem"
                  onClick={() => setOpenMenu(null)}
                  className="flex items-center gap-2.5 rounded-xl px-3 py-2 text-xs font-semibold text-edu-teal transition-colors hover:bg-edu-mint"
                >
                  {isAdmin ? (
                    <LayoutDashboard
                      aria-hidden="true"
                      className="h-4 w-4 text-edu-coral"
                    />
                  ) : (
                    <ClipboardCheck
                      aria-hidden="true"
                      className="h-4 w-4 text-edu-coral"
                    />
                  )}
                  <span>{isAdmin ? "Admin dashboard" : "Review queue"}</span>
                </Link>
              )}
            </div>

            <div className="mt-1.5 border-t border-[#EFEAE0] pt-1.5">
              <button
                type="button"
                role="menuitem"
                disabled={signingOut}
                onClick={() => void handleSignOut()}
                className="flex w-full items-center gap-2.5 rounded-xl px-3 py-2 text-left text-xs font-semibold text-edu-coral transition-colors hover:bg-edu-peach disabled:opacity-60"
              >
                <LogOut aria-hidden="true" className="h-4 w-4" />
                <span>{signingOut ? "Signing out..." : "Sign out"}</span>
              </button>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}

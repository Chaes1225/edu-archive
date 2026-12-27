import { Suspense } from "react";
import type { Metadata } from "next";
import { connection } from "next/server";
import { Lock, ShieldAlert, Users } from "lucide-react";
import { createClient } from "@/lib/supabase/server";
import { SiteHeader } from "@/components/site-header";
import { SiteFooter } from "@/components/site-footer";
import { AdminHeader } from "@/components/admin-header";
import { AdminDenied } from "@/components/admin-denied";
import { AdminUserRole } from "@/components/admin-user-role";

export const metadata: Metadata = {
  title: "Users — EDU Archive",
  description: "See all accounts and choose who can review studies.",
};

type UserRow = {
  id: string;
  full_name: string | null;
  email: string | null;
  role: string | null;
};

const ROLE_ORDER: Record<string, number> = {
  admin: 0,
  faculty: 1,
  student: 2,
};

function normalizeRole(role: string | null): string {
  const value = (role ?? "").toLowerCase();
  return value === "admin" || value === "faculty" ? value : "student";
}

const SUBTITLE = "See every account and choose who can review studies.";

async function UsersContent() {
  // Run on every request, not during prerender. Supabase auth reads the
  // current time, which Next.js does not allow while prerendering.
  await connection();
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) {
    return (
      <>
        <AdminHeader
          eyebrow="For admins"
          title="Users"
          subtitle={SUBTITLE}
          active="users"
          showNav={false}
        />
        <AdminDenied
          icon={<Lock aria-hidden="true" className="h-5 w-5" />}
          title="Sign in to manage users"
          message="Only admin accounts can see the user list and change roles."
          primary={{ href: "/auth/login?next=/admin/users", label: "Sign in" }}
          secondary={{ href: "/browse", label: "Browse studies" }}
        />
      </>
    );
  }

  const { data: myProfile } = await supabase
    .from("profiles")
    .select("id, role")
    .eq("id", user.id)
    .maybeSingle();

  const myRole = normalizeRole(myProfile?.role ?? null);

  if (myRole !== "admin") {
    return (
      <>
        <AdminHeader
          eyebrow="For admins"
          title="Users"
          subtitle={SUBTITLE}
          active="users"
          showNav={false}
        />
        <AdminDenied
          icon={<ShieldAlert aria-hidden="true" className="h-5 w-5" />}
          title="Admin access only"
          message="Only admin accounts can see the user list and change roles. Ask an admin if you need a role change."
          primary={{ href: "/upload", label: "Go to Submit a study" }}
          secondary={{ href: "/browse", label: "Browse studies" }}
        />
      </>
    );
  }

  const { data: userRows, error: usersError } = await supabase
    .from("profiles")
    .select("id, full_name, email, role");

  const users = ((userRows ?? []) as UserRow[]).sort((a, b) => {
    const roleDiff =
      (ROLE_ORDER[normalizeRole(a.role)] ?? 9) -
      (ROLE_ORDER[normalizeRole(b.role)] ?? 9);
    if (roleDiff !== 0) return roleDiff;
    return (a.full_name ?? a.email ?? "").localeCompare(
      b.full_name ?? b.email ?? "",
    );
  });

  const adminCount = users.filter((u) => normalizeRole(u.role) === "admin").length;
  const facultyCount = users.filter((u) => normalizeRole(u.role) === "faculty").length;
  const studentCount = users.length - adminCount - facultyCount;

  return (
    <>
      <AdminHeader
        eyebrow="For admins"
        title="Users"
        subtitle={SUBTITLE}
        active="users"
        isAdmin
      />

      <section className="mx-auto max-w-6xl space-y-5 px-4 py-10 sm:px-6 sm:py-12">
        {usersError && (
          <div className="rounded-xl border border-[#EBC6B5] bg-edu-peach px-4 py-3 text-xs font-medium text-edu-teal">
            Could not load the user list right now. Please refresh the page.
          </div>
        )}

        <p className="text-xs font-semibold text-[#5E7478]">
          <span className="font-bold text-edu-teal">
            {users.length} {users.length === 1 ? "account" : "accounts"}
          </span>{" "}
          · {adminCount} {adminCount === 1 ? "admin" : "admins"} ·{" "}
          {facultyCount} {facultyCount === 1 ? "adviser" : "advisers"} ·{" "}
          {studentCount} {studentCount === 1 ? "student" : "students"}
        </p>

        {!usersError && users.length === 0 ? (
          <div className="rounded-2xl border border-[#E6E1D6] bg-white px-6 py-14 text-center shadow-sm">
            <Users aria-hidden="true" className="mx-auto h-8 w-8 text-[#B8C7C8]" />
            <p className="mt-2.5 text-sm font-bold text-edu-teal">
              No accounts found yet
            </p>
            <p className="mx-auto mt-1 max-w-sm text-xs text-[#6B8083]">
              Accounts appear here after people sign up.
            </p>
          </div>
        ) : (
          users.length > 0 && (
            <ul className="edu-fade-up divide-y divide-[#EFEAE0] overflow-hidden rounded-2xl border border-[#E6E1D6] bg-white shadow-sm">
              {users.map((row) => {
                const role = normalizeRole(row.role);
                const displayName =
                  row.full_name?.trim() || row.email?.trim() || "Unnamed account";
                const isSelf = row.id === user.id;

                return (
                  <li
                    key={row.id}
                    className="flex flex-col gap-3 px-5 py-4 sm:flex-row sm:items-center sm:justify-between sm:gap-6 sm:px-6"
                  >
                    <div className="min-w-0">
                      <p className="flex flex-wrap items-center gap-2 text-sm font-bold text-edu-teal">
                        <span className="truncate">{displayName}</span>
                        {isSelf && (
                          <span className="rounded-full bg-edu-mint px-2 py-0.5 text-[10px] font-bold uppercase tracking-[0.08em] text-edu-teal">
                            You
                          </span>
                        )}
                      </p>
                      <p className="mt-0.5 truncate text-xs text-[#6B8083]">
                        {row.email || "No email on file"}
                      </p>
                    </div>

                    <AdminUserRole
                      userId={row.id}
                      userName={displayName}
                      currentRole={role}
                      isSelf={isSelf}
                    />
                  </li>
                );
              })}
            </ul>
          )
        )}
      </section>
    </>
  );
}

function UsersSkeleton() {
  return (
    <div>
      <div className="h-60 animate-pulse bg-edu-mint" />
      <div className="mx-auto max-w-6xl space-y-5 px-4 py-10 sm:px-6 sm:py-12">
        <div className="h-4 w-56 animate-pulse rounded bg-[#EDE8DD]" />
        <div className="h-80 animate-pulse rounded-2xl border border-[#E6E1D6] bg-white" />
      </div>
    </div>
  );
}

export default function AdminUsersPage() {
  return (
    <div className="flex min-h-screen flex-col">
      <SiteHeader />
      <main className="flex-1">
        <Suspense fallback={<UsersSkeleton />}>
          <UsersContent />
        </Suspense>
      </main>
      <SiteFooter />
    </div>
  );
}

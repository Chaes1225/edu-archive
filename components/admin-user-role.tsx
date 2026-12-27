"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { Check, Loader2 } from "lucide-react";
import { createClient } from "@/lib/supabase/client";

const ROLE_OPTIONS = [
  { value: "student", label: "Student" },
  { value: "faculty", label: "Faculty adviser" },
  { value: "admin", label: "Admin" },
] as const;

type AdminUserRoleProps = {
  userId: string;
  userName: string;
  currentRole: string;
  isSelf: boolean;
};

export function AdminUserRole({
  userId,
  userName,
  currentRole,
  isSelf,
}: AdminUserRoleProps) {
  const router = useRouter();
  const initialRole = ROLE_OPTIONS.some((o) => o.value === currentRole)
    ? currentRole
    : "student";

  const [role, setRole] = useState(initialRole);
  const [savedRole, setSavedRole] = useState(initialRole);
  const [saving, setSaving] = useState(false);
  const [saved, setSaved] = useState(false);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);

  async function handleChange(nextRole: string) {
    if (nextRole === savedRole) return;

    setSaving(true);
    setSaved(false);
    setErrorMessage(null);

    const supabase = createClient();
    const { error } = await supabase
      .from("profiles")
      .update({ role: nextRole })
      .eq("id", userId);

    setSaving(false);

    if (error) {
      setRole(savedRole);
      setErrorMessage("Could not change this role. Please try again.");
      return;
    }

    setSavedRole(nextRole);
    setSaved(true);
    router.refresh();
  }

  return (
    <div className="flex flex-wrap items-center gap-2">
      <label htmlFor={`role-${userId}`} className="sr-only">
        Role for {userName}
      </label>
      <select
        id={`role-${userId}`}
        value={role}
        disabled={isSelf || saving}
        onChange={(event) => {
          const nextRole = event.target.value;
          setRole(nextRole);
          void handleChange(nextRole);
        }}
        className="h-9 rounded-full border border-[#E0DBD0] bg-[#FBF9F4] px-3.5 text-xs font-bold text-edu-teal transition-colors focus:border-edu-teal focus:bg-white focus:outline-none focus:ring-2 focus:ring-edu-gold disabled:cursor-not-allowed disabled:opacity-60"
      >
        {ROLE_OPTIONS.map((option) => (
          <option key={option.value} value={option.value}>
            {option.label}
          </option>
        ))}
      </select>

      {saving && (
        <Loader2
          aria-hidden="true"
          className="h-3.5 w-3.5 animate-spin text-edu-teal"
        />
      )}

      {saved && !saving && (
        <span className="inline-flex items-center gap-1 text-[11px] font-bold text-edu-teal">
          <Check aria-hidden="true" className="h-3.5 w-3.5" />
          Saved
        </span>
      )}

      {isSelf && (
        <span className="text-[11px] text-[#6B8083]">
          You cannot change your own role.
        </span>
      )}

      {errorMessage && (
        <span
          role="alert"
          className="text-[11px] font-semibold text-edu-coral"
        >
          {errorMessage}
        </span>
      )}
    </div>
  );
}

"use client";

import { useState, type ComponentPropsWithoutRef, type FormEvent } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  AlertCircle,
  CheckCircle2,
  Eye,
  EyeOff,
  KeyRound,
  Loader2,
} from "lucide-react";
import { cn } from "@/lib/utils";
import { createClient } from "@/lib/supabase/client";

export function UpdatePasswordForm({
  className,
  ...props
}: ComponentPropsWithoutRef<"div">) {
  const router = useRouter();

  const [password, setPassword] = useState("");
  const [repeatPassword, setRepeatPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [isLoading, setIsLoading] = useState(false);
  const [saved, setSaved] = useState(false);

  async function handleUpdatePassword(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setErrorMessage(null);

    if (password.length < 6) {
      setErrorMessage("Please use at least 6 characters.");
      return;
    }

    if (password !== repeatPassword) {
      setErrorMessage("Passwords do not match.");
      return;
    }

    setIsLoading(true);

    try {
      const supabase = createClient();
      const { error } = await supabase.auth.updateUser({ password });

      if (error) {
        const lower = error.message.toLowerCase();
        if (lower.includes("session missing")) {
          setErrorMessage(
            "This reset link is missing or has expired. Please request a new one.",
          );
        } else {
          setErrorMessage(error.message);
        }
        return;
      }

      setSaved(true);
      router.refresh();
    } catch (error: unknown) {
      setErrorMessage(
        error instanceof Error
          ? error.message
          : "Could not save your new password right now. Please try again.",
      );
    } finally {
      setIsLoading(false);
    }
  }

  if (saved) {
    return (
      <div
        role="status"
        className={cn(
          "rounded-2xl border border-[#E6E1D6] bg-white p-6 text-center shadow-sm sm:p-8",
          className,
        )}
        {...props}
      >
        <span className="mx-auto flex h-12 w-12 items-center justify-center rounded-2xl bg-edu-mint text-edu-teal">
          <CheckCircle2 aria-hidden="true" className="h-6 w-6" />
        </span>

        <p className="mt-4 text-[11px] font-bold uppercase tracking-[0.14em] text-edu-coral">
          All set
        </p>
        <h1 className="mt-1 text-2xl font-extrabold tracking-tight text-edu-teal">
          Password updated
        </h1>
        <p className="mx-auto mt-2 max-w-sm text-xs leading-relaxed text-[#5E7478] sm:text-sm">
          Your new password is saved and you are signed in.
        </p>

        <div className="mt-6 flex flex-col gap-2.5">
          <Link
            href="/"
            className="inline-flex w-full items-center justify-center rounded-full bg-edu-teal px-5 py-2.5 text-sm font-bold text-edu-cream shadow-sm transition-colors hover:bg-edu-teal-dark"
          >
            Go to home
          </Link>
          <Link
            href="/browse"
            className="inline-flex w-full items-center justify-center rounded-full border border-[#CBE0DC] bg-edu-mint px-5 py-2.5 text-xs font-bold text-edu-teal transition-colors hover:border-edu-teal"
          >
            Browse studies
          </Link>
        </div>
      </div>
    );
  }

  return (
    <div
      className={cn(
        "rounded-2xl border border-[#E6E1D6] bg-white p-6 shadow-sm sm:p-8",
        className,
      )}
      {...props}
    >
      <span className="flex h-11 w-11 items-center justify-center rounded-2xl bg-edu-mint text-edu-teal">
        <KeyRound aria-hidden="true" className="h-5 w-5" />
      </span>

      <div className="mt-4 mb-6">
        <p className="text-[11px] font-bold uppercase tracking-[0.14em] text-edu-coral">
          Account update
        </p>
        <h1 className="mt-1 text-2xl font-extrabold tracking-tight text-edu-teal">
          Pick a new password
        </h1>
        <p className="mt-1 text-xs leading-relaxed text-[#5E7478] sm:text-sm">
          Type your new password twice so it matches.
        </p>
      </div>

      {errorMessage && (
        <div
          role="alert"
          className="mb-5 flex items-start gap-2.5 rounded-xl border border-[#EBC6B5] bg-edu-peach px-4 py-3 text-xs font-semibold text-edu-teal sm:text-sm"
        >
          <AlertCircle
            aria-hidden="true"
            className="mt-0.5 h-4 w-4 shrink-0 text-edu-coral"
          />
          <span>{errorMessage}</span>
        </div>
      )}

      <form onSubmit={handleUpdatePassword} className="space-y-4">
        <div>
          <label
            htmlFor="new-password"
            className="mb-1.5 block text-xs font-bold uppercase tracking-[0.08em] text-edu-teal"
          >
            New password
          </label>
          <div className="relative">
            <input
              id="new-password"
              type={showPassword ? "text" : "password"}
              autoComplete="new-password"
              required
              minLength={6}
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              placeholder="At least 6 characters"
              className="w-full rounded-xl border border-[#E0DBD0] bg-[#FBF9F4] px-3.5 py-2.5 pr-11 text-sm text-edu-teal placeholder:text-[#7D9194] focus:border-edu-teal focus:bg-white focus:outline-none focus:ring-2 focus:ring-edu-gold"
            />
            <button
              type="button"
              onClick={() => setShowPassword((prev) => !prev)}
              aria-label={showPassword ? "Hide passwords" : "Show passwords"}
              className="absolute right-2.5 top-1/2 -translate-y-1/2 rounded-lg p-1.5 text-[#5E7478] transition-colors hover:bg-edu-mint hover:text-edu-teal"
            >
              {showPassword ? (
                <EyeOff aria-hidden="true" className="h-4 w-4" />
              ) : (
                <Eye aria-hidden="true" className="h-4 w-4" />
              )}
            </button>
          </div>
        </div>

        <div>
          <label
            htmlFor="confirm-new-password"
            className="mb-1.5 block text-xs font-bold uppercase tracking-[0.08em] text-edu-teal"
          >
            Confirm new password
          </label>
          <input
            id="confirm-new-password"
            type={showPassword ? "text" : "password"}
            autoComplete="new-password"
            required
            minLength={6}
            value={repeatPassword}
            onChange={(e) => setRepeatPassword(e.target.value)}
            placeholder="Re-enter your new password"
            className="w-full rounded-xl border border-[#E0DBD0] bg-[#FBF9F4] px-3.5 py-2.5 text-sm text-edu-teal placeholder:text-[#7D9194] focus:border-edu-teal focus:bg-white focus:outline-none focus:ring-2 focus:ring-edu-gold"
          />
        </div>

        <button
          type="submit"
          disabled={isLoading}
          className="mt-2 inline-flex w-full items-center justify-center gap-2 rounded-full bg-edu-teal px-5 py-2.5 text-sm font-bold text-edu-cream shadow-sm transition-colors hover:bg-edu-teal-dark disabled:opacity-60"
        >
          {isLoading ? (
            <>
              <Loader2 aria-hidden="true" className="h-4 w-4 animate-spin" />
              <span>Saving...</span>
            </>
          ) : (
            <>
              <KeyRound aria-hidden="true" className="h-4 w-4" />
              <span>Save new password</span>
            </>
          )}
        </button>
      </form>

      <p className="mt-6 border-t border-[#EFEAE0] pt-5 text-center text-xs text-[#5E7478] sm:text-sm">
        Link not working?{" "}
        <Link
          href="/auth/forgot-password"
          className="font-bold text-edu-coral transition-colors hover:text-edu-teal hover:underline"
        >
          Request a new link
        </Link>
      </p>
    </div>
  );
}

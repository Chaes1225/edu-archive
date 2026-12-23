"use client";

import { useState, type ComponentPropsWithoutRef, type FormEvent } from "react";
import Link from "next/link";
import { AlertCircle, CheckCircle2, Loader2, Mail } from "lucide-react";
import { cn } from "@/lib/utils";
import { createClient } from "@/lib/supabase/client";

export function ForgotPasswordForm({
  className,
  ...props
}: ComponentPropsWithoutRef<"div">) {
  const [email, setEmail] = useState("");
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [sentTo, setSentTo] = useState<string | null>(null);
  const [isLoading, setIsLoading] = useState(false);

  async function handleReset(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setErrorMessage(null);
    setIsLoading(true);

    const cleanEmail = email.trim();

    try {
      const supabase = createClient();
      const { error } = await supabase.auth.resetPasswordForEmail(cleanEmail, {
        redirectTo: `${window.location.origin}/auth/update-password`,
      });

      if (error) {
        setErrorMessage(error.message);
        return;
      }

      setSentTo(cleanEmail);
    } catch (error: unknown) {
      setErrorMessage(
        error instanceof Error
          ? error.message
          : "Could not send the reset link right now. Please try again.",
      );
    } finally {
      setIsLoading(false);
    }
  }

  if (sentTo) {
    return (
      <div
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
          Link sent
        </p>
        <h1 className="mt-1 text-2xl font-extrabold tracking-tight text-edu-teal">
          Check your email
        </h1>
        <p className="mx-auto mt-2 max-w-sm text-xs leading-relaxed text-[#5E7478] sm:text-sm">
          If an account uses{" "}
          <span className="font-semibold text-edu-teal">{sentTo}</span>, you
          will get a password reset link in a few minutes. Be sure to check your
          spam or junk folder too.
        </p>

        <div className="mt-6 flex flex-col gap-2.5">
          <Link
            href="/auth/login"
            className="inline-flex w-full items-center justify-center rounded-full bg-edu-teal px-5 py-2.5 text-sm font-bold text-edu-cream shadow-sm transition-colors hover:bg-edu-teal-dark"
          >
            Back to sign in
          </Link>
          <button
            type="button"
            onClick={() => {
              setSentTo(null);
              setErrorMessage(null);
            }}
            className="inline-flex w-full items-center justify-center rounded-full border border-[#E0DBD0] bg-[#FBF9F4] px-5 py-2.5 text-xs font-bold text-edu-teal transition-colors hover:border-edu-teal hover:bg-edu-mint"
          >
            Try a different email
          </button>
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
        <Mail aria-hidden="true" className="h-5 w-5" />
      </span>

      <div className="mt-4 mb-6">
        <p className="text-[11px] font-bold uppercase tracking-[0.14em] text-edu-coral">
          Password help
        </p>
        <h1 className="mt-1 text-2xl font-extrabold tracking-tight text-edu-teal">
          Forgot your password?
        </h1>
        <p className="mt-1 text-xs leading-relaxed text-[#5E7478] sm:text-sm">
          Enter your email and we will send you a link to pick a new password.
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

      <form onSubmit={handleReset} className="space-y-4">
        <div>
          <label
            htmlFor="reset-email"
            className="mb-1.5 block text-xs font-bold uppercase tracking-[0.08em] text-edu-teal"
          >
            Email
          </label>
          <input
            id="reset-email"
            type="email"
            autoComplete="email"
            required
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            placeholder="name@example.com"
            className="w-full rounded-xl border border-[#E0DBD0] bg-[#FBF9F4] px-3.5 py-2.5 text-sm text-edu-teal placeholder:text-[#7D9194] focus:border-edu-teal focus:bg-white focus:outline-none focus:ring-2 focus:ring-edu-gold"
          />
        </div>

        <button
          type="submit"
          disabled={isLoading}
          className="mt-2 inline-flex w-full items-center justify-center gap-2 rounded-full bg-edu-coral px-5 py-2.5 text-sm font-bold text-white shadow-sm transition-colors hover:bg-[#BE4528] disabled:opacity-60"
        >
          {isLoading ? (
            <>
              <Loader2 aria-hidden="true" className="h-4 w-4 animate-spin" />
              <span>Sending link...</span>
            </>
          ) : (
            <>
              <Mail aria-hidden="true" className="h-4 w-4" />
              <span>Send reset link</span>
            </>
          )}
        </button>
      </form>

      <p className="mt-6 border-t border-[#EFEAE0] pt-5 text-center text-xs text-[#5E7478] sm:text-sm">
        Remembered it?{" "}
        <Link
          href="/auth/login"
          className="font-bold text-edu-teal transition-colors hover:text-edu-coral hover:underline"
        >
          Sign in
        </Link>
      </p>
    </div>
  );
}

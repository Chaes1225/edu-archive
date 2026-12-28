"use client";

import { useState, type ComponentPropsWithoutRef, type FormEvent } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { AlertCircle, Eye, EyeOff, Loader2, UserPlus } from "lucide-react";
import { cn } from "@/lib/utils";
import { createClient } from "@/lib/supabase/client";

type SignUpFormProps = ComponentPropsWithoutRef<"div"> & {
  nextPath?: string;
};

function sanitizeNextPath(raw?: string): string {
  if (
    !raw ||
    !raw.startsWith("/") ||
    raw.startsWith("//") ||
    raw.includes("://") ||
    raw.includes("\\")
  ) {
    return "/";
  }
  return raw;
}

export function SignUpForm({
  className,
  nextPath,
  ...props
}: SignUpFormProps) {
  const router = useRouter();
  const safeNext = sanitizeNextPath(nextPath);

  const [fullName, setFullName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [repeatPassword, setRepeatPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [isLoading, setIsLoading] = useState(false);

  async function handleSignUp(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setErrorMessage(null);

    const cleanName = fullName.trim();
    if (!cleanName) {
      setErrorMessage("Please enter your full name.");
      return;
    }

    if (password !== repeatPassword) {
      setErrorMessage("Passwords do not match.");
      return;
    }

    setIsLoading(true);

    try {
      const supabase = createClient();
      const { error } = await supabase.auth.signUp({
        email: email.trim(),
        password,
        options: {
          data: {
            full_name: cleanName,
          },
          emailRedirectTo: `${window.location.origin}${safeNext}`,
        },
      });

      if (error) {
        setErrorMessage(error.message);
        return;
      }

      router.push("/auth/sign-up-success");
    } catch (error: unknown) {
      setErrorMessage(
        error instanceof Error
          ? error.message
          : "Could not create your account right now. Please try again.",
      );
    } finally {
      setIsLoading(false);
    }
  }

  const loginHref =
    safeNext !== "/"
      ? `/auth/login?next=${encodeURIComponent(safeNext)}`
      : "/auth/login";

  return (
    <div
      className={cn(
        "auth-mobile-flat rounded-3xl border border-white/70 bg-white/80 p-6 shadow-[0_24px_60px_-30px_rgba(7,59,66,0.4)] backdrop-blur-sm sm:p-8",
        className,
      )}
      {...props}
    >
      <div className="mb-6">
        <h1 className="font-editorial text-[2.5rem] font-normal leading-none tracking-normal text-edu-teal">
          Create an account
        </h1>
        <p className="mt-2 text-pretty text-xs text-[#4D6468] sm:text-sm">
          Sign up to submit studies and save papers for later.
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

      <form onSubmit={handleSignUp} className="space-y-4">
        <div>
          <label
            htmlFor="signup-name"
            className="mb-1.5 block text-xs font-bold uppercase tracking-[0.08em] text-edu-teal"
          >
            Full name
          </label>
          <input
            id="signup-name"
            type="text"
            autoComplete="name"
            required
            value={fullName}
            onChange={(e) => setFullName(e.target.value)}
            placeholder="e.g., Juan Dela Cruz"
            className="w-full rounded-full border border-[#E4DDD0] bg-white px-4 py-2.5 text-sm text-edu-teal placeholder:text-[#5E7478] focus:border-edu-teal focus:bg-white focus:outline-none focus:ring-2 focus:ring-edu-gold"
          />
        </div>

        <div>
          <label
            htmlFor="signup-email"
            className="mb-1.5 block text-xs font-bold uppercase tracking-[0.08em] text-edu-teal"
          >
            Email
          </label>
          <input
            id="signup-email"
            type="email"
            autoComplete="email"
            required
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            placeholder="name@example.com"
            className="w-full rounded-full border border-[#E4DDD0] bg-white px-4 py-2.5 text-sm text-edu-teal placeholder:text-[#5E7478] focus:border-edu-teal focus:bg-white focus:outline-none focus:ring-2 focus:ring-edu-gold"
          />
        </div>

        <div>
          <label
            htmlFor="signup-password"
            className="mb-1.5 block text-xs font-bold uppercase tracking-[0.08em] text-edu-teal"
          >
            Password
          </label>
          <div className="relative">
            <input
              id="signup-password"
              type={showPassword ? "text" : "password"}
              autoComplete="new-password"
              required
              minLength={6}
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              placeholder="At least 6 characters"
              className="w-full rounded-full border border-[#E4DDD0] bg-white px-4 py-2.5 pr-11 text-sm text-edu-teal placeholder:text-[#5E7478] focus:border-edu-teal focus:bg-white focus:outline-none focus:ring-2 focus:ring-edu-gold"
            />
            <button
              type="button"
              onClick={() => setShowPassword((prev) => !prev)}
              aria-label={showPassword ? "Hide passwords" : "Show passwords"}
              className="absolute right-2.5 top-1/2 -translate-y-1/2 rounded-lg p-1.5 text-[#5E7478] transition-colors hover:bg-edu-mint hover:text-edu-teal focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-edu-teal focus-visible:ring-offset-2 focus-visible:ring-offset-white"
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
            htmlFor="signup-repeat-password"
            className="mb-1.5 block text-xs font-bold uppercase tracking-[0.08em] text-edu-teal"
          >
            Confirm password
          </label>
          <input
            id="signup-repeat-password"
            type={showPassword ? "text" : "password"}
            autoComplete="new-password"
            required
            minLength={6}
            value={repeatPassword}
            onChange={(e) => setRepeatPassword(e.target.value)}
            placeholder="Re-enter your password"
            className="w-full rounded-full border border-[#E4DDD0] bg-white px-4 py-2.5 text-sm text-edu-teal placeholder:text-[#5E7478] focus:border-edu-teal focus:bg-white focus:outline-none focus:ring-2 focus:ring-edu-gold"
          />
        </div>

        <button
          type="submit"
          disabled={isLoading}
          className="edu-press mt-2 inline-flex w-full items-center justify-center gap-2 rounded-full bg-[#BE4528] px-5 py-3 text-sm font-bold text-white shadow-sm hover:bg-[#9E3A22] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-edu-teal focus-visible:ring-offset-2 focus-visible:ring-offset-white disabled:opacity-60 disabled:hover:transform-none"
        >
          {isLoading ? (
            <>
              <Loader2 aria-hidden="true" className="h-4 w-4 animate-spin" />
              <span>Creating account...</span>
            </>
          ) : (
            <>
              <UserPlus aria-hidden="true" className="h-4 w-4" />
              <span>Create account</span>
            </>
          )}
        </button>
      </form>

      <p className="mt-6 border-t border-[#EFEAE0] pt-5 text-center text-xs text-[#4D6468] sm:text-sm">
        Already have an account?{" "}
        <Link
          href={loginHref}
          className="rounded-sm font-bold text-edu-teal transition-colors hover:text-edu-coral hover:underline focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-edu-teal focus-visible:ring-offset-2 focus-visible:ring-offset-white"
        >
          Sign in
        </Link>
      </p>
    </div>
  );
}

"use client";

import { useState, type ComponentPropsWithoutRef, type FormEvent } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { AlertCircle, Eye, EyeOff, Loader2, LogIn } from "lucide-react";
import { cn } from "@/lib/utils";
import { createClient } from "@/lib/supabase/client";

type LoginFormProps = ComponentPropsWithoutRef<"div"> & {
  nextPath?: string;
  hint?: string;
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

export function LoginForm({
  className,
  nextPath,
  hint,
  ...props
}: LoginFormProps) {
  const router = useRouter();
  const safeNext = sanitizeNextPath(nextPath);

  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [isLoading, setIsLoading] = useState(false);

  async function handleLogin(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setErrorMessage(null);
    setIsLoading(true);

    try {
      const supabase = createClient();
      const { error } = await supabase.auth.signInWithPassword({
        email: email.trim(),
        password,
      });

      if (error) {
        setErrorMessage(error.message);
        return;
      }

      router.push(safeNext);
      router.refresh();
    } catch (error: unknown) {
      setErrorMessage(
        error instanceof Error
          ? error.message
          : "Could not sign in right now. Please try again.",
      );
    } finally {
      setIsLoading(false);
    }
  }

  const signUpHref =
    safeNext !== "/"
      ? `/auth/sign-up?next=${encodeURIComponent(safeNext)}`
      : "/auth/sign-up";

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
          Sign in
        </h1>
        <p className="mt-2 text-pretty text-xs text-[#4D6468] sm:text-sm">
          Enter your email and password to sign in.
        </p>
      </div>

      {hint && (
        <div className="mb-5 rounded-xl bg-edu-mint px-4 py-3 text-xs font-semibold text-edu-teal">
          {hint}
        </div>
      )}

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

      <form onSubmit={handleLogin} className="space-y-4">
        <div>
          <label
            htmlFor="login-email"
            className="mb-1.5 block text-xs font-bold uppercase tracking-[0.08em] text-edu-teal"
          >
            Email
          </label>
          <input
            id="login-email"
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
          <div className="mb-1.5 flex items-center justify-between gap-2">
            <label
              htmlFor="login-password"
              className="block text-xs font-bold uppercase tracking-[0.08em] text-edu-teal"
            >
              Password
            </label>
            <Link
              href="/auth/forgot-password"
              className="rounded-sm text-xs font-semibold text-[#BE4528] transition-colors hover:text-edu-teal hover:underline focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-edu-teal focus-visible:ring-offset-2 focus-visible:ring-offset-white"
            >
              Forgot password?
            </Link>
          </div>
          <div className="relative">
            <input
              id="login-password"
              type={showPassword ? "text" : "password"}
              autoComplete="current-password"
              required
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              placeholder="Enter your password"
              className="w-full rounded-full border border-[#E4DDD0] bg-white px-4 py-2.5 pr-11 text-sm text-edu-teal placeholder:text-[#5E7478] focus:border-edu-teal focus:bg-white focus:outline-none focus:ring-2 focus:ring-edu-gold"
            />
            <button
              type="button"
              onClick={() => setShowPassword((prev) => !prev)}
              aria-label={showPassword ? "Hide password" : "Show password"}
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

        <button
          type="submit"
          disabled={isLoading}
          className="edu-press mt-2 inline-flex w-full items-center justify-center gap-2 rounded-full bg-edu-teal px-5 py-3 text-sm font-bold text-edu-cream shadow-sm hover:bg-edu-teal-dark focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-edu-teal focus-visible:ring-offset-2 focus-visible:ring-offset-white disabled:opacity-60 disabled:hover:transform-none"
        >
          {isLoading ? (
            <>
              <Loader2 aria-hidden="true" className="h-4 w-4 animate-spin" />
              <span>Signing in...</span>
            </>
          ) : (
            <>
              <LogIn aria-hidden="true" className="h-4 w-4" />
              <span>Sign in</span>
            </>
          )}
        </button>
      </form>

      <p className="mt-6 border-t border-[#EFEAE0] pt-5 text-center text-xs text-[#4D6468] sm:text-sm">
        New to EDU Archive?{" "}
        <Link
          href={signUpHref}
          className="rounded-sm font-bold text-[#BE4528] transition-colors hover:text-edu-teal hover:underline focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-edu-teal focus-visible:ring-offset-2 focus-visible:ring-offset-white"
        >
          Create an account
        </Link>
      </p>
    </div>
  );
}

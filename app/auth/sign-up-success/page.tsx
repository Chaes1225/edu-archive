import type { Metadata } from "next";
import Link from "next/link";
import { ArrowRight, MailCheck } from "lucide-react";
import { SiteHeader } from "@/components/site-header";
import { SiteFooter } from "@/components/site-footer";

export const metadata: Metadata = {
  title: "Check your email — EDU Archive",
  description: "Confirm your email address to finish setting up your account.",
};

export default function SignUpSuccessPage() {
  return (
    <div className="flex min-h-screen flex-col">
      <SiteHeader />
      <main className="flex flex-1 items-center justify-center px-4 py-12 sm:px-6 sm:py-16">
        <section className="mx-auto w-full max-w-md rounded-2xl border border-[#E6E1D6] bg-white p-6 text-center shadow-sm sm:p-8">
          <span className="mx-auto flex h-12 w-12 items-center justify-center rounded-2xl bg-edu-mint text-edu-teal">
            <MailCheck aria-hidden="true" className="h-6 w-6" />
          </span>

          <p className="mt-4 text-[11px] font-bold uppercase tracking-[0.14em] text-edu-coral">
            One last step
          </p>
          <h1 className="mt-1 text-2xl font-extrabold tracking-tight text-edu-teal">
            Check your email
          </h1>
          <p className="mx-auto mt-2 max-w-sm text-xs leading-relaxed text-[#5E7478] sm:text-sm">
            We sent a confirmation link to your inbox. Open it to finish setting
            up your account, then sign in.
          </p>

          <div className="mt-5 rounded-xl border border-[#EFEAE0] bg-[#FBF9F4] px-4 py-3 text-left text-xs leading-relaxed text-[#4D6468]">
            <p className="font-bold text-edu-teal">Cannot find the email?</p>
            <p className="mt-1">
              Check your spam or junk folder, or wait a minute and refresh your
              inbox.
            </p>
          </div>

          <div className="mt-6 flex flex-col gap-2.5">
            <Link
              href="/auth/login"
              className="inline-flex w-full items-center justify-center gap-1.5 rounded-full bg-edu-teal px-5 py-2.5 text-sm font-bold text-edu-cream shadow-sm transition-colors hover:bg-edu-teal-dark"
            >
              <span>Go to sign in</span>
              <ArrowRight aria-hidden="true" className="h-4 w-4" />
            </Link>
            <Link
              href="/browse"
              className="inline-flex w-full items-center justify-center rounded-full border border-[#CBE0DC] bg-edu-mint px-5 py-2.5 text-xs font-bold text-edu-teal transition-colors hover:border-edu-teal"
            >
              Browse studies
            </Link>
          </div>
        </section>
      </main>
      <SiteFooter />
    </div>
  );
}

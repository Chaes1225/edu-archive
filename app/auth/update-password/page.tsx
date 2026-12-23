import type { Metadata } from "next";
import Link from "next/link";
import { ArrowLeft } from "lucide-react";
import { SiteHeader } from "@/components/site-header";
import { SiteFooter } from "@/components/site-footer";
import { UpdatePasswordForm } from "@/components/update-password-form";

export const metadata: Metadata = {
  title: "Pick a new password — EDU Archive",
  description: "Set a new password for your EDU Archive account.",
};

export default function UpdatePasswordPage() {
  return (
    <div className="flex min-h-screen flex-col">
      <SiteHeader />
      <main className="flex flex-1 items-center justify-center px-4 py-12 sm:px-6 sm:py-16">
        <div className="mx-auto w-full max-w-md space-y-4">
          <Link
            href="/"
            className="inline-flex items-center gap-1.5 text-xs font-bold text-[#4D6468] transition-colors hover:text-edu-teal"
          >
            <ArrowLeft aria-hidden="true" className="h-3.5 w-3.5" />
            <span>Back to home</span>
          </Link>

          <UpdatePasswordForm />
        </div>
      </main>
      <SiteFooter />
    </div>
  );
}

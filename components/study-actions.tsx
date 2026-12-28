"use client";

import { useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { Bookmark, ExternalLink, FileX, Loader2, Lock } from "lucide-react";
import { createClient } from "@/lib/supabase/client";

type StudyActionsProps = {
  studyId: string;
  filePath: string | null; // only sent to the browser for signed-in users
  hasFile: boolean; // shows the right button for guests without a path
  userId: string | null; // null means logged-out guest
  initialSaved: boolean; // whether this study is already in bookmarks
};

export function StudyActions({
  studyId,
  filePath,
  hasFile,
  userId,
  initialSaved,
}: StudyActionsProps) {
  const router = useRouter();

  const [saved, setSaved] = useState(initialSaved);
  const [saving, setSaving] = useState(false);
  const [openingPdf, setOpeningPdf] = useState(false);
  const [pdfFallbackUrl, setPdfFallbackUrl] = useState<string | null>(null);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);

  const loginHref = `/auth/login?next=${encodeURIComponent(`/studies/${studyId}`)}`;

  // 1. Generate a temporary 5-minute signed link to the private PDF bucket
  async function handleReadFullText() {
    if (!userId || !filePath) return;

    setOpeningPdf(true);
    setErrorMessage(null);
    setPdfFallbackUrl(null);

    const supabase = createClient();
    const { data, error } = await supabase.storage
      .from("edu-archive-files")
      .createSignedUrl(filePath, 300);

    setOpeningPdf(false);

    if (error || !data?.signedUrl) {
      setErrorMessage("Could not open the PDF file. Please try again.");
      return;
    }

    // Open in a new tab; if the browser blocks the popup, show a direct link
    const opened = window.open(data.signedUrl, "_blank", "noopener,noreferrer");
    if (!opened) {
      setPdfFallbackUrl(data.signedUrl);
    }
  }

  // 2. Insert or delete a row in public.bookmarks
  async function handleToggleSave() {
    if (!userId) return;

    setSaving(true);
    setErrorMessage(null);

    const supabase = createClient();

    if (saved) {
      const { error } = await supabase
        .from("bookmarks")
        .delete()
        .eq("user_id", userId)
        .eq("study_id", studyId);

      setSaving(false);

      if (error) {
        setErrorMessage("Could not remove bookmark. Please try again.");
        return;
      }

      setSaved(false);
    } else {
      const { error } = await supabase
        .from("bookmarks")
        .insert({ user_id: userId, study_id: studyId });

      setSaving(false);

      if (error) {
        setErrorMessage("Could not save bookmark. Please try again.");
        return;
      }

      setSaved(true);
    }

    router.refresh();
  }

  return (
    <div className="space-y-3">
      {/* Primary action: Read full text */}
      {!hasFile ? (
        <button
          type="button"
          disabled
          className="flex w-full cursor-not-allowed items-center justify-center gap-2 rounded-xl border border-[#E6E1D6] bg-edu-cream-soft px-4 py-3 text-sm font-semibold text-[#5E7478]"
        >
          <FileX aria-hidden="true" className="h-4 w-4" />
          <span>PDF unavailable</span>
        </button>
      ) : userId ? (
        <button
          type="button"
          onClick={handleReadFullText}
          disabled={openingPdf}
          className="flex w-full items-center justify-center gap-2 rounded-xl bg-edu-coral px-4 py-3 text-sm font-semibold text-white shadow-sm transition-colors hover:bg-[#9E3A22] disabled:opacity-60"
        >
          {openingPdf ? (
            <>
              <Loader2 aria-hidden="true" className="h-4 w-4 animate-spin" />
              <span>Opening PDF...</span>
            </>
          ) : (
            <>
              <ExternalLink aria-hidden="true" className="h-4 w-4" />
              <span>Read full text</span>
            </>
          )}
        </button>
      ) : (
        <Link
          href={loginHref}
          className="flex w-full items-center justify-center gap-2 rounded-xl bg-edu-coral px-4 py-3 text-sm font-semibold text-white shadow-sm transition-colors hover:bg-[#9E3A22]"
        >
          <Lock aria-hidden="true" className="h-4 w-4" />
          <span>Sign in to read full text</span>
        </Link>
      )}

      {/* Secondary action: Save study */}
      {userId ? (
        <button
          type="button"
          onClick={handleToggleSave}
          disabled={saving}
          aria-pressed={saved}
          className={`flex w-full items-center justify-center gap-2 rounded-xl border px-4 py-2.5 text-sm font-semibold transition-colors disabled:opacity-60 ${
            saved
              ? "border-[#DFAD47] bg-edu-gold text-edu-teal shadow-sm"
              : "border-[#E0DBD0] bg-white text-edu-teal hover:border-edu-teal hover:bg-edu-cream-soft"
          }`}
        >
          <Bookmark
            aria-hidden="true"
            className={`h-4 w-4 ${saved ? "fill-edu-teal" : ""}`}
          />
          <span>
            {saving ? "Updating..." : saved ? "Saved to library" : "Save study"}
          </span>
        </button>
      ) : (
        <Link
          href={loginHref}
          className="flex w-full items-center justify-center gap-2 rounded-xl border border-[#E0DBD0] bg-white px-4 py-2.5 text-sm font-semibold text-edu-teal transition-colors hover:border-edu-teal hover:bg-edu-cream-soft"
        >
          <Bookmark aria-hidden="true" className="h-4 w-4" />
          <span>Save study</span>
        </Link>
      )}

      {/* Shown if the browser blocked the PDF popup */}
      {pdfFallbackUrl && (
        <a
          href={pdfFallbackUrl}
          target="_blank"
          rel="noopener noreferrer"
          className="block rounded-xl border border-[#CBE0DC] bg-edu-mint px-3 py-2.5 text-center text-xs font-semibold text-edu-teal transition-colors hover:border-edu-teal"
        >
          Popup blocked — click here to open PDF
        </a>
      )}

      {/* Inline error feedback */}
      {errorMessage && (
        <p
          role="alert"
          className="rounded-lg border border-[#EBC6B5] bg-edu-peach px-3 py-2 text-center text-xs font-medium text-edu-teal"
        >
          {errorMessage}
        </p>
      )}

      {/* Guest lock notice */}
      {!userId && hasFile && (
        <p className="pt-0.5 text-center text-xs text-[#5E7478]">
          Full-text PDFs and bookmarks are available to signed-in members.
        </p>
      )}
    </div>
  );
}

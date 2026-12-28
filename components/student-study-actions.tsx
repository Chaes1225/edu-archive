"use client";

import { useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { AlertCircle, Loader2, Pencil, Trash2 } from "lucide-react";
import { createClient } from "@/lib/supabase/client";

type StudentStudyActionsProps = {
  studyId: string;
  studyTitle: string;
  userId: string;
  filePath: string | null;
};

export function StudentStudyActions({
  studyId,
  studyTitle,
  userId,
  filePath,
}: StudentStudyActionsProps) {
  const router = useRouter();
  const [confirming, setConfirming] = useState(false);
  const [deleting, setDeleting] = useState(false);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);

  async function handleDelete() {
    setDeleting(true);
    setErrorMessage(null);

    const supabase = createClient();
    const { data: deleted, error } = await supabase
      .from("studies")
      .delete()
      .eq("id", studyId)
      .eq("uploaded_by", userId)
      .eq("status", "pending")
      .select("id");

    if (error) {
      setDeleting(false);
      setConfirming(false);
      setErrorMessage("Could not delete this study. Please try again.");
      return;
    }

    if (!deleted || deleted.length === 0) {
      setDeleting(false);
      setConfirming(false);
      setErrorMessage(
        "This study can no longer be deleted. It may already be under review or published.",
      );
      router.refresh();
      return;
    }

    // Remove the PDF after the row is gone. If storage refuses, the study is
    // still deleted, so we do not show an error to the student.
    if (filePath) {
      await supabase.storage.from("edu-archive-files").remove([filePath]);
    }

    setDeleting(false);
    setConfirming(false);
    router.refresh();
  }

  return (
    <div className="mt-3 border-t border-[#EFEAE0] pt-3">
      {confirming ? (
        <div className="rounded-lg border border-[#EBC6B5] bg-[#FDF4EF] px-3 py-2.5">
          <p className="text-[11px] font-semibold leading-snug text-edu-teal sm:text-xs">
            Delete this study and its PDF? This cannot be undone.
          </p>
          <div className="mt-2 flex flex-wrap items-center gap-2">
            <button
              type="button"
              onClick={() => void handleDelete()}
              disabled={deleting}
              className="inline-flex h-8 items-center gap-1.5 rounded-full bg-edu-coral px-3.5 text-[11px] font-bold text-white transition-colors hover:bg-[#BE4528] disabled:opacity-60"
            >
              {deleting && (
                <Loader2
                  aria-hidden="true"
                  className="h-3.5 w-3.5 animate-spin"
                />
              )}
              <span>{deleting ? "Deleting..." : "Delete study"}</span>
            </button>
            <button
              type="button"
              onClick={() => setConfirming(false)}
              disabled={deleting}
              className="inline-flex h-8 items-center rounded-full border border-[#E0DBD0] bg-white px-3.5 text-[11px] font-semibold text-[#5E7478] transition-colors hover:border-edu-teal hover:text-edu-teal disabled:opacity-60"
            >
              Cancel
            </button>
          </div>
        </div>
      ) : (
        <div className="flex flex-wrap items-center gap-2">
          <Link
            href={`/upload/${studyId}/edit`}
            className="inline-flex h-8 items-center gap-1.5 rounded-full border border-[#CBE0DC] bg-edu-mint px-3.5 text-[11px] font-bold text-edu-teal transition-colors hover:border-edu-teal"
          >
            <Pencil aria-hidden="true" className="h-3.5 w-3.5" />
            <span>Edit</span>
          </Link>
          <button
            type="button"
            onClick={() => {
              setErrorMessage(null);
              setConfirming(true);
            }}
            aria-label={`Delete ${studyTitle}`}
            className="inline-flex h-8 items-center gap-1.5 rounded-full border border-[#EBC6B5] bg-edu-peach px-3.5 text-[11px] font-bold text-edu-coral transition-colors hover:bg-edu-coral hover:text-white"
          >
            <Trash2 aria-hidden="true" className="h-3.5 w-3.5" />
            <span>Delete</span>
          </button>
        </div>
      )}

      {errorMessage && (
        <p
          role="alert"
          className="mt-2 flex items-start gap-1.5 text-[11px] font-semibold text-edu-coral"
        >
          <AlertCircle
            aria-hidden="true"
            className="mt-0.5 h-3.5 w-3.5 shrink-0"
          />
          <span>{errorMessage}</span>
        </p>
      )}
    </div>
  );
}

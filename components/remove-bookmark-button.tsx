"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { BookmarkX, Loader2 } from "lucide-react";
import { createClient } from "@/lib/supabase/client";

type RemoveBookmarkButtonProps = {
  studyId: string;
  userId: string;
  studyTitle: string;
};

export function RemoveBookmarkButton({
  studyId,
  userId,
  studyTitle,
}: RemoveBookmarkButtonProps) {
  const router = useRouter();
  const [removing, setRemoving] = useState(false);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);

  async function handleRemove() {
    setRemoving(true);
    setErrorMessage(null);

    const supabase = createClient();
    const { error } = await supabase
      .from("bookmarks")
      .delete()
      .eq("user_id", userId)
      .eq("study_id", studyId);

    setRemoving(false);

    if (error) {
      setErrorMessage("Could not remove bookmark. Please try again.");
      return;
    }

    router.refresh();
  }

  return (
    <div className="flex flex-col items-end gap-1">
      <button
        type="button"
        onClick={handleRemove}
        disabled={removing}
        aria-label={`Remove ${studyTitle} from saved studies`}
        className="inline-flex h-8 items-center gap-1.5 rounded-full border border-[#E0DBD0] bg-white px-3 text-xs font-semibold text-[#5E7478] transition-colors hover:border-edu-coral hover:bg-edu-peach hover:text-edu-coral disabled:opacity-60"
      >
        {removing ? (
          <Loader2 aria-hidden="true" className="h-3.5 w-3.5 animate-spin" />
        ) : (
          <BookmarkX aria-hidden="true" className="h-3.5 w-3.5" />
        )}
        <span>{removing ? "Removing..." : "Remove"}</span>
      </button>

      {errorMessage && (
        <p
          role="alert"
          className="max-w-[200px] text-right text-[11px] font-medium text-edu-coral"
        >
          {errorMessage}
        </p>
      )}
    </div>
  );
}

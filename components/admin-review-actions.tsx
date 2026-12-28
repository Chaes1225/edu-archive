"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import {
  AlertCircle,
  CheckCircle2,
  ExternalLink,
  FileText,
  Loader2,
  RotateCcw,
  XCircle,
} from "lucide-react";
import { createClient } from "@/lib/supabase/client";

type AdminReviewActionsProps = {
  studyId: string;
  studyTitle: string;
  filePath: string | null;
  uploadedBy?: string | null;
  currentStatus: string;
  reviewerId: string;
};

type BusyAction = "preview" | "approve" | "reject" | "pending" | null;

export function AdminReviewActions({
  studyId,
  studyTitle,
  filePath,
  currentStatus,
  reviewerId,
}: AdminReviewActionsProps) {
  const router = useRouter();
  const normalizedStatus = currentStatus.toLowerCase();

  const [busyAction, setBusyAction] = useState<BusyAction>(null);
  const [confirmingReject, setConfirmingReject] = useState(false);
  const [rejectReason, setRejectReason] = useState("");
  const [readyPdfUrl, setReadyPdfUrl] = useState<string | null>(null);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);

  async function handlePreviewPdf() {
    if (!filePath) {
      setErrorMessage("No PDF file is attached to this study.");
      return;
    }

    setBusyAction("preview");
    setErrorMessage(null);

    const supabase = createClient();
    const { data, error } = await supabase.storage
      .from("edu-archive-files")
      .createSignedUrl(filePath, 300);

    setBusyAction(null);

    if (error || !data?.signedUrl) {
      setErrorMessage(
        error?.message || "Could not open the PDF right now. Please try again.",
      );
      return;
    }

    setReadyPdfUrl(data.signedUrl);
    window.open(data.signedUrl, "_blank", "noopener,noreferrer");
  }

  async function handleUpdateStatus(
    nextStatus: "published" | "rejected" | "pending",
    actionKey: BusyAction,
    reason?: string,
  ) {
    setBusyAction(actionKey);
    setErrorMessage(null);

    const supabase = createClient();
    const { error: updateError } = await supabase
      .from("studies")
      .update({
        status: nextStatus,
        reviewed_by: reviewerId,
        reviewed_at: new Date().toISOString(),
        rejection_reason:
          nextStatus === "rejected" ? (reason ?? "").trim() || null : null,
      })
      .eq("id", studyId);

    setBusyAction(null);

    if (updateError) {
      setErrorMessage(
        updateError.message || "Could not update status. Please try again.",
      );
      return;
    }

    setConfirmingReject(false);
    setRejectReason("");
    // Supabase trigger trg_notify_on_study_review sends the notification automatically
    router.refresh();
  }

  function handleConfirmReject() {
    if (!rejectReason.trim()) {
      setErrorMessage(
        "Please write a short reason so the student knows what to fix.",
      );
      return;
    }
    void handleUpdateStatus("rejected", "reject", rejectReason);
  }

  const isBusy = busyAction !== null;

  return (
    <div className="space-y-3 border-t border-[#EFEAE0] pt-4">
      <div className="flex flex-wrap items-center gap-2.5">
        {filePath && (
          <button
            type="button"
            onClick={handlePreviewPdf}
            disabled={isBusy}
            aria-label={`Preview PDF for ${studyTitle}`}
            className="inline-flex h-9 items-center gap-1.5 rounded-full border border-[#CBE0DC] bg-edu-mint px-4 text-xs font-bold text-edu-teal transition-colors hover:border-edu-teal hover:bg-edu-teal hover:text-edu-cream disabled:opacity-60"
          >
            {busyAction === "preview" ? (
              <Loader2 aria-hidden="true" className="h-3.5 w-3.5 animate-spin" />
            ) : (
              <FileText aria-hidden="true" className="h-3.5 w-3.5" />
            )}
            <span>
              {busyAction === "preview" ? "Opening PDF..." : "Preview PDF"}
            </span>
          </button>
        )}

        {normalizedStatus !== "published" && (
          <button
            type="button"
            onClick={() => void handleUpdateStatus("published", "approve")}
            disabled={isBusy}
            aria-label={`Approve ${studyTitle}`}
            className="inline-flex h-9 items-center gap-1.5 rounded-full bg-edu-teal px-4 text-xs font-bold text-edu-cream shadow-sm transition-colors hover:bg-edu-teal-dark disabled:opacity-60"
          >
            {busyAction === "approve" ? (
              <Loader2 aria-hidden="true" className="h-3.5 w-3.5 animate-spin" />
            ) : (
              <CheckCircle2 aria-hidden="true" className="h-3.5 w-3.5" />
            )}
            <span>{busyAction === "approve" ? "Approving..." : "Approve"}</span>
          </button>
        )}

        {normalizedStatus !== "rejected" && (
          <button
            type="button"
            onClick={() => {
              setErrorMessage(null);
              setConfirmingReject((prev) => !prev);
            }}
            disabled={isBusy}
            aria-expanded={confirmingReject}
            aria-label={`Reject ${studyTitle}`}
            className="inline-flex h-9 items-center gap-1.5 rounded-full border border-[#EBC6B5] bg-edu-peach px-4 text-xs font-bold text-edu-coral transition-colors hover:bg-edu-coral hover:text-white disabled:opacity-60"
          >
            <XCircle aria-hidden="true" className="h-3.5 w-3.5" />
            <span>Reject</span>
          </button>
        )}

        {(normalizedStatus === "published" ||
          normalizedStatus === "rejected") && (
          <button
            type="button"
            onClick={() => void handleUpdateStatus("pending", "pending")}
            disabled={isBusy}
            aria-label={`Move ${studyTitle} back to pending review`}
            className="inline-flex h-9 items-center gap-1.5 rounded-full border border-[#E0DBD0] bg-white px-4 text-xs font-semibold text-[#5E7478] transition-colors hover:border-edu-teal hover:text-edu-teal disabled:opacity-60"
          >
            {busyAction === "pending" ? (
              <Loader2 aria-hidden="true" className="h-3.5 w-3.5 animate-spin" />
            ) : (
              <RotateCcw aria-hidden="true" className="h-3.5 w-3.5" />
            )}
            <span>
              {busyAction === "pending"
                ? "Moving..."
                : "Move back to pending"}
            </span>
          </button>
        )}

        {readyPdfUrl && (
          <a
            href={readyPdfUrl}
            target="_blank"
            rel="noopener noreferrer"
            className="inline-flex items-center gap-1 text-xs font-semibold text-edu-coral hover:text-edu-teal hover:underline"
          >
            <span>Open PDF link</span>
            <ExternalLink aria-hidden="true" className="h-3 w-3" />
          </a>
        )}
      </div>

      {confirmingReject && (
        <div className="space-y-3 rounded-xl border border-[#EBC6B5] bg-[#FDF4EF] px-4 py-3">
          <div>
            <label
              htmlFor={`reject-reason-${studyId}`}
              className="block text-xs font-bold text-edu-teal"
            >
              Reason for rejecting this study
            </label>
            <p className="mt-0.5 text-[11px] text-[#5E7478]">
              The student will see this. Say what needs to be fixed.
            </p>
            <textarea
              id={`reject-reason-${studyId}`}
              rows={2}
              maxLength={500}
              value={rejectReason}
              onChange={(e) => setRejectReason(e.target.value)}
              placeholder="Example: The PDF is missing the abstract page."
              disabled={isBusy}
              className="mt-2 w-full rounded-lg border border-[#E0DBD0] bg-white px-3 py-2 text-xs text-edu-teal placeholder:text-[#7D9194] focus:border-edu-teal focus:outline-none focus:ring-2 focus:ring-edu-gold"
            />
          </div>
          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              onClick={handleConfirmReject}
              disabled={isBusy}
              className="inline-flex h-8 items-center gap-1.5 rounded-full bg-edu-coral px-4 text-xs font-bold text-white transition-colors hover:bg-[#BE4528] disabled:opacity-60"
            >
              {busyAction === "reject" && (
                <Loader2
                  aria-hidden="true"
                  className="h-3.5 w-3.5 animate-spin"
                />
              )}
              <span>
                {busyAction === "reject" ? "Rejecting..." : "Confirm reject"}
              </span>
            </button>
            <button
              type="button"
              onClick={() => {
                setConfirmingReject(false);
                setRejectReason("");
                setErrorMessage(null);
              }}
              disabled={isBusy}
              className="inline-flex h-8 items-center rounded-full border border-[#E0DBD0] bg-white px-4 text-xs font-semibold text-[#5E7478] transition-colors hover:border-edu-teal hover:text-edu-teal disabled:opacity-60"
            >
              Cancel
            </button>
          </div>
        </div>
      )}

      {errorMessage && (
        <div
          role="alert"
          className="flex items-start gap-2 rounded-xl border border-[#EBC6B5] bg-edu-peach px-3.5 py-2.5 text-xs font-semibold text-edu-teal"
        >
          <AlertCircle
            aria-hidden="true"
            className="mt-0.5 h-3.5 w-3.5 shrink-0 text-edu-coral"
          />
          <span>{errorMessage}</span>
        </div>
      )}
    </div>
  );
}

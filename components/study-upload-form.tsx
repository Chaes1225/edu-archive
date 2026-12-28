"use client";

import { useRef, useState, type FormEvent } from "react";
import { useRouter } from "next/navigation";
import {
  AlertCircle,
  CheckCircle2,
  FileText,
  FileUp,
  Loader2,
  Save,
  X,
} from "lucide-react";
import { createClient } from "@/lib/supabase/client";

type ProgramOption = {
  id: number | string;
  code: string;
  name: string | null;
};

type AreaOption = {
  id: number | string;
  slug: string;
  name: string;
  sort_order: number;
};

export type EditableStudy = {
  id: string;
  title: string | null;
  abstract: string | null;
  authors: string[] | null;
  adviser: string | null;
  keywords: string[] | null;
  school_year: string | null;
  year: number | null;
  program_id: number | string | null;
  area_id: number | string | null;
  file_path: string | null;
  file_name: string | null;
  file_size_bytes: number | null;
};

type StudyUploadFormProps = {
  userId: string;
  programs: ProgramOption[];
  areas: AreaOption[];
  study?: EditableStudy;
};

const MAX_PDF_BYTES = 20 * 1024 * 1024; // 20 MB bucket limit in Supabase

function formatFileSize(bytes: number): string {
  if (bytes < 1024 * 1024) {
    return `${Math.max(1, Math.round(bytes / 1024))} KB`;
  }
  return `${(bytes / (1024 * 1024)).toFixed(1)} MB`;
}

function buildSafeStoragePath(userId: string, originalName: string): string {
  const baseName = originalName
    .replace(/\.pdf$/i, "")
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "")
    .slice(0, 50);

  const uniquePart =
    typeof crypto !== "undefined" && typeof crypto.randomUUID === "function"
      ? crypto.randomUUID().slice(0, 8)
      : Math.random().toString(36).slice(2, 10);

  const cleanBase = baseName || "study";
  return `${userId}/${Date.now()}-${uniquePart}-${cleanBase}.pdf`;
}

function parseIdValue(raw: string): number | string {
  return /^\d+$/.test(raw) ? Number(raw) : raw;
}

export function StudyUploadForm({
  userId,
  programs,
  areas,
  study,
}: StudyUploadFormProps) {
  const router = useRouter();
  const fileInputRef = useRef<HTMLInputElement | null>(null);
  const isEditing = Boolean(study);
  const existingFilePath = study?.file_path ?? null;
  const existingFileName = study?.file_name ?? null;
  const existingFileSize = study?.file_size_bytes ?? null;

  const [title, setTitle] = useState(study?.title ?? "");
  const [programId, setProgramId] = useState(
    study?.program_id != null ? String(study.program_id) : "",
  );
  const [areaId, setAreaId] = useState(
    study?.area_id != null ? String(study.area_id) : "",
  );
  const [authorsText, setAuthorsText] = useState(
    (study?.authors ?? []).join("\n"),
  );
  const [adviser, setAdviser] = useState(study?.adviser ?? "");
  const [schoolYear, setSchoolYear] = useState(study?.school_year ?? "");
  const [year, setYear] = useState(
    study?.year ? String(study.year) : String(new Date().getFullYear()),
  );
  const [keywordsText, setKeywordsText] = useState(
    (study?.keywords ?? []).join(", "),
  );
  const [abstract, setAbstract] = useState(study?.abstract ?? "");
  const [pdfFile, setPdfFile] = useState<File | null>(null);

  const [submitting, setSubmitting] = useState(false);
  const [statusLabel, setStatusLabel] = useState("");
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [successMessage, setSuccessMessage] = useState<string | null>(null);

  function handleFileChange(file: File | null) {
    setErrorMessage(null);
    setSuccessMessage(null);

    if (!file) {
      setPdfFile(null);
      return;
    }

    const isPdf =
      file.type === "application/pdf" ||
      file.name.toLowerCase().endsWith(".pdf");

    if (!isPdf) {
      setPdfFile(null);
      if (fileInputRef.current) fileInputRef.current.value = "";
      setErrorMessage("Please choose a PDF file (.pdf).");
      return;
    }

    if (file.size > MAX_PDF_BYTES) {
      setPdfFile(null);
      if (fileInputRef.current) fileInputRef.current.value = "";
      setErrorMessage(
        "This file is larger than 20 MB. Please choose a smaller PDF.",
      );
      return;
    }

    setPdfFile(file);
  }

  function clearSelectedFile() {
    setPdfFile(null);
    if (fileInputRef.current) fileInputRef.current.value = "";
  }

  function resetForm() {
    setTitle("");
    setProgramId("");
    setAreaId("");
    setAuthorsText("");
    setAdviser("");
    setSchoolYear("");
    setYear(String(new Date().getFullYear()));
    setKeywordsText("");
    setAbstract("");
    clearSelectedFile();
  }

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setErrorMessage(null);
    setSuccessMessage(null);

    const cleanTitle = title.trim();
    const cleanAbstract = abstract.trim();
    const cleanAdviser = adviser.trim();
    const authors = authorsText
      .split(/\r?\n/)
      .map((line) => line.trim())
      .filter(Boolean);
    const keywords = Array.from(
      new Set(
        keywordsText
          .split(",")
          .map((item) => item.trim())
          .filter(Boolean),
      ),
    );
    const parsedYear = Number(year.trim());

    if (!cleanTitle) {
      setErrorMessage("Please enter the study title.");
      return;
    }
    if (!programId) {
      setErrorMessage("Please pick a program.");
      return;
    }
    if (!areaId) {
      setErrorMessage("Please pick a research area.");
      return;
    }
    if (authors.length === 0) {
      setErrorMessage("Please add at least one author (one name per line).");
      return;
    }
    if (
      !/^\d{4}$/.test(year.trim()) ||
      parsedYear < 1990 ||
      parsedYear > 2100
    ) {
      setErrorMessage("Please enter a valid 4-digit year (e.g., 2026).");
      return;
    }
    if (!cleanAbstract) {
      setErrorMessage("Please add the abstract so readers can preview it.");
      return;
    }
    if (!pdfFile && !(isEditing && existingFilePath)) {
      setErrorMessage("Please attach the study PDF file.");
      return;
    }

    const supabase = createClient();
    const cleanSchoolYear = schoolYear.trim() || String(parsedYear);

    setSubmitting(true);

    if (study) {
      // Edit mode: only the student's own pending study can change.
      let nextFilePath = existingFilePath;
      let nextFileName = existingFileName;
      let nextFileSize = existingFileSize;

      if (pdfFile) {
        setStatusLabel("Uploading new PDF...");
        const newPath = buildSafeStoragePath(userId, pdfFile.name);
        const { error: uploadError } = await supabase.storage
          .from("edu-archive-files")
          .upload(newPath, pdfFile, {
            contentType: "application/pdf",
            upsert: false,
          });

        if (uploadError) {
          setSubmitting(false);
          setStatusLabel("");
          setErrorMessage(
            uploadError.message ||
              "Could not upload the PDF file. Please try again.",
          );
          return;
        }

        nextFilePath = newPath;
        nextFileName = pdfFile.name;
        nextFileSize = pdfFile.size;
      }

      setStatusLabel("Saving changes...");

      const { data: updated, error: updateError } = await supabase
        .from("studies")
        .update({
          title: cleanTitle,
          abstract: cleanAbstract,
          authors,
          adviser: cleanAdviser || null,
          keywords,
          program_id: parseIdValue(programId),
          area_id: parseIdValue(areaId),
          school_year: cleanSchoolYear,
          year: parsedYear,
          ...(pdfFile
            ? {
                file_path: nextFilePath,
                file_name: nextFileName,
                file_mime_type: "application/pdf",
                file_size_bytes: nextFileSize,
              }
            : {}),
        })
        .eq("id", study.id)
        .eq("uploaded_by", userId)
        .eq("status", "pending")
        .select("id");

      if (updateError || !updated || updated.length === 0) {
        if (pdfFile && nextFilePath) {
          await supabase.storage
            .from("edu-archive-files")
            .remove([nextFilePath]);
        }
        setSubmitting(false);
        setStatusLabel("");
        setErrorMessage(
          "Could not save your changes. The study may already be under review, or the details could not be saved. Please refresh and try again.",
        );
        return;
      }

      // Remove the old PDF only after the row points to the new one.
      if (pdfFile && existingFilePath) {
        await supabase.storage
          .from("edu-archive-files")
          .remove([existingFilePath]);
      }

      setSubmitting(false);
      setStatusLabel("");
      router.push("/upload");
      router.refresh();
      return;
    }

    const filePath = buildSafeStoragePath(userId, pdfFile!.name);

    setStatusLabel("Uploading PDF...");

    // Step 1: Upload PDF to private bucket under {userId}/{unique-name}.pdf
    const { error: uploadError } = await supabase.storage
      .from("edu-archive-files")
      .upload(filePath, pdfFile!, {
        contentType: "application/pdf",
        upsert: false,
      });

    if (uploadError) {
      setSubmitting(false);
      setStatusLabel("");
      setErrorMessage(
        uploadError.message ||
          "Could not upload the PDF file. Please try again.",
      );
      return;
    }

    setStatusLabel("Saving study details...");

    // Step 2: Insert pending study row into public.studies
    const { error: insertError } = await supabase.from("studies").insert({
      title: cleanTitle,
      abstract: cleanAbstract,
      authors,
      adviser: cleanAdviser || null,
      keywords,
      research_type: "Research",
      program_id: parseIdValue(programId),
      area_id: parseIdValue(areaId),
      school_year: cleanSchoolYear,
      year: parsedYear,
      file_path: filePath,
      file_name: pdfFile!.name,
      file_mime_type: "application/pdf",
      file_size_bytes: pdfFile!.size,
      uploaded_by: userId,
      status: "pending",
    });

    if (insertError) {
      // Avoid leaving an orphaned file in storage if the DB insert fails
      await supabase.storage.from("edu-archive-files").remove([filePath]);
      setSubmitting(false);
      setStatusLabel("");
      setErrorMessage(
        insertError.message ||
          "Could not save the study details. Please check your entries and try again.",
      );
      return;
    }

    setSubmitting(false);
    setStatusLabel("");
    resetForm();
    setSuccessMessage(
      "Study submitted! It is now waiting for review by an adviser or admin.",
    );
    router.refresh();
  }

  const optionsUnavailable = programs.length === 0 || areas.length === 0;

  return (
    <form
      onSubmit={handleSubmit}
      className="rounded-2xl border border-[#E6E1D6] bg-white p-6 shadow-sm sm:p-8"
    >
      <div className="mb-6 border-b border-[#EFEAE0] pb-4">
        <p className="text-[11px] font-bold uppercase tracking-[0.14em] text-edu-coral">
          {isEditing ? "Edit study" : "Study form"}
        </p>
        <h2 className="mt-1 text-xl font-extrabold tracking-tight text-edu-teal">
          {isEditing ? "Edit study details & PDF" : "Add study details & PDF"}
        </h2>
        <p className="mt-1 text-xs text-[#5E7478] sm:text-sm">
          {isEditing
            ? "Change what you need, then save. Your study stays in the review queue."
            : (
              <>
                Fields marked with{" "}
                <span className="font-bold text-edu-coral">*</span> are
                required.
              </>
            )}
        </p>
      </div>

      {optionsUnavailable && (
        <div className="mb-6 rounded-xl border border-[#EBC6B5] bg-edu-peach px-4 py-3 text-xs font-medium text-edu-teal">
          Programs or research areas could not load right now. Please refresh
          the page before submitting.
        </div>
      )}

      {errorMessage && (
        <div
          role="alert"
          className="mb-6 flex items-start gap-2.5 rounded-xl border border-[#EBC6B5] bg-edu-peach px-4 py-3 text-xs font-semibold text-edu-teal sm:text-sm"
        >
          <AlertCircle
            aria-hidden="true"
            className="mt-0.5 h-4 w-4 shrink-0 text-edu-coral"
          />
          <span>{errorMessage}</span>
        </div>
      )}

      {successMessage && (
        <div
          role="status"
          className="mb-6 flex items-start gap-2.5 rounded-xl border border-[#CBE0DC] bg-edu-mint px-4 py-3 text-xs font-semibold text-edu-teal sm:text-sm"
        >
          <CheckCircle2
            aria-hidden="true"
            className="mt-0.5 h-4 w-4 shrink-0 text-edu-teal"
          />
          <span>{successMessage}</span>
        </div>
      )}

      <div className="space-y-5">
        {/* Title */}
        <div>
          <label
            htmlFor="study-title"
            className="mb-1.5 block text-xs font-bold uppercase tracking-[0.08em] text-edu-teal"
          >
            Study title <span className="text-edu-coral">*</span>
          </label>
          <input
            id="study-title"
            type="text"
            value={title}
            onChange={(e) => setTitle(e.target.value)}
            placeholder="Enter the full title of your study"
            className="w-full rounded-xl border border-[#E0DBD0] bg-[#FBF9F4] px-3.5 py-2.5 text-sm text-edu-teal placeholder:text-[#7D9194] focus:border-edu-teal focus:bg-white focus:outline-none focus:ring-2 focus:ring-edu-gold"
            required
          />
        </div>

        {/* Program + Research Area */}
        <div className="grid gap-4 sm:grid-cols-2">
          <div>
            <label
              htmlFor="study-program"
              className="mb-1.5 block text-xs font-bold uppercase tracking-[0.08em] text-edu-teal"
            >
              Program <span className="text-edu-coral">*</span>
            </label>
            <select
              id="study-program"
              value={programId}
              onChange={(e) => setProgramId(e.target.value)}
              className="w-full rounded-xl border border-[#E0DBD0] bg-[#FBF9F4] px-3.5 py-2.5 text-sm text-edu-teal focus:border-edu-teal focus:bg-white focus:outline-none focus:ring-2 focus:ring-edu-gold"
              required
            >
              <option value="">Choose a program</option>
              {programs.map((program) => (
                <option key={String(program.id)} value={String(program.id)}>
                  {program.code}
                  {program.name ? ` — ${program.name}` : ""}
                </option>
              ))}
            </select>
          </div>

          <div>
            <label
              htmlFor="study-area"
              className="mb-1.5 block text-xs font-bold uppercase tracking-[0.08em] text-edu-teal"
            >
              Research area <span className="text-edu-coral">*</span>
            </label>
            <select
              id="study-area"
              value={areaId}
              onChange={(e) => setAreaId(e.target.value)}
              className="w-full rounded-xl border border-[#E0DBD0] bg-[#FBF9F4] px-3.5 py-2.5 text-sm text-edu-teal focus:border-edu-teal focus:bg-white focus:outline-none focus:ring-2 focus:ring-edu-gold"
              required
            >
              <option value="">Choose an area</option>
              {areas.map((area) => (
                <option key={String(area.id)} value={String(area.id)}>
                  {String(area.sort_order).padStart(2, "0")}. {area.name}
                </option>
              ))}
            </select>
          </div>
        </div>

        {/* Authors (one per line) + Adviser */}
        <div className="grid gap-4 sm:grid-cols-2">
          <div>
            <label
              htmlFor="study-authors"
              className="mb-1.5 block text-xs font-bold uppercase tracking-[0.08em] text-edu-teal"
            >
              Authors (one per line) <span className="text-edu-coral">*</span>
            </label>
            <textarea
              id="study-authors"
              rows={3}
              value={authorsText}
              onChange={(e) => setAuthorsText(e.target.value)}
              placeholder={"Dela Cruz, Juan M.\nSantos, Maria L."}
              className="w-full rounded-xl border border-[#E0DBD0] bg-[#FBF9F4] px-3.5 py-2.5 text-sm text-edu-teal placeholder:text-[#7D9194] focus:border-edu-teal focus:bg-white focus:outline-none focus:ring-2 focus:ring-edu-gold"
              required
            />
            <p className="mt-1 text-[11px] text-[#6B8083]">
              Put each author on a new line so commas inside names stay intact.
            </p>
          </div>

          <div className="space-y-4">
            <div>
              <label
                htmlFor="study-adviser"
                className="mb-1.5 block text-xs font-bold uppercase tracking-[0.08em] text-edu-teal"
              >
                Adviser{" "}
                <span className="font-medium normal-case text-[#6B8083]">
                  (optional)
                </span>
              </label>
              <input
                id="study-adviser"
                type="text"
                value={adviser}
                onChange={(e) => setAdviser(e.target.value)}
                placeholder="e.g., Prof. Elena Reyes"
                className="w-full rounded-xl border border-[#E0DBD0] bg-[#FBF9F4] px-3.5 py-2.5 text-sm text-edu-teal placeholder:text-[#7D9194] focus:border-edu-teal focus:bg-white focus:outline-none focus:ring-2 focus:ring-edu-gold"
              />
            </div>

            <div className="grid grid-cols-2 gap-3">
              <div>
                <label
                  htmlFor="study-school-year"
                  className="mb-1.5 block text-xs font-bold uppercase tracking-[0.08em] text-edu-teal"
                >
                  School year{" "}
                  <span className="font-medium normal-case text-[#6B8083]">
                    (optional)
                  </span>
                </label>
                <input
                  id="study-school-year"
                  type="text"
                  value={schoolYear}
                  onChange={(e) => setSchoolYear(e.target.value)}
                  placeholder="e.g., 2025–2026"
                  className="w-full rounded-xl border border-[#E0DBD0] bg-[#FBF9F4] px-3.5 py-2.5 text-sm text-edu-teal placeholder:text-[#7D9194] focus:border-edu-teal focus:bg-white focus:outline-none focus:ring-2 focus:ring-edu-gold"
                />
                <p className="mt-1 text-[11px] text-[#6B8083]">
                  The school year your study was finished.
                </p>
              </div>

              <div>
                <label
                  htmlFor="study-year"
                  className="mb-1.5 block text-xs font-bold uppercase tracking-[0.08em] text-edu-teal"
                >
                  Year finished <span className="text-edu-coral">*</span>
                </label>
                <input
                  id="study-year"
                  type="number"
                  min={1990}
                  max={2100}
                  value={year}
                  onChange={(e) => setYear(e.target.value)}
                  placeholder="2026"
                  className="w-full rounded-xl border border-[#E0DBD0] bg-[#FBF9F4] px-3.5 py-2.5 text-sm text-edu-teal placeholder:text-[#7D9194] focus:border-edu-teal focus:bg-white focus:outline-none focus:ring-2 focus:ring-edu-gold"
                  required
                />
                <p className="mt-1 text-[11px] text-[#6B8083]">
                  One 4-digit year, e.g., 2026.
                </p>
              </div>
            </div>
          </div>
        </div>

        {/* Keywords */}
        <div>
          <label
            htmlFor="study-keywords"
            className="mb-1.5 block text-xs font-bold uppercase tracking-[0.08em] text-edu-teal"
          >
            Keywords{" "}
            <span className="font-medium normal-case text-[#6B8083]">
              (optional, separated by commas)
            </span>
          </label>
          <input
            id="study-keywords"
            type="text"
            value={keywordsText}
            onChange={(e) => setKeywordsText(e.target.value)}
            placeholder="e.g., reading skills, Grade 5, classroom games"
            className="w-full rounded-xl border border-[#E0DBD0] bg-[#FBF9F4] px-3.5 py-2.5 text-sm text-edu-teal placeholder:text-[#7D9194] focus:border-edu-teal focus:bg-white focus:outline-none focus:ring-2 focus:ring-edu-gold"
          />
        </div>

        {/* Abstract */}
        <div>
          <label
            htmlFor="study-abstract"
            className="mb-1.5 block text-xs font-bold uppercase tracking-[0.08em] text-edu-teal"
          >
            Abstract <span className="text-edu-coral">*</span>
          </label>
          <textarea
            id="study-abstract"
            rows={5}
            value={abstract}
            onChange={(e) => setAbstract(e.target.value)}
            placeholder="Paste a short summary of the study so readers know what it covers."
            className="w-full rounded-xl border border-[#E0DBD0] bg-[#FBF9F4] px-3.5 py-2.5 text-sm leading-relaxed text-edu-teal placeholder:text-[#7D9194] focus:border-edu-teal focus:bg-white focus:outline-none focus:ring-2 focus:ring-edu-gold"
            required
          />
        </div>

        {/* PDF file picker */}
        <div>
          <label
            htmlFor="study-pdf"
            className="mb-1.5 block text-xs font-bold uppercase tracking-[0.08em] text-edu-teal"
          >
            Full study PDF{" "}
            {isEditing && existingFilePath ? (
              <span className="font-medium normal-case text-[#6B8083]">
                (optional — keep the current file)
              </span>
            ) : (
              <span className="text-edu-coral">*</span>
            )}
          </label>

          {pdfFile ? (
            <div className="flex items-center justify-between gap-3 rounded-xl border border-[#CBE0DC] bg-edu-mint px-4 py-3">
              <div className="min-w-0">
                <p className="truncate text-sm font-bold text-edu-teal">
                  {pdfFile.name}
                </p>
                <p className="text-xs text-[#4D6468]">
                  PDF · {formatFileSize(pdfFile.size)}
                  {isEditing && existingFilePath ? " · New file" : ""}
                </p>
              </div>
              <button
                type="button"
                onClick={clearSelectedFile}
                aria-label="Remove selected PDF"
                className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-white text-edu-teal transition-colors hover:bg-edu-peach hover:text-edu-coral"
              >
                <X aria-hidden="true" className="h-4 w-4" />
              </button>
            </div>
          ) : (
            <>
              {isEditing && existingFileName && (
                <div className="mb-3 flex items-center gap-3 rounded-xl border border-[#EFEAE0] bg-[#FBF9F4] px-4 py-3">
                  <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg bg-white text-edu-teal">
                    <FileText aria-hidden="true" className="h-4 w-4" />
                  </span>
                  <div className="min-w-0">
                    <p className="truncate text-sm font-bold text-edu-teal">
                      {existingFileName}
                    </p>
                    <p className="text-xs text-[#4D6468]">
                      Current PDF
                      {typeof existingFileSize === "number" &&
                      existingFileSize > 0
                        ? ` · ${formatFileSize(existingFileSize)}`
                        : ""}
                    </p>
                  </div>
                </div>
              )}

              <label
                htmlFor="study-pdf"
                className="flex cursor-pointer flex-col items-center justify-center rounded-xl border-2 border-dashed border-[#CBE0DC] bg-[#FBF9F4] px-6 py-8 text-center transition-colors hover:border-edu-teal hover:bg-edu-mint"
              >
                <span className="flex h-11 w-11 items-center justify-center rounded-xl bg-edu-mint text-edu-teal">
                  <FileUp aria-hidden="true" className="h-5 w-5" />
                </span>
                <span className="mt-3 text-sm font-bold text-edu-teal">
                  {isEditing && existingFilePath
                    ? "Click to choose a new PDF"
                    : "Click to choose a PDF file"}
                </span>
                <span className="mt-1 text-xs text-[#6B8083]">
                  {isEditing && existingFilePath
                    ? "PDF only · up to 20 MB · leave empty to keep the current file"
                    : "PDF only · up to 20 MB"}
                </span>
              </label>
            </>
          )}

          <input
            ref={fileInputRef}
            id="study-pdf"
            type="file"
            accept=".pdf,application/pdf"
            onChange={(e) => handleFileChange(e.target.files?.[0] ?? null)}
            className="sr-only"
          />
        </div>

        {/* Submit row */}
        <div className="flex flex-wrap items-center justify-between gap-3 border-t border-[#EFEAE0] pt-5">
          <p className="text-xs text-[#6B8083]">
            {isEditing
              ? "Your study stays in the review queue until an adviser or admin approves it."
              : "Your study will show up publicly after it is approved."}
          </p>

          <button
            type="submit"
            disabled={submitting || optionsUnavailable}
            className="inline-flex items-center justify-center gap-2 rounded-full bg-edu-coral px-6 py-2.5 text-sm font-bold text-white shadow-sm transition-colors hover:bg-[#BE4528] disabled:opacity-60"
          >
            {submitting ? (
              <>
                <Loader2 aria-hidden="true" className="h-4 w-4 animate-spin" />
                <span>{statusLabel || "Submitting..."}</span>
              </>
            ) : isEditing ? (
              <>
                <Save aria-hidden="true" className="h-4 w-4" />
                <span>Save changes</span>
              </>
            ) : (
              <>
                <FileUp aria-hidden="true" className="h-4 w-4" />
                <span>Submit study</span>
              </>
            )}
          </button>
        </div>
      </div>
    </form>
  );
}


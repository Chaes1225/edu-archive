import { createClient } from "@/lib/supabase/server";

export type AuthPanelData = {
  publishedCount: number;
  areaCount: number;
  programCount: number;
  latestStudy: {
    id: string;
    title: string;
    programCode: string;
    yearLabel: string;
  } | null;
};

type ProgramRelation = { code: string } | { code: string }[] | null;

type LatestStudyRow = {
  id: string;
  title: string;
  school_year: string | null;
  year: number | null;
  programs: ProgramRelation;
};

function getProgramCode(program: ProgramRelation): string {
  if (!program) return "COED";
  return Array.isArray(program) ? (program[0]?.code ?? "COED") : program.code;
}

// Call after `await connection()` in the page.
export async function getAuthPanelData(): Promise<AuthPanelData> {
  const supabase = await createClient();

  const [
    { count: publishedCount },
    { count: areaCount },
    { count: programCount },
    { data: latestRows },
  ] = await Promise.all([
    supabase
      .from("studies")
      .select("id", { count: "exact", head: true })
      .eq("status", "published"),
    supabase.from("areas").select("id", { count: "exact", head: true }),
    supabase.from("programs").select("id", { count: "exact", head: true }),
    supabase
      .from("studies")
      .select("id, title, school_year, year, programs(code)")
      .eq("status", "published")
      .order("created_at", { ascending: false })
      .limit(1),
  ]);

  const latestRow = ((latestRows ?? []) as LatestStudyRow[])[0];

  return {
    publishedCount: publishedCount ?? 0,
    areaCount: areaCount ?? 0,
    programCount: programCount ?? 0,
    latestStudy: latestRow
      ? {
          id: latestRow.id,
          title: latestRow.title,
          programCode: getProgramCode(latestRow.programs),
          yearLabel:
            latestRow.school_year ||
            (latestRow.year ? String(latestRow.year) : "COED"),
        }
      : null,
  };
}

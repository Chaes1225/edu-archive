import { cacheLife, cacheTag } from "next/cache";
import { createClient } from "@supabase/supabase-js";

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
  title: string | null;
  school_year: string | null;
  year: number | null;
  programs: ProgramRelation;
};

function getProgramCode(program: ProgramRelation): string {
  if (!program) return "COED";
  return Array.isArray(program) ? (program[0]?.code ?? "COED") : program.code;
}

// Public archive numbers shown on the sign-in and sign-up photo panel.
// Cached for a short time so the sign-in page does not wait on the database
// for every visitor. Only published studies are read, with the public key.
export async function getAuthPanelData(): Promise<AuthPanelData> {
  "use cache";
  cacheLife("minutes");
  cacheTag("archive-panel");

  const supabase = createClient(
    process.env.NEXT_PUBLIC_SUPABASE_URL!,
    process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY!,
    { auth: { persistSession: false, autoRefreshToken: false } },
  );

  try {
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
      latestStudy:
        latestRow && latestRow.title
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
  } catch {
    return {
      publishedCount: 0,
      areaCount: 0,
      programCount: 0,
      latestStudy: null,
    };
  }
}

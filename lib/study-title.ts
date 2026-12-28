import { cacheLife } from "next/cache";
import { createClient } from "@supabase/supabase-js";

// Published study title used in the page <title>.
// Cached with the public key so metadata never reads cookies or the clock
// during prerendering. Only published studies are returned.
export async function getPublishedStudyTitle(
  studyId: string,
): Promise<string | null> {
  "use cache";
  cacheLife("minutes");

  const supabase = createClient(
    process.env.NEXT_PUBLIC_SUPABASE_URL!,
    process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY!,
    { auth: { persistSession: false, autoRefreshToken: false } },
  );

  try {
    const { data } = await supabase
      .from("studies")
      .select("title")
      .eq("id", studyId)
      .eq("status", "published")
      .maybeSingle();

    return data?.title?.trim() || null;
  } catch {
    return null;
  }
}

import type { SupabaseClient } from "@supabase/supabase-js";
export async function readBookmarkIds(db: SupabaseClient, userId: string) {
  const ids = new Set<string>();
  for (let start = 0; ; start += 500) {
    const { data, error } = await db
      .from("bookmarks")
      .select("product_id")
      .eq("user_id", userId)
      .order("product_id")
      .range(start, start + 499);
    if (error) throw error;
    data.forEach((row) => ids.add(row.product_id));
    if (data.length < 500) return ids;
  }
}

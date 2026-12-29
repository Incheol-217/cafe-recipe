"use server";

import { updateTag } from "next/cache";
import { getMember } from "../lib/auth/member";

// Listings and seller nicknames are written through the browser's RLS client.
export async function refreshCatalog() {
  await getMember();
  updateTag("catalog");
}

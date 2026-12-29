import { io } from "next/cache";
import { cookies } from "next/headers";
import { redirect } from "next/navigation";
import { authUrl, isMember, publicKey } from "./config";
export async function getMember() {
  await io();
  const { createServerClient } = await import("@supabase/ssr");
  const jar = await cookies();
  const db = createServerClient(authUrl, publicKey, {
    cookies: {
      getAll: () => jar.getAll(),
      setAll: () => {
        /* The proxy refreshes the session before this page renders. */
      },
    },
  });
  const {
    data: { user },
  } = await db.auth.getUser();
  if (!user || !isMember(user)) redirect("/login");
  return { db, user };
}

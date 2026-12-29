import { headers } from "next/headers";
import type { ReactNode } from "react";
import { CatalogSession } from "./catalog-session";
import SiteHeader from "./site-header";
import SiteFooter from "./site-footer";

export default async function CatalogPage({
  active = "other",
  children,
}: {
  active?: "home" | "products" | "notices" | "other";
  children: ReactNode;
}) {
  const memberId = (await headers()).get("x-cafe-member-id") ?? "";
  return (
    <CatalogSession initialMemberId={memberId}>
      <SiteHeader active={active} />
      {children}
      <SiteFooter />
    </CatalogSession>
  );
}

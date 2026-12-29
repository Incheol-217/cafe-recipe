import { headers } from "next/headers";
import { Suspense, type ReactNode } from "react";
import { CatalogSession } from "./catalog-session";
import SiteHeader from "./site-header";
import SiteFooter from "./site-footer";

type PageProps = {
  active?: "home" | "products" | "notices" | "other";
  children?: ReactNode;
};

async function Session({ active = "other", children }: PageProps) {
  const memberId = (await headers()).get("x-cafe-member-id") ?? "";
  return (
    <CatalogSession initialMemberId={memberId}>
      <SiteHeader active={active} />
      {children}
    </CatalogSession>
  );
}

export default function CatalogPage({ active, children }: PageProps) {
  // The fixed header needs the request cookies. Keep the home banner in the static shell.
  if (active === "home")
    return (
      <>
        <Suspense fallback={null}>
          <Session active="home" />
        </Suspense>
        {children}
        <SiteFooter />
      </>
    );
  return (
    <Session active={active}>
      {children}
      <SiteFooter />
    </Session>
  );
}

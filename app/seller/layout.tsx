import { type ReactNode } from "react";
import CatalogPage from "../catalog-page";

export default function SellerLayout({ children }: { children: ReactNode }) {
  return <CatalogPage>{children}</CatalogPage>;
}

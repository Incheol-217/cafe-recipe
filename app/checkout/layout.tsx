import { type ReactNode } from "react";
import CatalogPage from "../catalog-page";
export default function CheckoutLayout({ children }: { children: ReactNode }) {
  return <CatalogPage>{children}</CatalogPage>;
}

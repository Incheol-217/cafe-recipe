import { listSellerProducts } from "../../lib/catalog";
import type { Group } from "../catalog";
import CatalogPage from "../catalog-page";
import CatalogList from "./catalog-list";
export default async function Catalog({ category }: { category: Group }) {
  const products = await listSellerProducts(category);
  return (
    <CatalogPage active="products">
      <CatalogList products={products} category={category} />
    </CatalogPage>
  );
}

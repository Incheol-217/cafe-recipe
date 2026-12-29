import { getCatalogPage, pageSize } from "../../lib/catalog";
import type { Group } from "../catalog";
import CatalogPage from "../catalog-page";
import CatalogList from "./catalog-list";

export default async function Catalog({
  category,
  searchParams,
}: {
  category: Group;
  searchParams: PageProps<"/products">["searchParams"];
}) {
  const { page } = await searchParams;
  const requested =
    typeof page === "string" && /^[1-9]\d{0,7}$/.test(page) ? Number(page) : 1;
  const result = await getCatalogPage(category, requested);
  return (
    <CatalogPage active="products">
      <CatalogList {...result} category={category} pageSize={pageSize} />
    </CatalogPage>
  );
}

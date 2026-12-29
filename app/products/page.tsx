import Catalog from "./catalog";
export const metadata = { title: "전체 상품 | Café Recipe" };
export default function ProductsPage() {
  return <Catalog category="all" />;
}

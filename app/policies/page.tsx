import CatalogPage from "../catalog-page";
import Policies from "./policies";
export const metadata = { title: "약관 및 정책" };
export default function Page() {
  return (
    <CatalogPage>
      <Policies />
    </CatalogPage>
  );
}

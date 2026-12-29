import CatalogPage from "./catalog-page";
import Home from "./home";
export default function Page() {
  return (
    <CatalogPage active="home">
      <Home />
    </CatalogPage>
  );
}

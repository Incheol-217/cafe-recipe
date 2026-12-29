import CatalogPage from "../catalog-page";
import { listNotices } from "../../lib/notices";
import NoticeList from "../notice-list";
import { Localized } from "../localized";
export const metadata = { title: "공지사항 | Café Recipe" };
export default async function NoticesPage() {
  const notices = await listNotices(true);
  return (
    <CatalogPage active="notices">
      <main className="catalog wrap notices-page">
        <h1>
          <Localized text={["공지사항", "Notices"]} />
        </h1>
        <NoticeList notices={notices} full />
      </main>
    </CatalogPage>
  );
}

import "server-only";
import Image from "next/image";
import Link from "next/link";
import { FiArrowRight, FiChevronRight } from "react-icons/fi";
import { listSellerProducts } from "../lib/catalog";
import { listNotices, type Notice } from "../lib/notices";
import { groups, labels, type Group, type Product } from "./catalog";
import { Localized } from "./localized";
import { ShelfLink } from "./shelf-link";
import { ProductCards } from "./product-cards";
import NoticeList from "./notice-list";

function MainBanner() {
  return (
    <section className="hero">
      <div className="hero-photo">
        <Image
          src="/photos/cafe-counter.png"
          alt=""
          width={1080}
          height={771}
          preload
          unoptimized
        />
      </div>
      <div className="hero-copy">
        <h1>
          <Localized
            text={["카페의 맛을 담은 레시피", "Recipes from the café"]}
          />
        </h1>
        <p>
          <Localized
            text={[
              "카페의 음료와 디저트 레시피를 한곳에서 만나보세요.",
              "Discover signature drinks and desserts in one place.",
            ]}
          />
        </p>
        <Link className="browse" href="/products">
          <Localized text={["레시피 둘러보기", "Browse recipes"]} />{" "}
          <FiArrowRight size={16} aria-hidden="true" />
        </Link>
      </div>
    </section>
  );
}
function ProductSection({
  group,
  products,
}: {
  group: Group;
  products: Product[];
}) {
  return (
    <section className="shelf" id={group === "all" ? "latest" : group}>
      <div className="heading">
        <h2>
          <Localized text={labels[group]} />
        </h2>
        <ShelfLink group={group} />
      </div>
      <ProductCards products={products} />
    </section>
  );
}
function NoticeSection({ notices }: { notices: Notice[] }) {
  return (
    <section id="notices" className="shelf notices">
      <div className="heading">
        <h2>
          <Localized text={["공지사항", "Notices"]} />
        </h2>
        <Link href="/notices" className="inline-flex items-center gap-1">
          <Localized text={["전체 보기", "View all"]} />
          <FiChevronRight size={16} aria-hidden="true" />
        </Link>
      </div>
      <NoticeList notices={notices} />
    </section>
  );
}
export default async function Home() {
  const [shelves, notices] = await Promise.all([
    Promise.all(groups.map((group) => listSellerProducts(group, 5))),
    listNotices(false),
  ]);
  return (
    <main>
      <MainBanner />
      <div className="wrap">
        {groups.map((group, i) => (
          <ProductSection key={group} group={group} products={shelves[i]} />
        ))}
        <NoticeSection notices={notices} />
      </div>
    </main>
  );
}

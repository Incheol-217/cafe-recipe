"use client";
import { useRef } from "react";
import { FiChevronLeft, FiChevronRight } from "react-icons/fi";
import Link from "next/link";
import {
  groups,
  labels,
  productListHref,
  type Group,
  type Product,
} from "../catalog";
import { useRouter } from "next/navigation";
import { useLanguage } from "../language";
import EmptyProducts from "../empty-products";
import { ProductCards } from "../product-cards";
export default function CatalogList({
  products,
  category,
  total,
  page: activePage,
  pageSize,
}: {
  products: Product[];
  category: Group;
  total: number;
  page: number;
  pageSize: number;
}) {
  const [lang] = useLanguage();
  const t = (ko: string, en: string) => (lang ? en : ko);
  const router = useRouter();
  const catalogHeading = useRef<HTMLHeadingElement>(null);
  const totalPages = Math.ceil(total / pageSize);
  const firstPage = Math.max(1, Math.min(activePage - 2, totalPages - 4));
  function changePage(next: number) {
    if (next === activePage) return;
    const url = productListHref(category) + (next === 1 ? "" : "?page=" + next);
    router.push(url, { scroll: false });
    catalogHeading.current?.focus({ preventScroll: true });
    catalogHeading.current?.scrollIntoView({ block: "start" });
  }
  return (
    <main className="catalog wrap">
      <h1 ref={catalogHeading} tabIndex={-1}>
        {t("상품 목록", "Shop recipes")}
      </h1>
      <div
        className="category-links"
        role="group"
        aria-label={t("상품 카테고리", "Product categories")}
      >
        {groups.map((g) => (
          <Link
            key={g}
            href={productListHref(g)}
            scroll={false}
            aria-current={g === category ? "page" : undefined}
          >
            {g === "all" ? t("전체", "All") : labels[g][lang]}
          </Link>
        ))}
      </div>
      {products.length ? (
        <>
          <p className="result-count">
            {t("상품", "Products")} {total}
          </p>
          <ProductCards products={products} />
        </>
      ) : (
        <EmptyProducts kind="catalog" category={category} />
      )}
      {totalPages > 1 && (
        <div
          className="pagination flex-wrap"
          role="navigation"
          aria-label={t("상품 목록 페이지", "Product pages")}
        >
          <button
            disabled={activePage === 1}
            onClick={() => changePage(activePage - 1)}
            aria-label={t("이전 페이지", "Previous page")}
          >
            <FiChevronLeft aria-hidden="true" />
          </button>
          {Array.from(
            { length: Math.min(totalPages, 5) },
            (_, i) => firstPage + i,
          ).map((n) => (
            <button
              key={n}
              aria-current={activePage === n ? "page" : undefined}
              aria-label={lang ? "Page " + n : n + "페이지"}
              onClick={() => changePage(n)}
            >
              {n}
            </button>
          ))}
          <button
            disabled={activePage === totalPages}
            onClick={() => changePage(activePage + 1)}
            aria-label={t("다음 페이지", "Next page")}
          >
            <FiChevronRight aria-hidden="true" />
          </button>
        </div>
      )}
    </main>
  );
}

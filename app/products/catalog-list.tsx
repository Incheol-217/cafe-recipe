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
import { useCatalogSession } from "../catalog-session";
import { useLanguage } from "../language";
import EmptyProducts from "../empty-products";
import { ProductCards } from "../product-cards";
export default function CatalogList({
  products,
  category,
}: {
  products: Product[];
  category: Group;
}) {
  const [lang] = useLanguage();
  const t = (ko: string, en: string) => (lang ? en : ko);
  const { page, setPage } = useCatalogSession();
  const catalogHeading = useRef<HTMLHeadingElement>(null);
  const pageSize = 20;
  const totalPages = Math.ceil(products.length / pageSize);
  const activePage = Math.min(page, totalPages) || 1;
  function changePage(next: number) {
    setPage(next);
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
            {t("상품", "Products")} {products.length}
          </p>
          <ProductCards
            products={products.slice(
              (activePage - 1) * pageSize,
              activePage * pageSize,
            )}
          />
        </>
      ) : (
        <EmptyProducts kind="catalog" category={category} />
      )}
      {totalPages > 1 && (
        <div
          className="pagination"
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
          {Array.from({ length: totalPages }, (_, i) => i + 1).map((n) => (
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

"use client";
import Link from "next/link";
import {
  FiArrowRight,
  FiPackage,
  FiBookmark,
  FiShoppingBag,
} from "react-icons/fi";
import { labels, productListHref, type Group } from "./catalog";
import { useLanguage } from "./language";
import styles from "./empty-products.module.css";

export default function EmptyProducts({
  kind,
  category,
}: {
  kind: "bookmarks" | "purchases" | "catalog";
  category: Group;
}) {
  const [lang] = useLanguage();
  const t = (ko: string, en: string) => (lang ? en : ko);
  const all = category === "all";
  const browse = all
    ? t("상품 둘러보기", "Browse products")
    : t(
        labels[category][0] + " 둘러보기",
        "Browse " + labels[category][1].toLowerCase(),
      );
  const { title, hint, href, action } =
    kind !== "catalog"
      ? {
          title:
            kind === "bookmarks"
              ? t("저장된 상품이 없습니다", "No saved products")
              : t("구매한 상품이 없습니다", "No purchases yet"),
          hint: null,
          href: productListHref(category),
          action: browse,
        }
      : {
          title: all
            ? t("아직 등록된 상품이 없어요", "No products yet")
            : t(
                "이 카테고리에 등록된 상품이 없어요",
                "No products in this category",
              ),
          hint: all
            ? t(
                "새로운 상품이 등록되면 여기에 표시돼요.",
                "New products will appear here.",
              )
            : t(
                "전체 상품에서 다른 카테고리도 둘러보세요.",
                "Browse all products to explore other categories.",
              ),
          href: all ? "/" : "/products",
          action: all
            ? t("홈으로 이동", "Go home")
            : t("전체 상품 보기", "View all products"),
        };
  const Icon = {
    bookmarks: FiBookmark,
    purchases: FiShoppingBag,
    catalog: FiPackage,
  }[kind];
  const Heading = kind === "catalog" ? "h2" : "h3";
  return (
    <div className={styles.empty}>
      <div className={styles.art} aria-hidden="true">
        <Icon
          size={48}
          strokeWidth={1.6}
          fill={kind === "bookmarks" ? "var(--brand)" : "none"}
        />
      </div>
      <div role="status">
        <Heading>{title}</Heading>
        {hint && <p>{hint}</p>}
      </div>
      <Link href={href}>
        {action}
        <FiArrowRight aria-hidden="true" size={16} />
      </Link>
    </div>
  );
}

"use client";
import { FiChevronRight } from "react-icons/fi";
import Link from "next/link";
import { useLanguage } from "./language";
import { labels, productListHref, type Group } from "./catalog";
export function ShelfLink({ group: g }: { group: Group }) {
  const [lang] = useLanguage();
  const t = (ko: string, en: string) => (lang ? en : ko);
  return (
    <Link
      className="inline-flex items-center gap-1"
      aria-label={
        g === "all"
          ? undefined
          : t(
              labels[g][0] + " 더 보기",
              "View more " + labels[g][1].toLowerCase(),
            )
      }
      href={productListHref(g)}
    >
      {g === "all"
        ? t("전체 상품 보기", "View all products")
        : t("더 보기", "View more")}{" "}
      <FiChevronRight size={16} aria-hidden="true" />
    </Link>
  );
}

import { FiStar } from "react-icons/fi";
import type { Product } from "./catalog";
import { Localized } from "./localized";
import styles from "./reviews.module.css";

export default function ProductRating({
  product: { averageRating, reviewCount },
  compact = false,
}: {
  product: Pick<Product, "averageRating" | "reviewCount">;
  compact?: boolean;
}) {
  const count = reviewCount.toLocaleString("ko-KR");
  const reviews = [
    `리뷰 ${count}개`,
    `${count} ${reviewCount === 1 ? "review" : "reviews"}`,
  ] as const;
  return (
    <span className={styles.rating}>
      <FiStar
        size={compact ? 14 : 16}
        aria-hidden="true"
        fill={reviewCount ? "currentColor" : "none"}
        color={reviewCount ? "var(--star)" : undefined}
      />
      {averageRating != null && (
        <span className={styles.score}>
          <span className="sr-only">
            <Localized text={["평균 평점 ", "Average rating "]} />
          </span>
          {averageRating.toFixed(1)}
        </span>
      )}
      {compact && reviewCount ? (
        <>
          <span aria-hidden="true">({count})</span>
          <span className="sr-only">
            <Localized text={reviews} />
          </span>
        </>
      ) : (
        <Localized text={reviews} />
      )}
    </span>
  );
}

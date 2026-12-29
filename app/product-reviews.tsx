"use client";

import { useRouter } from "next/navigation";
import { useEffect, useState } from "react";
import { FiChevronDown, FiStar } from "react-icons/fi";
import { browserClient } from "../lib/auth/browser";
import type { Product } from "./catalog";
import { useLanguage } from "./language";
import Loading from "./loading-spinner";
import ReviewEditor from "./review-editor";
import styles from "./reviews.module.css";

export type Review = {
  id: string;
  rating: number;
  body: string;
  author_name: string | null;
  created_at: string;
  updated_at: string;
  is_mine: boolean;
};

const pageSize = 5;

function Stars({ rating }: { rating: number }) {
  const [lang] = useLanguage();
  return (
    <span className={styles.stars}>
      <span className="sr-only">
        {lang ? `${rating} out of 5` : `5점 만점에 ${rating}점`}
      </span>
      {[1, 2, 3, 4, 5].map((n) => (
        <FiStar
          key={n}
          aria-hidden="true"
          fill="currentColor"
          color={n <= rating ? "var(--star)" : "var(--line)"}
        />
      ))}
    </span>
  );
}

export default function ProductReviews({
  product,
  memberId,
  purchased,
}: {
  product: Product;
  memberId: string;
  purchased: boolean;
}) {
  const [lang] = useLanguage();
  const t = (ko: string, en: string) => (lang ? en : ko);
  const router = useRouter();
  const [request, setRequest] = useState({ offset: 0 });
  const [rows, setRows] = useState<Review[]>([]);
  const [status, setStatus] = useState<"loading" | "more" | "end" | "error">(
    "loading",
  );
  const own = rows.find((row) => row.is_mine);
  const date = new Intl.DateTimeFormat(t("ko-KR", "en-US"), {
    timeZone: "Asia/Seoul",
    dateStyle: "medium",
  });

  useEffect(() => {
    const controller = new AbortController();
    const { offset } = request;
    // Pin the viewer's review so the editor is available even for older reviews.
    void browserClient()
      .from("product_review_list")
      .select("id,rating,body,author_name,created_at,updated_at,is_mine")
      .eq("product_id", product.id)
      .order("is_mine", { ascending: false })
      .order("created_at", { ascending: false })
      .order("id", { ascending: false })
      .range(offset, offset + pageSize)
      .abortSignal(controller.signal)
      .then(({ data, error }) => {
        if (controller.signal.aborted) return;
        if (error) {
          setStatus("error");
          return;
        }
        const page: Review[] = data.slice(0, pageSize);
        setRows((previous) => {
          if (offset === 0) return page;
          const seen = new Set(previous.map((row) => row.id));
          return [...previous, ...page.filter((row) => !seen.has(row.id))];
        });
        setStatus(data.length > pageSize ? "more" : "end");
      });
    return () => controller.abort();
  }, [product.id, request]);

  function load(offset: number) {
    setStatus("loading");
    setRequest({ offset });
  }

  function refresh() {
    setRows([]);
    load(0);
    router.refresh();
  }

  const editor = (
    <ReviewEditor
      productId={product.id}
      title={product.name[lang]}
      memberId={memberId}
      review={own}
      onChange={refresh}
    />
  );

  return (
    <section
      id="reviews"
      className={styles.reviews}
      aria-labelledby="reviews-title"
    >
      <div className={styles.summary}>
        <div>
          <h2 id="reviews-title">
            {t("구매자 리뷰", "Buyer reviews")}{" "}
            <span>{product.reviewCount.toLocaleString("ko-KR")}</span>
          </h2>
          {product.averageRating != null && (
            <p className={styles.average}>
              <FiStar
                size={24}
                color="var(--star)"
                fill="currentColor"
                aria-hidden="true"
              />
              <span className="sr-only">
                {t("평균 평점", "Average rating")}
              </span>
              <strong>{product.averageRating.toFixed(1)}</strong> / 5
            </p>
          )}
        </div>
        {purchased ? (
          !own && (status === "end" || rows.length > 0) && editor
        ) : (
          <p>
            {t(
              "레시피를 구매한 회원만 리뷰를 작성할 수 있습니다.",
              "Only buyers can review this recipe.",
            )}
          </p>
        )}
      </div>
      <div>
        <ul className={styles.list}>
          {rows.map((row) => (
            <li key={row.id}>
              <div className={styles.meta}>
                <Stars rating={row.rating} />
                <strong>{row.author_name || t("구매자", "Buyer")}</strong>
                {row.is_mine && (
                  <span className={styles.mine}>
                    {t("내 리뷰", "My review")}
                  </span>
                )}
                <time dateTime={row.created_at}>
                  {date.format(new Date(row.created_at))}
                  {row.updated_at !== row.created_at &&
                    t(" (수정됨)", " (edited)")}
                </time>
              </div>
              <p>{row.body}</p>
              {row.is_mine && memberId && editor}
            </li>
          ))}
        </ul>
        {status === "loading" && (
          <div className={styles.loading}>
            <Loading />
          </div>
        )}
        {status === "end" && !rows.length && (
          <p className={styles.empty}>
            {t("아직 작성된 리뷰가 없습니다.", "No reviews yet.")}
          </p>
        )}
        {status === "error" && (
          <p className={styles.empty} role="alert">
            {t("리뷰를 불러오지 못했습니다.", "Could not load reviews.")}{" "}
            <button onClick={() => load(request.offset)}>
              {t("다시 불러오기", "Retry")}
            </button>
          </p>
        )}
        {status === "more" && (
          <button
            className={styles.more}
            onClick={() => load(request.offset + pageSize)}
          >
            {t("리뷰 더 보기", "Show more reviews")}
            <FiChevronDown aria-hidden="true" size={16} />
          </button>
        )}
      </div>
    </section>
  );
}

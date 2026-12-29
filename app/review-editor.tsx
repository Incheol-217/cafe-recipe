import { useRef, useState } from "react";
import { FiEdit3, FiStar, FiTrash2 } from "react-icons/fi";
import { browserClient } from "../lib/auth/browser";
import { useLanguage } from "./language";
import Loading from "./loading-spinner";
import type { Review } from "./product-reviews";
import styles from "./reviews.module.css";

const maxLength = 1000;

export default function ReviewEditor({
  productId,
  title,
  memberId,
  review,
  onChange,
}: {
  productId: string;
  title: string;
  memberId: string;
  review?: Review;
  onChange: () => void;
}) {
  const [lang] = useLanguage();
  const t = (ko: string, en: string) => (lang ? en : ko);
  const dialog = useRef<HTMLDialogElement>(null);
  const [rating, setRating] = useState(review?.rating ?? 0);
  const [hover, setHover] = useState(0);
  const [body, setBody] = useState(review?.body ?? "");
  const [pending, setPending] = useState<"remove" | "save" | null>(null);
  const busy = pending !== null;
  const length = Array.from(body).length;
  const label = review
    ? t("리뷰 수정", "Edit review")
    : t("리뷰 작성", "Write a review");

  async function save(remove = false) {
    if (busy) return;
    const values = { rating, body: body.trim() };
    if (!remove) {
      if (!rating) {
        window.alert(t("별점을 선택해 주세요.", "Choose a star rating."));
        dialog.current?.querySelector("input")?.focus();
        return;
      }
      if (!values.body || length > maxLength) {
        window.alert(
          t(
            "리뷰 내용을 1~1,000자로 입력해 주세요.",
            "Enter a review of 1–1,000 characters.",
          ),
        );
        dialog.current?.querySelector("textarea")?.focus();
        return;
      }
    }
    const question = remove
      ? t(
          `‘${title}’ 리뷰를 삭제하시겠습니까?`,
          `Delete your review of “${title}”?`,
        )
      : review
        ? t(
            `‘${title}’ 리뷰를 수정하시겠습니까?`,
            `Update your review of “${title}”?`,
          )
        : t(
            `‘${title}’ 리뷰를 등록하시겠습니까?`,
            `Post your review of “${title}”?`,
          );
    if (!window.confirm(question)) return;

    setPending(remove ? "remove" : "save");
    try {
      const table = browserClient().from("product_reviews");
      const mutation = review
        ? (remove ? table.delete() : table.update(values)).eq("id", review.id)
        : table.insert({
            product_id: productId,
            buyer_id: memberId,
            ...values,
          });
      const { error } = await mutation.select("id").single();
      if (error?.code === "23505") {
        window.alert(
          t(
            "이미 등록한 리뷰가 있습니다. 새로고침 후 수정해 주세요.",
            "You already posted a review. Refresh to edit it.",
          ),
        );
        return;
      }
      if (error) throw error;
      window.alert(
        remove
          ? t("리뷰를 삭제했습니다.", "Review deleted.")
          : review
            ? t("리뷰를 수정했습니다.", "Review updated.")
            : t("리뷰를 등록했습니다.", "Review posted."),
      );
      dialog.current?.close();
      onChange();
    } catch {
      window.alert(
        remove
          ? t(
              "리뷰를 삭제하지 못했습니다. 다시 시도해 주세요.",
              "Could not delete your review. Try again.",
            )
          : t(
              "리뷰를 저장하지 못했습니다. 다시 시도해 주세요.",
              "Could not save your review. Try again.",
            ),
      );
    } finally {
      setPending(null);
    }
  }

  return (
    <>
      <div className={styles.controls}>
        <button
          className={review ? undefined : styles.primary}
          disabled={busy}
          onClick={() => dialog.current?.showModal()}
        >
          <FiEdit3 aria-hidden="true" size={16} />
          {label}
        </button>
        {review && (
          <button disabled={busy} onClick={() => save(true)}>
            <FiTrash2 aria-hidden="true" size={16} />
            {t("리뷰 삭제", "Delete review")}
          </button>
        )}
        {pending === "remove" && (
          <div className={styles.loading}>
            <Loading />
          </div>
        )}
      </div>
      <dialog
        ref={dialog}
        className={styles.editor}
        aria-labelledby="review-title"
        onClose={() => {
          setRating(review?.rating ?? 0);
          setHover(0);
          setBody(review?.body ?? "");
        }}
      >
        <form
          noValidate
          onSubmit={(event) => {
            event.preventDefault();
            void save();
          }}
        >
          <div>
            <h2 id="review-title">{label}</h2>
            <p>{title}</p>
          </div>
          <fieldset disabled={busy}>
            <legend>{t("별점", "Rating")}</legend>
            <div className={styles.picker} onPointerLeave={() => setHover(0)}>
              {[1, 2, 3, 4, 5].map((n) => (
                <label
                  key={n}
                  onPointerEnter={(event) => {
                    if (event.pointerType === "mouse") setHover(n);
                  }}
                >
                  <input
                    type="radio"
                    name="rating"
                    required
                    value={n}
                    aria-label={t(
                      `${n}점`,
                      `${n} ${n === 1 ? "star" : "stars"}`,
                    )}
                    checked={rating === n}
                    onChange={() => {
                      setHover(0);
                      setRating(n);
                    }}
                  />
                  <FiStar
                    size={32}
                    aria-hidden="true"
                    fill={n <= (hover || rating) ? "currentColor" : "none"}
                  />
                </label>
              ))}
            </div>
          </fieldset>
          <div>
            <label htmlFor="review-body">{t("리뷰 내용", "Your review")}</label>
            <textarea
              id="review-body"
              required
              aria-invalid={length > maxLength}
              rows={5}
              disabled={busy}
              placeholder={t(
                "맛이나 만들기 난이도는 어땠나요?",
                "How did it taste? Was it easy to make?",
              )}
              value={body}
              onChange={(event) => setBody(event.target.value)}
              aria-describedby="review-help"
            />
            <div id="review-help" className={styles.help}>
              <span>
                {t(
                  "닉네임과 리뷰가 공개됩니다. 레시피의 배합과 분량은 적지 말아 주세요.",
                  "Your nickname and review are public. Please keep recipe ratios and quantities private.",
                )}
              </span>
              <span>
                {length.toLocaleString("ko-KR")} /{" "}
                {maxLength.toLocaleString("ko-KR")}
              </span>
            </div>
          </div>
          <div className={styles.controls}>
            {busy && (
              <div className={styles.loading}>
                <Loading />
              </div>
            )}
            <button type="button" onClick={() => dialog.current?.close()}>
              {t("취소", "Cancel")}
            </button>
            <button className={styles.primary} disabled={busy}>
              {review
                ? t("수정 저장", "Save changes")
                : t("리뷰 등록", "Post review")}
            </button>
          </div>
        </form>
      </dialog>
    </>
  );
}

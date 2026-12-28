"use client";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useTransition } from "react";
import { FiChevronLeft, FiRefreshCw, FiBarChart2 } from "react-icons/fi";
import { useLanguage } from "../language";
import Select from "../select";
import { labels, visibleCategories } from "../catalog";
import styles from "./sales-report.module.css";

type Product = {
  id: string;
  title: string;
  category: (typeof visibleCategories)[number];
  removed: boolean;
};
type Sale = {
  product_id: string;
  month: string;
  quantity: number;
  revenue: number;
};
type Report = { products: Product[]; sales: Sale[]; month: string };
const size = 10;
type Entry = {
  seq: number;
  product_id: string;
  amount: number;
  paid_at: string;
  nickname: string | null;
  masked_name: string | null;
  withdrawn: boolean;
};
export default function SalesReport({
  report,
  entries,
  period,
  category,
  page,
  log,
}: {
  report: Report | null;
  entries: Entry[];
  period: string;
  category: string;
  page: number;
  log: boolean;
}) {
  const [lang] = useLanguage();
  const t = (ko: string, en: string) => (lang ? en : ko);
  const money = (value: number) =>
    value.toLocaleString("ko-KR") + t("원", " KRW");
  function href(change: {
    log?: boolean;
    period?: string;
    category?: string;
    page?: number;
  }) {
    const filters = { log, period, category, ...change };
    const params = new URLSearchParams({ tab: "sales", view: "report" });
    if (filters.log) params.set("section", "log");
    if (filters.period) params.set("period", filters.period);
    if (filters.category) params.set("category", filters.category);
    if (change.page && change.page > 1) params.set("page", String(change.page));
    return "/mypage?" + params;
  }
  const [busy, start] = useTransition();
  const router = useRouter();
  const months = report
    ? [...new Set([report.month, ...report.sales.map((s) => s.month)])]
    : [];
  const totals = new Map<string, { quantity: number; revenue: number }>();
  for (const sale of report?.sales ?? []) {
    if (period && period !== sale.month) continue;
    const current = totals.get(sale.product_id) ?? {
      quantity: 0,
      revenue: 0,
    };
    current.quantity += sale.quantity;
    current.revenue += sale.revenue;

    totals.set(sale.product_id, current);
  }
  const items = (report?.products ?? [])
    .filter(
      (p) =>
        (!category || p.category === category) &&
        (!p.removed || totals.has(p.id)),
    )
    .map((p) => ({
      ...p,
      ...(totals.get(p.id) ?? { quantity: 0, revenue: 0 }),
    }))
    .sort((a, b) => b.revenue - a.revenue || b.quantity - a.quantity);
  const revenue = items.reduce((sum, p) => sum + p.revenue, 0);
  const count = items.reduce((sum, p) => sum + p.quantity, 0);
  const fee = Math.round(revenue / 10);
  const pages = Math.ceil((log ? count : items.length) / size);
  const current = log ? page : Math.min(page, pages || 1);
  const products = new Map(items.map((p) => [p.id, p]));
  function title(p: Product) {
    return p.removed ? (
      <strong>{p.title}</strong>
    ) : (
      <Link href={"/products/" + p.category + "/" + p.id}>{p.title}</Link>
    );
  }
  function navigate(url: string) {
    start(() => router.push(url, { scroll: false }));
  }
  return (
    <main className={"seller-page sales-dashboard " + styles.report}>
      <Link className={styles.back} href="/mypage?tab=sales">
        <FiChevronLeft size={16} strokeWidth={2.5} aria-hidden="true" />
        {t("판매 관리", "Sales management")}
      </Link>
      <div className="sales-heading">
        <h1>{t("판매 현황", "Sales report")}</h1>
        <button
          className={styles.refresh}
          disabled={busy}
          onClick={() => start(() => router.refresh())}
        >
          <FiRefreshCw aria-hidden="true" />
          {busy ? t("조회 중", "Updating") : t("새로고침", "Refresh")}
        </button>
      </div>
      {!report ? (
        <p role="alert">
          {t(
            "판매 현황을 불러오지 못했습니다. 새로고침해 주세요.",
            "Could not load sales. Try refreshing.",
          )}
        </p>
      ) : (
        <>
          <div className={styles.filters}>
            <Select
              aria-label={t("판매 기간", "Period")}
              disabled={busy}
              value={period}
              onChange={(e) => {
                navigate(href({ period: e.target.value }));
              }}
            >
              <option value="">{t("전체 기간", "All time")}</option>
              {months.map((m) => (
                <option key={m} value={m}>
                  {lang ? m : m.replace("-", "년 ") + "월"}
                </option>
              ))}
            </Select>
            <Select
              aria-label={t("카테고리", "Category")}
              disabled={busy}
              value={category}
              onChange={(e) => {
                navigate(href({ category: e.target.value }));
              }}
            >
              <option value="">{t("전체 상품", "All products")}</option>
              {visibleCategories.map((c) => (
                <option key={c} value={c}>
                  {labels[c][lang]}
                </option>
              ))}
            </Select>
          </div>
          <div className={styles.metrics} aria-live="polite">
            {[
              [t("판매 건수", "Sales"), count.toLocaleString() + t("건", "")],
              [t("매출", "Revenue"), money(revenue)],
              [t("판매 수수료", "Fee") + " (10%)", money(fee)],
              [t("예상 정산액", "Est. payout"), money(revenue - fee)],
            ].map(([label, value]) => (
              <div key={label}>
                <span>{label}</span>
                <strong>{value}</strong>
              </div>
            ))}
          </div>
          <div className={styles.tabs}>
            {[false, true].map((value) => (
              <Link
                key={String(value)}
                scroll={false}
                prefetch={false}
                href={href({ log: value })}
                aria-current={log === value ? "page" : undefined}
              >
                {value
                  ? t("상품 판매 로그", "Sales log")
                  : t("상품별 판매 내역", "Sales by product")}
              </Link>
            ))}
          </div>
          {(log ? entries.length : items.length) ? (
            <>
              {log ? (
                <div className={styles.table}>
                  <div className={styles.logHead}>
                    <span>{t("상품명", "Product")}</span>
                    <span>{t("구매자명", "Buyer")}</span>
                    <span>{t("결제 일시", "Paid at")}</span>
                    <span>{t("결제 금액", "Amount")}</span>
                  </div>
                  {entries.map((entry) => {
                    const p = products.get(entry.product_id);
                    return (
                      <div key={entry.seq} className={styles.logRow}>
                        <div>
                          {p
                            ? title(p)
                            : t("판매 종료 상품", "Delisted product")}
                        </div>
                        <span>
                          <b>{t("구매자명", "Buyer")} </b>
                          {entry.withdrawn
                            ? t("탈퇴한 회원", "Former member")
                            : entry.nickname ||
                              entry.masked_name ||
                              t("구매자", "Buyer")}
                        </span>
                        <time dateTime={entry.paid_at}>
                          {new Date(entry.paid_at)
                            .toLocaleString("sv-SE", { timeZone: "Asia/Seoul" })
                            .slice(0, 16)}
                        </time>
                        <strong>{money(entry.amount)}</strong>
                      </div>
                    );
                  })}
                </div>
              ) : (
                <div className={styles.table}>
                  <div className={styles.head}>
                    <span>{t("상품명", "Product")}</span>
                    <span>{t("판매 건수", "Sales")}</span>
                    <span>{t("매출", "Revenue")}</span>
                  </div>
                  {items
                    .slice((current - 1) * size, current * size)
                    .map((p) => (
                      <div key={p.id} className={styles.row}>
                        <div>{title(p)}</div>
                        <span>
                          {p.quantity.toLocaleString()}
                          {t("건", "")}
                        </span>
                        <strong>{money(p.revenue)}</strong>
                      </div>
                    ))}
                </div>
              )}
              {pages > 1 && (
                <div className={styles.pages}>
                  <button
                    disabled={current === 1}
                    onClick={() => navigate(href({ page: current - 1 }))}
                  >
                    {t("이전", "Previous")}
                  </button>
                  {current} / {pages}
                  <button
                    disabled={current === pages}
                    onClick={() => navigate(href({ page: current + 1 }))}
                  >
                    {t("다음", "Next")}
                  </button>
                </div>
              )}
            </>
          ) : (
            <div className={styles.empty}>
              <FiBarChart2 size={28} aria-hidden="true" />
              {log
                ? t(
                    "해당 기간과 카테고리에 판매 내역이 없습니다.",
                    "No matching sales.",
                  )
                : t(
                    "해당 조건에 맞는 상품이 없습니다.",
                    "No matching products.",
                  )}
              {page > 1 && (
                <Link href={href({})}>
                  {t("첫 페이지로 이동", "Go to first page")}
                </Link>
              )}
            </div>
          )}
        </>
      )}
    </main>
  );
}

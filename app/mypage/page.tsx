import { visibleCategories } from "../catalog";
import { getMember } from "../../lib/auth/member";
import { readBookmarkIds } from "../../lib/bookmark-ids";
import { listSellerProducts } from "../../lib/catalog";
import ProductCollection, { Bookmarks } from "./product-collection";
import SalesReport from "../seller/sales-report";
import Dashboard from "../seller/dashboard";
import Account from "./account";
export const metadata = { title: "마이페이지 | Café Recipe" };
export default async function Page({
  searchParams,
}: {
  searchParams: Promise<{
    tab?: string;
    view?: string;
    section?: string;
    period?: string;
    category?: string;
    page?: string;
  }>;
}) {
  const { db, user } = await getMember();
  if (!user) return null;
  const { tab, view, ...query } = await searchParams;
  const log = query.section === "log";
  const category = visibleCategories.find((c) => c === query.category) ?? "";
  const period = /^\d{4}-(0[1-9]|1[0-2])$/.test(query.period ?? "")
    ? (query.period ?? "")
    : "";
  const page = Math.min(
    1000000,
    Math.max(1, parseInt(query.page ?? "", 10) || 1),
  );
  const [settings, withdrawal] = await Promise.all([
    db
      .from("member_settings")
      .select("nickname,avatar,bank,account_number,account_holder")
      .eq("user_id", user.id)
      .maybeSingle(),
    db
      .from("member_withdrawal_requests")
      .select("user_id")
      .eq("user_id", user.id)
      .maybeSingle(),
  ]);
  if (settings.error || withdrawal.error)
    throw new Error("Could not load account settings");
  const { data: seller, error } = await db
    .from("seller_applications")
    .select(
      "status,user_id,seller_type,company_name,representative,business_number",
    )
    .eq("user_id", user.id)
    .maybeSingle();
  if (error) throw new Error("Could not load seller status");
  const reporting =
    tab === "sales" && view === "report" && seller?.status === "approved";
  const [report, history] = await Promise.all([
    reporting ? db.rpc("seller_sales_report") : null,
    reporting && log
      ? db.rpc("seller_sales_log", {
          period,
          category_filter: category,
          page_number: page,
        })
      : null,
  ]);
  const products =
    !reporting && tab === "sales" && seller?.status === "approved"
      ? await db
          .from("seller_products")
          .select("id,title,category,cover_path,revision")
          .in("category", visibleCategories)
          .is("deleted_at", null)
          .order("created_at", { ascending: false })
      : { data: [], error: null };
  if (products.error) throw new Error("Could not load seller products");
  const purchases =
    tab === "purchases"
      ? await db
          .from("purchased_products")
          .select("id,title,category,cover_path,delisted")
          .order("paid_at", { ascending: false })
      : null;
  if (purchases?.error) throw Error("Could not load purchases");
  const collection =
    tab === "bookmarks"
      ? await Promise.all([
          listSellerProducts("all"),
          readBookmarkIds(db, user.id).catch(() => null),
        ])
      : null;
  return (
    <Account
      tab={tab}
      email={user.email!}
      pendingEmail={user.new_email || ""}
      id={user.id}
      settings={settings.data ?? {}}
      requested={!!withdrawal.data}
    >
      {report ? (
        <SalesReport
          report={report.error || history?.error ? null : report.data}
          log={log}
          entries={history?.data ?? []}
          category={category}
          period={period}
          page={page}
        />
      ) : purchases ? (
        <ProductCollection
          products={purchases.data.map((row) => ({
            id: row.id,
            name: [row.title, row.title] as const,
            group: row.category,
            coverPath: row.cover_path,
            photo:
              row.category === "drink"
                ? "latte"
                : row.category === "bean"
                  ? "beans"
                  : "cake",
            delisted:
              row.delisted ||
              !visibleCategories.some((category) => category === row.category),
          }))}
        />
      ) : collection ? (
        <Bookmarks
          memberId={user.id}
          registered={collection[0]}
          initialIds={collection[1]}
        />
      ) : (
        <Dashboard
          nickname={settings.data?.nickname ?? ""}
          seller={seller}
          products={products.data ?? []}
        />
      )}
    </Account>
  );
}

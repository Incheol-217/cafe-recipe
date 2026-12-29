import type { SupabaseClient } from "@supabase/supabase-js";
import { visibleCategories, type Product } from "../catalog";
import { getMember } from "../../lib/auth/member";
import { readBookmarkIds } from "../../lib/bookmark-ids";
import ProductCollection, { Bookmarks } from "./product-collection";
import SalesReport from "../seller/sales-report";
import Dashboard from "../seller/dashboard";
import Account from "./account";
export const metadata = { title: "마이페이지" };

type CollectionRow = {
  id: string;
  title: string;
  category: Product["group"];
  cover_path: string | null;
  delisted?: boolean;
};

function collectionItem(row: CollectionRow) {
  return {
    id: row.id,
    name: [row.title, row.title] as const,
    group: row.category,
    coverPath: row.cover_path,
    photo: ({ drink: "latte", bean: "beans", dessert: "cake" } as const)[
      row.category
    ],
    delisted:
      row.delisted ||
      !visibleCategories.some((category) => category === row.category),
  };
}

async function readCollection(db: SupabaseClient, memberId: string) {
  const ids = await readBookmarkIds(db, memberId);
  const keys = [...ids];
  const rows: (CollectionRow & { created_at: string })[] = [];
  // Bound both the PostgREST URL length and concurrent requests for large collections.
  const batchSize = 100;
  for (let start = 0; start < keys.length; start += batchSize * 4) {
    const requests = [];
    for (
      let offset = start;
      offset < Math.min(keys.length, start + batchSize * 4);
      offset += batchSize
    ) {
      requests.push(
        db
          .from("product_catalog")
          .select("id,title,category,cover_path,created_at")
          .in("category", visibleCategories)
          .in("id", keys.slice(offset, offset + batchSize)),
      );
    }
    for (const { data, error } of await Promise.all(requests)) {
      if (error) throw error;
      rows.push(...data);
    }
  }
  // PostgREST returns UTC timestamps. Preserve sub-millisecond precision across batches.
  rows.sort((a, b) => {
    if (a.created_at !== b.created_at)
      return a.created_at < b.created_at ? 1 : -1;
    return b.id.localeCompare(a.id);
  });
  return { ids, products: rows.map(collectionItem) };
}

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
  const [{ db, user }, { tab, view, ...query }] = await Promise.all([
    getMember(),
    searchParams,
  ]);
  const log = query.section === "log";
  const category = visibleCategories.find((c) => c === query.category) ?? "";
  const period = /^\d{4}-(0[1-9]|1[0-2])$/.test(query.period ?? "")
    ? (query.period ?? "")
    : "";
  const page = Math.min(
    1000000,
    Math.max(1, parseInt(query.page ?? "", 10) || 1),
  );
  // Unknown tabs render the account information panel, just like the default tab.
  const info = ![
    "sales",
    "bookmarks",
    "purchases",
    "password",
    "withdraw",
  ].includes(tab ?? "");
  const profile = info
    ? db
        .from("member_settings")
        .select("nickname,avatar,bank,account_number,account_holder")
    : tab === "sales"
      ? db.from("member_settings").select("nickname")
      : null;
  const [settings, withdrawal, application, purchases, collection] =
    await Promise.all([
      profile?.eq("user_id", user.id).maybeSingle(),
      tab === "withdraw"
        ? db
            .from("member_withdrawal_requests")
            .select("user_id")
            .eq("user_id", user.id)
            .maybeSingle()
        : null,
      tab === "sales"
        ? db
            .from("seller_applications")
            .select(
              "status,user_id,seller_type,company_name,representative,business_number",
            )
            .eq("user_id", user.id)
            .maybeSingle()
        : null,
      tab === "purchases"
        ? db
            .from("purchased_products")
            .select("id,title,category,cover_path,delisted")
            .order("paid_at", { ascending: false })
        : null,
      tab === "bookmarks"
        ? readCollection(db, user.id).catch(() => null)
        : null,
    ]);
  if (settings?.error || withdrawal?.error)
    throw new Error("Could not load account settings");
  if (purchases?.error) throw Error("Could not load purchases");
  if (application?.error) throw new Error("Could not load seller status");
  const seller = application?.data ?? null;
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
  return (
    <Account
      tab={tab}
      email={user.email!}
      pendingEmail={user.new_email || ""}
      id={user.id}
      settings={settings?.data ?? {}}
      requested={!!withdrawal?.data}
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
        <ProductCollection products={purchases.data.map(collectionItem)} />
      ) : tab === "bookmarks" ? (
        <Bookmarks
          memberId={user.id}
          registered={collection?.products ?? []}
          initialIds={collection?.ids ?? null}
        />
      ) : tab === "sales" ? (
        <Dashboard
          nickname={settings?.data?.nickname ?? ""}
          seller={seller}
          products={products.data ?? []}
        />
      ) : null}
    </Account>
  );
}

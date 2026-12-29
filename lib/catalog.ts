import "server-only";
import { cacheLife, cacheTag, io } from "next/cache";
import { cache } from "react";
import { authUrl, publicKey } from "./auth/config";
import {
  visibleCategories,
  type Group,
  type SellerProduct,
} from "../app/catalog";

type CatalogRow = {
  id: string;
  title: string;
  seller_name: string;
  seller_avatar?: string | null;
  category: SellerProduct["group"];
  price: number;
  cover_path: string | null;
  hashtags?: string[];
  gallery_paths?: string[];
  description?: string;
};

const categoryPhoto = {
  drink: "latte",
  bean: "beans",
  dessert: "cake",
} as const;
const columns = "id,title,seller_name,category,price,cover_path";

function product(r: CatalogRow): SellerProduct {
  return {
    id: r.id,
    name: [r.title, r.title],
    seller: r.seller_name,
    sellerAvatar: r.seller_avatar,
    group: r.category,
    photo: categoryPhoto[r.category],
    price: r.price,
    coverPath: r.cover_path,
    hashtags: r.hashtags ?? [],
    galleryPaths: r.gallery_paths ?? [],
    ...(r.description !== undefined ? { description: r.description } : {}),
  };
}

export const pageSize = 20;

async function readPage(group: Group, page: number) {
  "use cache";
  // Only public card data is shared. The home shelves reuse the first pages.
  cacheLife({ stale: 0, revalidate: 15, expire: 60 });
  cacheTag("catalog");
  const query = new URLSearchParams({
    select: columns,
    order: "created_at.desc,id.desc",
    category:
      group === "all"
        ? "in.(" + visibleCategories.join(",") + ")"
        : "eq." + group,
    limit: String(pageSize),
    offset: String((page - 1) * pageSize),
  });
  const res = await fetch(authUrl + "/rest/v1/product_catalog?" + query, {
    headers: { apikey: publicKey, Prefer: "count=exact" },
  });
  // PostgREST returns 416 if a listing on the last page was just removed.
  if (res.status === 416 && page > 1) return null;
  if (!res.ok) throw new Error("Could not load the public product catalog");
  const rows: CatalogRow[] = await res.json();
  const total = Number(res.headers.get("content-range")?.split("/")[1]);
  if (!Number.isSafeInteger(total) || total < 0)
    throw new Error("Invalid catalog count");
  if (!rows.length && page > 1) return null;
  return { products: rows.map(product), total, page };
}

export async function getCatalogPage(group: Group, page = 1) {
  await io();
  if (group !== "all" && !visibleCategories.some((c) => c === group))
    return { products: [], total: 0, page: 1 };
  const result = await readPage(group, page);
  if (result) return result;
  // An obsolete page URL should show available products, not an empty store.
  return (await readPage(group, 1))!;
}

// Keep prices and delisting fresh on detail views, deduplicating metadata and
// the page body only within this request.
export const getSellerProduct = cache(async (category: string, id: string) => {
  if (
    !visibleCategories.some((value) => value === category) ||
    !/^[0-9a-f]{8}(?:-[0-9a-f]{4}){3}-[0-9a-f]{12}$/i.test(id)
  )
    return null;
  await io();
  const query = new URLSearchParams({
    select: columns + ",description,hashtags,gallery_paths,seller_avatar",
    category: "eq." + category,
    id: "eq." + id,
    limit: "1",
  });
  const res = await fetch(authUrl + "/rest/v1/product_catalog?" + query, {
    headers: { apikey: publicKey },
    cache: "no-store",
  });
  if (!res.ok) throw new Error("Could not load the public product catalog");
  const rows: CatalogRow[] = await res.json();
  return rows[0] ? product(rows[0]) : null;
});

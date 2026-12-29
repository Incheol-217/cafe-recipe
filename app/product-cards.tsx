import Link from "next/link";
import Image from "next/image";
import { mediaUrl } from "./product-media";
import { productHref, type Product } from "./catalog";
import { Localized, LocalizedPrice } from "./localized";
import ProductRating from "./product-rating";
export function ProductCards({ products }: { products: readonly Product[] }) {
  if (!products.length)
    return (
      <p className="py-8 text-center text-sm text-[var(--muted)]">
        <Localized
          text={["등록된 상품이 없습니다.", "No products available."]}
        />
      </p>
    );
  return (
    <div className="cards">
      {products.map((p) => (
        <Link className="card" key={productHref(p)} href={productHref(p)}>
          <span className="thumb">
            <Image
              unoptimized={!!p.coverPath}
              src={
                p.coverPath
                  ? mediaUrl(p.coverPath)
                  : "/photos/" + p.photo + ".jpg"
              }
              alt=""
              fill
              sizes="(max-width: 680px) 45vw, (max-width: 1200px) 30vw, 350px"
            />
          </span>
          <small>{p.seller}</small>
          <strong>
            {p.name[0] === p.name[1] ? p.name[0] : <Localized text={p.name} />}
          </strong>
          <span className="card-price">
            <b>
              <LocalizedPrice amount={p.price.toLocaleString("ko-KR")} />
            </b>
            <ProductRating product={p} compact />
          </span>
        </Link>
      ))}
    </div>
  );
}

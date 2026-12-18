"use client";

import { useMemo, useState } from "react";
import Link from "next/link";
import type { Category, Product } from "@/lib/types";
import { useCart } from "@/lib/cart";
import { formatINR, parsePrice } from "@/lib/price";
import { orderLink, waLink, type OrderLine } from "@/lib/wa";
import { Icon } from "@/components/Icon";
import { ProductTile } from "@/components/ProductTile";
import styles from "./ProductWall.module.css";
import tileStyles from "./ProductTile.module.css";

type Sort = "shelf" | "low" | "high";

/**
 * Image-first product wall: every product is a large photo tile with its own
 * Add to cart button. The tray at the bottom shows what is in the cart and
 * sends it to the shop as one WhatsApp order.
 */
export function ProductWall({
  products,
  categories,
  whatsapp,
  initialCategory = "all",
  showCategoryChips = true,
}: {
  products: Product[];
  categories: Category[];
  whatsapp: string;
  initialCategory?: string;
  showCategoryChips?: boolean;
}) {
  const cart = useCart();
  const [cat, setCat] = useState(initialCategory);
  const [query, setQuery] = useState("");
  const [sort, setSort] = useState<Sort>("shelf");

  const qtyById = useMemo(
    () => new Map((cart ?? []).map((l) => [l.id, l.qty])),
    [cart],
  );

  const visibleCats = categories.filter((c) => c.productCount > 0);

  const shown = useMemo(() => {
    const q = query.trim().toLowerCase();
    const list = products.filter((p) => {
      if (cat !== "all" && p.categoryId !== cat) return false;
      if (!q) return true;
      return `${p.name} ${p.brand} ${p.specs.join(" ")}`.toLowerCase().includes(q);
    });
    if (sort === "shelf") return list;
    const price = (p: Product) => parsePrice(p.price) || Infinity;
    return [...list].sort((a, b) =>
      sort === "low" ? price(a) - price(b) : price(b) - price(a),
    );
  }, [products, cat, query, sort]);

  const lines: OrderLine[] = useMemo(() => {
    const byId = new Map(products.map((p) => [p.id, p]));
    return (cart ?? []).flatMap((l) => {
      const product = byId.get(l.id);
      return product ? [{ product, qty: l.qty }] : [];
    });
  }, [cart, products]);

  const units = lines.reduce((n, l) => n + l.qty, 0);
  const allPriced = lines.every((l) => parsePrice(l.product.price) > 0);
  const total = lines.reduce((s, l) => s + parsePrice(l.product.price) * l.qty, 0);

  return (
    <div className={styles.wall}>
      <div className={styles.bar}>
        <div className={`wrap ${styles.barRow}`}>
          {showCategoryChips && visibleCats.length > 1 && (
            <div className={styles.chips} role="group" aria-label="Show category">
              <button
                type="button"
                className={styles.chip}
                aria-pressed={cat === "all"}
                onClick={() => setCat("all")}
              >
                Everything <span>{products.length}</span>
              </button>
              {visibleCats.map((c) => (
                <button
                  key={c.id}
                  type="button"
                  className={styles.chip}
                  aria-pressed={cat === c.id}
                  onClick={() => setCat(c.id)}
                >
                  {c.name} <span>{c.productCount}</span>
                </button>
              ))}
            </div>
          )}
          <div className={styles.tools}>
            <label className={styles.find}>
              <Icon name="search" size={16} />
              <input
                type="search"
                placeholder="Find on this wall"
                value={query}
                onChange={(e) => setQuery(e.target.value)}
                aria-label="Find a product by name or brand"
              />
            </label>
            <select
              className={styles.sort}
              value={sort}
              onChange={(e) => setSort(e.target.value as Sort)}
              aria-label="Sort products"
            >
              <option value="shelf">Shop order</option>
              <option value="low">Price: low to high</option>
              <option value="high">Price: high to low</option>
            </select>
          </div>
        </div>
      </div>

      <div className="wrap">
        <p className={styles.hint}>
          Add what you need to the cart, then send the whole list to us on WhatsApp.
        </p>

        {shown.length === 0 ? (
          <div className={styles.empty}>
            <p>Nothing here matches “{query}”.</p>
            <button type="button" className="btn ghost" onClick={() => { setQuery(""); setCat("all"); }}>
              Show everything
            </button>
            <a className="btn wa" href={waLink(whatsapp, `Hi Wireless India, do you have ${query.trim() || "this"}?`)} target="_blank" rel="noopener">
              <Icon name="whatsapp" size={14} /> Ask us for it
            </a>
          </div>
        ) : (
          <ul className={tileStyles.grid}>
            {shown.map((p, i) => (
              <ProductTile
                key={p.id}
                product={p}
                qty={cart === null ? null : (qtyById.get(p.id) ?? 0)}
                eager={i < 8}
                source="product_wall"
              />
            ))}
          </ul>
        )}
      </div>

      {lines.length > 0 && (
        <aside className={styles.tray} aria-label="Your cart">
          <div className={`wrap ${styles.trayRow}`}>
            <ul className={styles.thumbs}>
              {lines.slice(-6).map(({ product, qty }) => (
                <li key={product.id}>
                  <img src={product.images[0]} alt={product.name} />
                  {qty > 1 && <span>{qty}</span>}
                </li>
              ))}
            </ul>
            <div className={styles.sum}>
              <b>
                {units} {units === 1 ? "item" : "items"}
              </b>
              {allPriced && <span>{formatINR(total)}</span>}
            </div>
            <Link href="/cart" className={styles.review}>
              Review
            </Link>
            <a
              className={styles.send}
              href={orderLink(whatsapp, lines)}
              target="_blank"
              rel="noopener"
              data-track="wall_send_order"
            >
              <Icon name="whatsapp" size={18} />
              Send on WhatsApp
            </a>
          </div>
        </aside>
      )}
    </div>
  );
}


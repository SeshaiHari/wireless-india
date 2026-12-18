"use client";

import Link from "next/link";
import type { Product } from "@/lib/types";
import { addToCart, setCartQty, useCart } from "@/lib/cart";
import { track } from "@/lib/analytics";
import { Icon } from "@/components/Icon";
import { FavouriteButton } from "@/components/FavouriteButton";
import styles from "./ProductTile.module.css";

/**
 * One product on the pegboard: a large photo (opens the product page), a
 * yellow price sticker, and a dedicated Add to cart button that turns into a
 * quantity stepper once the product is in the cart.
 *
 * `qty` comes from the parent's useCart() so a whole grid shares one store
 * subscription; pass null while the cart is still unknown (server render).
 */
export function ProductTile({
  product: p,
  qty,
  eager = false,
  source = "product_tile",
}: {
  product: Product;
  qty: number | null;
  eager?: boolean;
  source?: string;
}) {
  const inCart = (qty ?? 0) > 0;

  const add = () => {
    addToCart(p.id, 1);
    track("add_to_cart", {
      product: p.name,
      qty: 1,
      source,
      page: window.location.pathname,
    });
  };

  return (
    <li className={styles.tile} data-picked={inCart || undefined}>
      <Link href={`/product/${p.id}`} className={styles.photo} aria-label={`${p.name}, ${p.price}`}>
        <img src={p.images[0]} alt="" loading={eager ? "eager" : "lazy"} />
        {!p.inStock && <span className={styles.oos}>Out of stock</span>}
        {p.tag && p.inStock && <span className={styles.flag}>{p.tag}</span>}
        <span className={`sticker ${styles.sticker}`}>
          {p.price}
          {p.was && <s>{p.was}</s>}
        </span>
      </Link>
      <FavouriteButton productId={p.id} className={styles.heart} />

      <div className={styles.meta}>
        <Link href={`/product/${p.id}`} className={styles.name}>
          {p.name}
        </Link>
        <span className={styles.brand}>{p.brand}</span>
      </div>

      <div className={styles.action}>
        {inCart ? (
          <div className={styles.qty} role="group" aria-label={`Quantity of ${p.name} in cart`}>
            <button
              type="button"
              onClick={() => setCartQty(p.id, (qty ?? 1) - 1)}
              aria-label={qty === 1 ? `Remove ${p.name} from cart` : "One less"}
            >
              −
            </button>
            <output aria-live="polite">
              {qty} in cart
            </output>
            <button type="button" onClick={() => setCartQty(p.id, (qty ?? 0) + 1)} aria-label="One more">
              +
            </button>
          </div>
        ) : (
          <button type="button" className={styles.add} onClick={add} disabled={qty === null}>
            <Icon name="bag" size={16} />
            Add to cart
          </button>
        )}
      </div>
    </li>
  );
}

/** A grid of tiles for pages that don't need the wall's filters. */
export function ProductTileGrid({
  products,
  source,
  className,
}: {
  products: Product[];
  source?: string;
  className?: string;
}) {
  const cart = useCart();
  const qtyById = new Map((cart ?? []).map((l) => [l.id, l.qty]));
  return (
    <ul className={`${styles.grid} ${className ?? ""}`}>
      {products.map((p, i) => (
        <ProductTile
          key={p.id}
          product={p}
          qty={cart === null ? null : (qtyById.get(p.id) ?? 0)}
          eager={i < 4}
          source={source}
        />
      ))}
    </ul>
  );
}

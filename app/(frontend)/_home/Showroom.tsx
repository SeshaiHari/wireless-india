"use client";

import { useMemo, useState } from "react";
import Link from "next/link";
import type { Category, Product, ShopSettings } from "@/lib/types";
import { addToCart, setCartQty, useCart } from "@/lib/cart";
import { discountPct, formatINR, parsePrice } from "@/lib/price";
import { orderLink, telHref, waLink, type OrderLine } from "@/lib/wa";
import { track } from "@/lib/analytics";
import styles from "./showroom.module.css";

// Each category gets its own soft stage colour, so the gallery reads by
// category at a glance. Cycled in category order.
const STAGES = [
  "#dcebff", // sky
  "#ffe4d6", // peach
  "#d9f5e6", // mint
  "#fff1c2", // butter
  "#ece3ff", // lilac
  "#e2f4f7", // ice
  "#ffe0e6", // rose
  "#e4ecdd", // sage
  "#efe9df", // sand
  "#e6e8ee", // steel
];

export function Showroom({
  shop,
  categories,
  products,
}: {
  shop: ShopSettings;
  categories: Category[];
  products: Product[];
}) {
  const cart = useCart();
  const [active, setActive] = useState("all");
  const [query, setQuery] = useState("");

  const visibleCats = useMemo(() => categories.filter((c) => c.productCount > 0), [categories]);
  const catById = useMemo(() => new Map(categories.map((c, i) => [c.id, { ...c, stage: STAGES[i % STAGES.length] }])), [categories]);

  const q = query.trim().toLowerCase();
  const shown = useMemo(() => {
    const list = products.filter((p) => {
      if (q) {
        const hay = [p.name, p.brand, p.sku, catById.get(p.categoryId)?.name ?? "", ...p.specs].join(" ").toLowerCase();
        return hay.includes(q);
      }
      return active === "all" || p.categoryId === active;
    });
    return list;
  }, [products, q, active, catById]);

  const qtyById = useMemo(() => new Map((cart ?? []).map((l) => [l.id, l.qty])), [cart]);
  const lines: OrderLine[] = useMemo(() => {
    const byId = new Map(products.map((p) => [p.id, p]));
    return (cart ?? []).flatMap((l) => {
      const product = byId.get(l.id);
      return product ? [{ product, qty: l.qty }] : [];
    });
  }, [cart, products]);
  const units = lines.reduce((n, l) => n + l.qty, 0);
  const allPriced = lines.every((l) => parsePrice(l.product.price) > 0);
  const total = lines.reduce((s, l) => s + (parsePrice(l.product.price) || 0) * l.qty, 0);

  const add = (p: Product) => {
    addToCart(p.id, 1);
    track("add_to_cart", { product: p.name, qty: 1, source: "home_showroom", page: "/" });
  };

  const keepAside = (p: Product) =>
    waLink(
      shop.whatsapp,
      `Hi Wireless India, please keep the ${p.name} (${p.price}) aside for me. I'll come to the shop to see it.`,
    );

  const pick = (id: string) => {
    setActive(id);
    setQuery("");
  };

  return (
    <div className={styles.page}>
      <header className={styles.head}>
        <div className={styles.headRow}>
          <Link href="/" className={styles.logo}>
            {shop.name}
          </Link>
          <label className={styles.search}>
            <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" aria-hidden="true">
              <circle cx="11" cy="11" r="7" />
              <path d="M20 20l-4-4" />
            </svg>
            <span className={styles.srOnly}>Search products</span>
            <input type="search" value={query} onChange={(e) => setQuery(e.target.value)} placeholder="Search products or part numbers" />
          </label>
          <Link href="/cart" className={styles.bag} aria-label={`Bag, ${units} ${units === 1 ? "item" : "items"}`}>
            Bag
            <span className={styles.bagCount}>{units}</span>
          </Link>
        </div>
        <nav aria-label="Categories" className={styles.tabs}>
          <Tab label="All" count={products.length} on={active === "all" && !q} onClick={() => pick("all")} />
          {visibleCats.map((c) => (
            <Tab key={c.id} label={c.name} count={c.productCount} on={active === c.id && !q} onClick={() => pick(c.id)} />
          ))}
        </nav>
      </header>

      <main id="main" className={styles.main}>
        <div className={styles.intro}>
          <h1>
            {q
              ? shown.length
                ? `${shown.length} ${shown.length === 1 ? "match" : "matches"} for “${query.trim()}”`
                : `Nothing matches “${query.trim()}”`
              : active === "all"
                ? `All ${products.length} products in our Theni shop`
                : catById.get(active)?.name}
          </h1>
          <p>
            Tap Add on what you like, then order everything on WhatsApp in one message. Pay when you collect at the shop.
          </p>
        </div>

        {q && shown.length === 0 && (
          <a className={styles.askEmpty} href={waLink(shop.whatsapp, `Hi Wireless India, do you have ${query.trim()}?`)} target="_blank" rel="noopener" data-track="home_search_empty">
            Ask us on WhatsApp if we have it
          </a>
        )}

        <ul className={styles.gallery}>
          {shown.map((p, i) => {
            const cat = catById.get(p.categoryId);
            const pct = discountPct(p.price, p.was);
            const qty = qtyById.get(p.id) ?? 0;
            return (
              <li key={p.id} className={styles.item} style={{ "--stage": cat?.stage ?? STAGES[0] } as React.CSSProperties}>
                <article className={styles.card}>
                  <Link href={`/product/${p.id}`} className={styles.stage} tabIndex={-1} aria-hidden="true">
                    {p.images[0] && <img src={p.images[0]} alt="" loading={i < 12 ? "eager" : "lazy"} />}
                    {pct && <span className={styles.off}>{pct}% off</span>}
                  </Link>
                  <div className={styles.info}>
                    <p className={styles.cat}>{cat?.name}</p>
                    <h2 className={styles.name}>
                      <Link href={`/product/${p.id}`}>{p.name}</Link>
                    </h2>
                    <p className={styles.price}>
                      <strong>{p.price}</strong>
                      {p.was && <s>{p.was}</s>}
                    </p>
                    <div className={styles.actions} data-track="home_showroom">
                      {qty === 0 ? (
                        <button type="button" className={styles.add} onClick={() => add(p)} aria-label={`Add ${p.name} to bag`}>
                          Add
                        </button>
                      ) : (
                        <div className={styles.qty} role="group" aria-label={`${p.name} in bag`}>
                          <button type="button" onClick={() => setCartQty(p.id, qty - 1)} aria-label={`One less ${p.name}`}>
                            −
                          </button>
                          <span aria-live="polite">{qty}</span>
                          <button type="button" onClick={() => add(p)} aria-label={`One more ${p.name}`}>
                            +
                          </button>
                        </div>
                      )}
                      <a
                        href={keepAside(p)}
                        target="_blank"
                        rel="noopener"
                        className={styles.aside}
                        aria-label={`Ask the shop to keep ${p.name} aside`}
                        title="Keep it aside at the shop"
                        data-track-kind="keep_aside"
                        data-track-product={p.name}
                      >
                        <svg className={styles.asideIcon} width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" aria-hidden="true">
                          <path d="M4 20l1.3-4A8 8 0 1 1 8 18.7z" />
                        </svg>
                        <span className={styles.asideText}>Keep aside</span>
                      </a>
                    </div>
                  </div>
                </article>
              </li>
            );
          })}
        </ul>
      </main>

      <footer className={styles.visit}>
        <div className={styles.visitInner}>
          <h2>Come and see it in the shop.</h2>
          <div className={styles.visitCols}>
            <p>
              <strong>{shop.address}</strong>
              <br />
              {shop.hours}
            </p>
            <div className={styles.visitLinks} data-track="home_footer">
              <Link href="/contact">Directions</Link>
              <a href={telHref(shop.phone)}>Call {shop.phone}</a>
              <a href={waLink(shop.whatsapp)} target="_blank" rel="noopener">
                WhatsApp us
              </a>
            </div>
          </div>
        </div>
      </footer>

      {units > 0 && (
        <div className={styles.checkout} data-track="home_checkout">
          <div className={styles.checkoutRow}>
            <Link href="/cart" className={styles.checkoutSum}>
              <span>{units === 1 ? "1 item in your bag" : `${units} items in your bag`}</span>
              <strong>{allPriced ? formatINR(total) : `${formatINR(total)} + to confirm`}</strong>
            </Link>
            <a
              href={orderLink(shop.whatsapp, lines)}
              target="_blank"
              rel="noopener"
              className={styles.checkoutBtn}
              data-track-kind="order"
              data-track-items={lines.length}
              data-track-units={units}
              data-track-value={allPriced ? total : undefined}
            >
              Order on WhatsApp
            </a>
          </div>
        </div>
      )}
    </div>
  );
}

function Tab({ label, count, on, onClick }: { label: string; count: number; on: boolean; onClick: () => void }) {
  return (
    <button type="button" className={`${styles.tab} ${on ? styles.tabOn : ""}`} aria-pressed={on} onClick={onClick}>
      {label}
      <span>{count}</span>
    </button>
  );
}

"use client";

import { useMemo, useState } from "react";
import Link from "next/link";
import type { Category, Product, ShopSettings } from "@/lib/types";
import { addToCart, cartUnitCount, useCart } from "@/lib/cart";
import { discountPct, parsePrice } from "@/lib/price";
import { telHref, waLink } from "@/lib/wa";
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

/** How many products get a big tile in the gallery. */
const BIG_TILES = 4;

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
  const [justAdded, setJustAdded] = useState<string | null>(null);

  const visibleCats = useMemo(() => categories.filter((c) => c.productCount > 0), [categories]);
  const catById = useMemo(() => new Map(categories.map((c, i) => [c.id, { ...c, stage: STAGES[i % STAGES.length] }])), [categories]);

  // The dearest featured products get the big tiles.
  const bigIds = useMemo(
    () =>
      new Set(
        products
          .filter((p) => p.featured)
          .sort((a, b) => parsePrice(b.price) - parsePrice(a.price))
          .slice(0, BIG_TILES)
          .map((p) => p.id),
      ),
    [products],
  );

  const q = query.trim().toLowerCase();
  const shown = useMemo(() => {
    const list = products.filter((p) => {
      if (q) {
        const hay = [p.name, p.brand, p.sku, catById.get(p.categoryId)?.name ?? "", ...p.specs].join(" ").toLowerCase();
        return hay.includes(q);
      }
      return active === "all" || p.categoryId === active;
    });
    // In "All", each big tile is followed by four small ones, so every
    // screen mixes one hero product with a block of others.
    if (active === "all" && !q) {
      const bigs = list.filter((p) => bigIds.has(p.id));
      const smalls = list.filter((p) => !bigIds.has(p.id));
      const out: Product[] = [];
      bigs.forEach((b, i) => out.push(b, ...smalls.slice(i * 4, i * 4 + 4)));
      return out.concat(smalls.slice(bigs.length * 4));
    }
    return list;
  }, [products, q, active, catById, bigIds]);

  const bigOrder = new Map(shown.filter((p) => bigIds.has(p.id)).map((p, i) => [p.id, i]));
  const units = cart ? cartUnitCount(cart) : 0;

  const add = (p: Product) => {
    addToCart(p.id, 1);
    track("add_to_cart", { product: p.name, qty: 1, source: "home_showroom", page: "/" });
    setJustAdded(p.id);
    window.setTimeout(() => setJustAdded((id) => (id === p.id ? null : id)), 1400);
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
    <div className={`${styles.page} showroom-page`}>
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
                ? `Everything in our Theni shop, ${products.length} products`
                : catById.get(active)?.name}
          </h1>
          <p>
            Pick what you like. Add it to your bag and order on WhatsApp, or ask us to keep it aside and come and see it.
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
            const big = active === "all" && !q && bigIds.has(p.id);
            // alternate big tiles left and right for a zig-zag rhythm
            const right = big && (bigOrder.get(p.id) ?? 0) % 2 === 1;
            const pct = discountPct(p.price, p.was);
            const added = justAdded === p.id;
            return (
              <li key={p.id} className={`${styles.item} ${big ? styles.big : ""} ${right ? styles.right : ""}`} style={{ "--stage": cat?.stage ?? STAGES[0] } as React.CSSProperties}>
                <article className={styles.card}>
                  <div className={styles.cardTop}>
                    <span>{cat?.name}</span>
                    <span className={styles.position} aria-hidden="true">
                      {i + 1} of {shown.length}
                    </span>
                  </div>
                  <Link href={`/product/${p.id}`} className={styles.stage} tabIndex={-1} aria-hidden="true">
                    {p.images[0] && <img src={p.images[0]} alt="" loading={i < 4 ? "eager" : "lazy"} />}
                  </Link>
                  <div className={styles.info}>
                    <div className={styles.text}>
                      <h2 className={styles.name}>
                        <Link href={`/product/${p.id}`}>{p.name}</Link>
                      </h2>
                      <p className={styles.price}>
                        <strong>{p.price}</strong>
                        {p.was && <s>{p.was}</s>}
                        {pct && <span className={styles.off}>{pct}% off</span>}
                      </p>
                    </div>
                    <div className={styles.actions} data-track="home_showroom">
                      <button type="button" className={styles.add} onClick={() => add(p)} aria-label={`Add ${p.name} to bag`}>
                        {added ? "Added" : "Add to bag"}
                      </button>
                      <a
                        href={keepAside(p)}
                        target="_blank"
                        rel="noopener"
                        className={styles.aside}
                        data-track-kind="keep_aside"
                        data-track-product={p.name}
                      >
                        Keep it aside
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

"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import Link from "next/link";
import type { Category, Product, ShopSettings } from "@/lib/types";
import { addToCart, setCartQty, useCart } from "@/lib/cart";
import { formatINR, parsePrice } from "@/lib/price";
import { orderLink, telHref, waLink, type OrderLine } from "@/lib/wa";
import { track } from "@/lib/analytics";
import styles from "./shopFloor.module.css";

/** A short line under a category's name, picked by keyword. Empty when none fits. */
function categoryNote(name: string): string {
  const n = name.toLowerCase();
  if (n.includes("sound bar")) return "Come and listen before you buy";
  if (n.includes("speaker")) return "Try them at the counter";
  if (n.includes("multimeter")) return "For technicians and students";
  if (n.includes("ic") && n.includes("fet")) return "Ask for any part number";
  if (n.includes("cctv")) return "For CCTV installers";
  return "";
}

/** Audio categories get a "playing in the shop" note on each product. */
const isAudio = (name: string) => /sound|speaker|audio/i.test(name);

type Cell =
  | { kind: "label"; category: Category; count: number }
  | { kind: "product"; product: Product; wide: boolean; audio: boolean; fillPhone?: boolean }
  | { kind: "ask" };

export function ShopFloor({
  shop,
  categories,
  products,
}: {
  shop: ShopSettings;
  categories: Category[];
  products: Product[];
}) {
  const cart = useCart();
  const [active, setActive] = useState<string>("all");
  const [query, setQuery] = useState("");
  const [counterOpen, setCounterOpen] = useState(false);
  const dialogRef = useRef<HTMLDialogElement>(null);

  // Open/close the "show at the counter" view as a real modal dialog.
  useEffect(() => {
    const d = dialogRef.current;
    if (!d) return;
    if (counterOpen && !d.open) d.showModal();
    if (!counterOpen && d.open) d.close();
  }, [counterOpen]);

  const qtyById = useMemo(() => new Map((cart ?? []).map((l) => [l.id, l.qty])), [cart]);

  // The single widest tile: the dearest featured audio product, if any.
  const flagshipId = useMemo(() => {
    const audioCats = new Set(categories.filter((c) => isAudio(c.name)).map((c) => c.id));
    const pool = products.filter((p) => p.featured && audioCats.has(p.categoryId));
    return pool.sort((a, b) => parsePrice(b.price) - parsePrice(a.price))[0]?.id ?? null;
  }, [categories, products]);

  const q = query.trim().toLowerCase();
  const cells: Cell[] = useMemo(() => {
    const catName = new Map(categories.map((c) => [c.id, c.name]));
    if (q) {
      return products
        .filter((p) =>
          [p.name, p.brand, p.sku, catName.get(p.categoryId) ?? "", ...p.specs]
            .join(" ")
            .toLowerCase()
            .includes(q),
        )
        .map((p) => ({
          kind: "product" as const,
          product: p,
          wide: false,
          audio: isAudio(catName.get(p.categoryId) ?? ""),
        }));
    }
    const out: Cell[] = [];
    for (const c of categories) {
      if (active !== "all" && c.id !== active) continue;
      const items = products
        .filter((p) => p.categoryId === c.id)
        // the wide flagship tile sits right after the label, so the row stays full
        .sort((a, b) => Number(b.id === flagshipId) - Number(a.id === flagshipId));
      if (!items.length) continue;
      out.push({ kind: "label", category: c, count: items.length });
      // On phones (2 columns) a category with an odd number of small tiles
      // would leave a hole, so its last tile takes the whole row.
      const singles = items.filter((p) => p.id !== flagshipId).length;
      items.forEach((p, i) => {
        out.push({
          kind: "product",
          product: p,
          wide: p.id === flagshipId,
          audio: isAudio(c.name),
          fillPhone: singles % 2 === 1 && i === items.length - 1,
        });
      });
    }
    if (active === "all") out.push({ kind: "ask" });
    return out;
  }, [q, active, categories, products, flagshipId]);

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
  const totalText = allPriced ? formatINR(total) : `${formatINR(total)} + items to confirm`;
  const itemsText = units === 1 ? "1 item" : `${units} items`;
  const sendHref = lines.length ? orderLink(shop.whatsapp, lines) : waLink(shop.whatsapp);

  const add = (p: Product) => {
    addToCart(p.id, 1);
    track("add_to_cart", { product: p.name, qty: 1, source: "home_cabinet", page: "/" });
  };

  const sendProps = {
    href: sendHref,
    target: "_blank",
    rel: "noopener",
    "data-track-kind": lines.length ? "order" : "chat",
    "data-track-items": lines.length || undefined,
    "data-track-units": units || undefined,
    "data-track-value": allPriced && total ? total : undefined,
  };

  const slipLines = (big: boolean) =>
    lines.length === 0 ? (
      <p className={`${styles.hand} ${styles.slipEmpty}`}>Nothing yet. Tap Add on anything you want.</p>
    ) : (
      <ul className={styles.slipList}>
        {lines.map(({ product, qty }) => {
          const unit = parsePrice(product.price);
          return (
            <li key={product.id} className={styles.slipLine}>
              <span className={styles.slipName}>
                {qty} × {product.name}
              </span>
              <span className={styles.slipAmt}>{unit > 0 ? formatINR(unit * qty) : "to confirm"}</span>
              {!big && (
                <button
                  type="button"
                  className={styles.slipRemove}
                  onClick={() => setCartQty(product.id, 0)}
                  aria-label={`Remove ${product.name} from estimate`}
                >
                  ×
                </button>
              )}
            </li>
          );
        })}
      </ul>
    );

  return (
    <div className={styles.page}>
      <header className={styles.top}>
        <div className={styles.topRow}>
          <Link href="/" className={styles.wordmark}>
            {shop.name}
          </Link>
          <label className={styles.search}>
            <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" aria-hidden="true">
              <circle cx="11" cy="11" r="7" />
              <path d="M20 20l-4-4" />
            </svg>
            <span className={styles.srOnly}>Search the shop</span>
            <input
              type="search"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="Search by name or part number, like HCF4011"
            />
          </label>
          <p className={styles.visit}>
            <span>{shop.hours}</span>
            <Link href="/contact">{shop.address}</Link>
          </p>
          <a href={telHref(shop.phone)} className={styles.phone} data-track="home_header">
            {shop.phone}
          </a>
        </div>
      </header>

      <div className={styles.floor} id="main">
        <nav aria-label="Categories" className={styles.index}>
          <IndexButton label="Everything" count={products.length} on={active === "all" && !q} onClick={() => { setActive("all"); setQuery(""); }} />
          {categories
            .filter((c) => c.productCount > 0)
            .map((c) => (
              <IndexButton
                key={c.id}
                label={c.name}
                count={c.productCount}
                on={active === c.id && !q}
                onClick={() => {
                  setActive(c.id);
                  setQuery("");
                }}
              />
            ))}
        </nav>

        <main className={styles.shelves}>
          <h1 className={styles.intro}>
            Everything in the shop, with today&apos;s price.{" "}
            <span>Add what you need to your estimate, then send it to us on WhatsApp or show it at the counter.</span>
          </h1>

          {q && (
            <p className={styles.results} aria-live="polite">
              {cells.length === 0
                ? `Nothing matches “${query.trim()}”. Ask us on WhatsApp, it may still be on the shelf.`
                : `${cells.length} ${cells.length === 1 ? "match" : "matches"} for “${query.trim()}”`}
            </p>
          )}

          <div className={`${styles.cabinet} ${q ? styles.loose : ""}`}>
            {cells.map((cell) => {
              if (cell.kind === "label") {
                const note = categoryNote(cell.category.name);
                return (
                  <section key={`l-${cell.category.id}`} className={styles.label}>
                    <h2>
                      <Link href={`/category/${cell.category.id}`}>{cell.category.name}</Link>
                    </h2>
                    <p>
                      <span className={styles.labelCount}>{cell.count === 1 ? "1 item" : `${cell.count} items`}</span>
                      {note && <span className={styles.labelNote}>{note}</span>}
                    </p>
                  </section>
                );
              }
              if (cell.kind === "ask") {
                return (
                  <section key="ask" className={styles.ask} data-track="home_ask">
                    <h2 className={styles.hand}>Can&apos;t find a part?</h2>
                    <p>Send us the part number or a photo. Many parts are in the shop before they are listed here.</p>
                    <a href={waLink(shop.whatsapp, "Hi Wireless India, do you have this part? ")} target="_blank" rel="noopener" className={styles.askBtn}>
                      Ask on WhatsApp
                    </a>
                  </section>
                );
              }
              const { product: p, wide, audio, fillPhone } = cell;
              const qty = qtyById.get(p.id) ?? 0;
              const priced = parsePrice(p.price) > 0;
              return (
                <article key={p.id} className={`${styles.tile} ${wide ? styles.wide : ""} ${fillPhone ? styles.fillPhone : ""}`}>
                  <Link href={`/product/${p.id}`} className={styles.tileImg} tabIndex={-1} aria-hidden="true">
                    {p.images[0] && <img src={p.images[0]} alt="" loading="lazy" />}
                  </Link>
                  <p className={styles.brand}>
                    {p.brand}
                    {audio && <span>, playing in the shop</span>}
                  </p>
                  <h3 className={styles.name}>
                    <Link href={`/product/${p.id}`}>{p.name}</Link>
                  </h3>
                  <div className={styles.buy}>
                    <p className={styles.price}>
                      <span className={priced ? styles.hand : styles.onRequest}>{p.price}</span>
                      {p.was && <s>{p.was}</s>}
                    </p>
                    {qty === 0 ? (
                      <button type="button" className={styles.add} onClick={() => add(p)} aria-label={`Add ${p.name} to estimate`}>
                        Add
                      </button>
                    ) : (
                      <div className={styles.qty} role="group" aria-label={`${p.name} in estimate`}>
                        <button type="button" onClick={() => setCartQty(p.id, qty - 1)} aria-label={`One less ${p.name}`}>
                          −
                        </button>
                        <span aria-live="polite">{qty}</span>
                        <button type="button" onClick={() => add(p)} aria-label={`One more ${p.name}`}>
                          +
                        </button>
                      </div>
                    )}
                  </div>
                </article>
              );
            })}
          </div>
        </main>

        {/* The estimate slip: a sidebar on wide screens, a bar along the bottom on phones */}
        <aside aria-label="Your estimate" className={styles.side} data-track="home_estimate">
          <div className={styles.slip}>
            <div className={styles.slipHead}>
              <div>
                <strong>{shop.name}</strong>
                <span>{shop.address}</span>
              </div>
              <em>Estimate</em>
            </div>
            <div className={`${styles.ruled} ${styles.hand}`}>{slipLines(false)}</div>
            <div className={styles.slipFoot}>
              <span>Total, {itemsText}</span>
              <span className={`${styles.hand} ${styles.total}`}>{totalText}</span>
            </div>
          </div>
          <a {...sendProps} className={styles.send}>
            <WhatsAppIcon />
            {lines.length ? "Send estimate on WhatsApp" : "Chat with us on WhatsApp"}
          </a>
          <button type="button" className={styles.counterBtn} onClick={() => setCounterOpen(true)} disabled={!lines.length}>
            Show it at the counter
          </button>
          <p className={styles.sideNote}>
            We check stock and keep everything aside for you. Pay at the shop when you collect.
          </p>
          <Link href="/contact" className={styles.directions}>
            Directions to the shop
          </Link>
        </aside>
      </div>

      {/* Phone: the slip collapses into this bar */}
      <div className={styles.bar} data-track="home_estimate_bar">
        <button type="button" className={styles.barSum} onClick={() => setCounterOpen(true)} disabled={!lines.length}>
          <span>{lines.length ? `Estimate, ${itemsText}` : "Your estimate is empty"}</span>
          <strong className={styles.hand}>{lines.length ? totalText : "Tap Add"}</strong>
        </button>
        <a {...sendProps} className={styles.barSend}>
          <WhatsAppIcon />
          Send
        </a>
      </div>

      <dialog
        ref={dialogRef}
        className={styles.counter}
        aria-label="Estimate to show at the counter"
        onClose={() => setCounterOpen(false)}
      >
        <div className={styles.counterSlip}>
          <div className={styles.slipHead}>
            <div>
              <strong>{shop.name}</strong>
              <span>{shop.address}</span>
            </div>
            <em>Estimate</em>
          </div>
          <div className={`${styles.ruled} ${styles.hand} ${styles.big}`}>{slipLines(true)}</div>
          <div className={styles.slipFoot}>
            <span>Total, {itemsText}</span>
            <span className={`${styles.hand} ${styles.total}`}>{totalText}</span>
          </div>
        </div>
        <p className={styles.counterHelp}>Show this screen at the counter and we&apos;ll pack it for you.</p>
        <div className={styles.counterActions} data-track="home_counter">
          <a {...sendProps} className={styles.send}>
            <WhatsAppIcon />
            Send on WhatsApp instead
          </a>
          <button type="button" className={styles.counterBtn} onClick={() => setCounterOpen(false)}>
            Close
          </button>
        </div>
      </dialog>
    </div>
  );
}

function IndexButton({ label, count, on, onClick }: { label: string; count: number; on: boolean; onClick: () => void }) {
  return (
    <button type="button" className={`${styles.indexBtn} ${on ? styles.on : ""}`} aria-pressed={on} onClick={onClick}>
      <span>{label}</span>
      <span className={styles.count}>{count}</span>
    </button>
  );
}

function WhatsAppIcon() {
  return (
    <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" aria-hidden="true">
      <path d="M4 20l1.3-4A8 8 0 1 1 8 18.7z" />
    </svg>
  );
}

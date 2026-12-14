import type { Metadata } from "next";
import Link from "next/link";
import { getAllProducts, getCategories, getShopSettings } from "@/lib/catalog";
import { parsePrice } from "@/lib/price";
import { FlyerTool, type FlyerProduct } from "./FlyerTool";
import styles from "./flyers.module.css";

// Unlisted helper page for shop staff: pick a product, copy the ChatGPT flyer
// prompt and save the product photo. No login and read-only: it only shows
// what the public site already shows. Uploading the finished flyer stays in
// the admin (product → Flyer box).
export const metadata: Metadata = {
  title: "Flyer prompts",
  robots: { index: false, follow: false },
};

export default async function FlyersPage() {
  const [products, categories, shop] = await Promise.all([getAllProducts(), getCategories(), getShopSettings()]);
  const catName = new Map(categories.map((c) => [c.id, c.name]));

  const items: FlyerProduct[] = products.map((p) => ({
    slug: p.id,
    name: p.name,
    brand: p.brand === "Generic" ? "" : p.brand,
    category: catName.get(p.categoryId) ?? "",
    sku: p.sku,
    price: parsePrice(p.price) || null,
    wasPrice: parsePrice(p.was) || null,
    specs: p.specs,
    specTable: p.specTable ?? [],
    highlights: p.highlights ?? [],
    description: p.description ?? "",
    image: p.images[0] ?? "",
  }));

  return (
    <>
      <header className={styles.top}>
        <div className={`wrap ${styles.topRow}`}>
          <Link href="/" className={styles.logo}>
            {shop.name || "Wireless India"}
          </Link>
          <span className={styles.topTitle}>Flyer prompts</span>
        </div>
      </header>
      <main id="main" className={`wrap ${styles.main}`}>
        <FlyerTool products={items} />
      </main>
    </>
  );
}

import Link from "next/link";
import { redirect } from "next/navigation";
import { getCategories, getShopSettings, isSingleCategory } from "@/lib/catalog";
import { SiteHeader } from "../components/SiteHeader";
import { SiteFooter } from "../components/SiteFooter";
import { CategoryCard } from "../components/CategoryCard";
import styles from "./categories.module.css";

export async function ClassicCategoriesPage() {
  const [categories, shop] = await Promise.all([
    getCategories(),
    getShopSettings(),
  ]);

  // One category: the home page already lists every product.
  if (isSingleCategory(categories)) redirect("/");

  return (
    <>
      <SiteHeader categories={categories} shop={shop} variant="sub" />

      <main id="main" className="wrap">
        <div className="crumb">
          <Link href="/">Home</Link>
          <span className="sep">/</span>
          <span>All categories</span>
        </div>
        <div className={styles.head}>
          <h1>All categories.</h1>
          <p>
            Everything we stock, sorted. From a single FET to a full 5.1 sound
            system — pick a shelf and start browsing.
          </p>
        </div>
        <div className={styles.grid}>
          {categories.map((c) => (
            <CategoryCard key={c.id} category={c} />
          ))}
        </div>
      </main>

      <SiteFooter categories={categories} shop={shop} />
    </>
  );
}

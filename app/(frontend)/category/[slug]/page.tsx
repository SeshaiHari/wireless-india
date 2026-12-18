import type { Metadata } from "next";
import Link from "next/link";
import { notFound, redirect } from "next/navigation";
import {
  getCategories,
  getCategory,
  getProductsByCategory,
  getShopSettings,
  isSingleCategory,
} from "@/lib/catalog";
import { SiteHeader } from "@/components/SiteHeader";
import { SiteFooter } from "@/components/SiteFooter";
import { ProductWall } from "@/components/ProductWall";
import { TrackView } from "@/components/TrackView";
import styles from "./category.module.css";
import { getSiteDesign } from "@/lib/design";
import { ClassicCategoryPage } from "../../_classic/category/CategoryPage";

export async function generateStaticParams() {
  const categories = await getCategories();
  return categories.map((c) => ({ slug: c.id }));
}

export async function generateMetadata({
  params,
}: {
  params: Promise<{ slug: string }>;
}): Promise<Metadata> {
  const { slug } = await params;
  const category = await getCategory(slug);
  if (!category) return { title: "Category not found" };
  return {
    title: category.name,
    description: `${category.name} at Wireless India — ${category.blurb}. Walk in or enquire on WhatsApp.`,
  };
}

export default async function CategoryPage({
  params,
}: {
  params: Promise<{ slug: string }>;
}) {
  // Old design, kept for switching back: Shop settings → Website design.
  if ((await getSiteDesign()) === "classic") return <ClassicCategoryPage params={params} />;

  const { slug } = await params;
  const [category, categories, products, shop] = await Promise.all([
    getCategory(slug),
    getCategories(),
    getProductsByCategory(slug),
    getShopSettings(),
  ]);

  if (!category) notFound();
  // One category: the home page shows its products, without the filters
  // and category sidebar that look empty with a single shelf.
  if (isSingleCategory(categories)) redirect("/");

  const brandCount = new Set(products.map((p) => p.brand)).size;

  return (
    <>
      <SiteHeader
        categories={categories}
        shop={shop}
        variant="sub"
        activeCategoryId={category.id}
      />

      <main id="main">
        <div className="wrap">
        <TrackView
          event="category_view"
          data={{ category: category.name, products: products.length }}
        />
        <div className="crumb">
          <Link href="/">Home</Link>
          <span className="sep">/</span>
          <Link href="/categories">Categories</Link>
          <span className="sep">/</span>
          <span>{category.name}</span>
        </div>

        <div className={styles.pagehead}>
          <div className={styles.titleRow}>
            <div>
              <h1>{category.name}</h1>
              <p className={styles.blurb}>{category.blurb}. Test before you buy at the counter.</p>
            </div>
            <div className={styles.meta}>
              <p>
                <b>{products.length} PRODUCTS</b>
                <br />
                {brandCount > 0 ? `From ${brandCount} brand${brandCount > 1 ? "s" : ""}` : "Updated regularly"}
              </p>
            </div>
          </div>
        </div>

        </div>

        <ProductWall
          products={products}
          categories={categories}
          whatsapp={shop.whatsapp}
          showCategoryChips={false}
        />
      </main>

      <SiteFooter categories={categories} shop={shop} />
    </>
  );
}

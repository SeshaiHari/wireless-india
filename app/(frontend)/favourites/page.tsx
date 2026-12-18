import type { Metadata } from "next";
import Link from "next/link";
import { browseHref, getAllProducts, getCategories, getShopSettings } from "@/lib/catalog";
import { SiteHeader } from "@/components/SiteHeader";
import { SiteFooter } from "@/components/SiteFooter";
import { FavouritesShelf } from "./FavouritesShelf";
import styles from "./favourites.module.css";
import { getSiteDesign } from "@/lib/design";
import { ClassicFavouritesPage } from "../_classic/favourites/FavouritesPage";

export const metadata: Metadata = {
  title: "Wishlist",
};

export default async function FavouritesPage() {
  // Old design, kept for switching back: Shop settings → Website design.
  if ((await getSiteDesign()) === "classic") return <ClassicFavouritesPage />;

  const [allProducts, categories, shop] = await Promise.all([
    getAllProducts(),
    getCategories(),
    getShopSettings(),
  ]);

  return (
    <>
      <SiteHeader categories={categories} shop={shop} variant="sub" />

      <main id="main" className="wrap">
        <div className="crumb">
          <Link href="/">Home</Link>
          <span className="sep">/</span>
          <span>Wishlist</span>
        </div>
        <div className={styles.head}>
          <h1>Your wishlist</h1>
        </div>
        <FavouritesShelf allProducts={allProducts} browseHref={browseHref(categories)} />
      </main>

      <SiteFooter categories={categories} shop={shop} />
    </>
  );
}

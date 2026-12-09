import { getAllProducts, getCategories, getShopSettings } from "@/lib/catalog";
import { localBusinessJsonLd } from "@/lib/jsonld";
import { JsonLd } from "@/components/JsonLd";
import { Showroom } from "./_home/Showroom";

// Products-first homepage: every product in the shop, shown as a showroom.
// A gallery of coloured product stages on wide screens, a full-screen swipe
// feed on phones. Each product can go in the bag or be kept aside at the shop.
export default async function HomePage() {
  const [shop, categories, products] = await Promise.all([
    getShopSettings(),
    getCategories(),
    getAllProducts(),
  ]);

  return (
    <>
      <JsonLd data={localBusinessJsonLd(shop)} />
      <Showroom shop={shop} categories={categories} products={products} />
    </>
  );
}

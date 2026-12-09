import { getAllProducts, getCategories, getShopSettings } from "@/lib/catalog";
import { localBusinessJsonLd } from "@/lib/jsonld";
import { JsonLd } from "@/components/JsonLd";
import { ShopFloor } from "./_home/ShopFloor";

// Products-first homepage: the whole catalogue on the first screen, laid out
// like the shop's parts cabinet, with a running estimate slip the customer can
// send on WhatsApp or show at the counter.
export default async function HomePage() {
  const [shop, categories, products] = await Promise.all([
    getShopSettings(),
    getCategories(),
    getAllProducts(),
  ]);

  return (
    <>
      <JsonLd data={localBusinessJsonLd(shop)} />
      <ShopFloor shop={shop} categories={categories} products={products} />
    </>
  );
}

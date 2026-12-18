import {
  getCategories,
  getAllProducts,
  getShopSettings,
  isSingleCategory,
} from "@/lib/catalog";
import { waLink } from "@/lib/wa";
import { localBusinessJsonLd } from "@/lib/jsonld";
import { Icon } from "@/components/Icon";
import { JsonLd } from "@/components/JsonLd";
import { SiteHeader } from "@/components/SiteHeader";
import { SiteFooter } from "@/components/SiteFooter";
import { ProductWall } from "@/components/ProductWall";
import styles from "./page.module.css";
import { getSiteDesign } from "@/lib/design";
import { ClassicHomePage } from "./_classic/HomePage";

export default async function HomePage() {
  // Old design, kept for switching back: Shop settings → Website design.
  if ((await getSiteDesign()) === "classic") return <ClassicHomePage />;

  const [shop, categories, allProducts] = await Promise.all([
    getShopSettings(),
    getCategories(),
    getAllProducts(),
  ]);

  // Fewer than two visible categories: the wall hides its category chips
  // (see isSingleCategory in lib/catalog).
  const single = isSingleCategory(categories);
  const onlyCategory = single ? (categories[0] ?? null) : null;

  return (
    <>
      <JsonLd data={localBusinessJsonLd(shop)} />
      <SiteHeader categories={categories} shop={shop} variant="home" />

      <main id="main">
        <section className={styles.wallIntro}>
          <div className={`wrap ${styles.wallIntroRow}`}>
            <div>
              <h1>
                {onlyCategory
                  ? `${onlyCategory.name} at ${shop.name}`
                  : `Everything on our shelves, on one wall`}
              </h1>
              <p>
                Pick what you need, set how many, and send the list to us on
                WhatsApp. We reply with stock and the final price.
              </p>
            </div>
            <a
              className="btn wa"
              href={waLink(shop.whatsapp)}
              data-track="home_hero"
              target="_blank"
              rel="noopener"
            >
              <Icon name="whatsapp" size={14} />
              Ask us anything
            </a>
          </div>
        </section>

        <div id="products">
          <ProductWall
            products={allProducts}
            categories={categories}
            whatsapp={shop.whatsapp}
            showCategoryChips={!single}
          />
        </div>

      {/* ===== Trust ===== */}
      <section className={styles.section} style={{ padding: "36px 0" }}>
        <div className="wrap">
          <div className={styles.trust}>
            {[
              {
                icon: "bag",
                h: "Curated, not just stocked",
                p: "Every brand on shelf is one we'd recommend to a friend.",
              },
              {
                icon: "shield",
                h: "Genuine warranty",
                p: "Brand warranty on everything. We handle the paperwork too.",
              },
              {
                icon: "pulse",
                h: "Test before you buy",
                p: "Demo bench — listen, click, compare in-store.",
              },
              {
                icon: "pin",
                h: "Walk-in shop, real humans",
                p: "Open Mon–Sat. Coffee while you compare? Sure.",
              },
            ].map((t) => (
              <div key={t.h} className={styles.trustItem}>
                <div className={styles.trustIco}>
                  <Icon name={t.icon as "bag"} />
                </div>
                <div>
                  <h3>{t.h}</h3>
                  <p>{t.p}</p>
                </div>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* ===== Visit ===== */}
      <section className={styles.section} style={{ paddingTop: 0 }}>
        <div className="wrap">
          <div className={styles.visit}>
            <div className={styles.visitCard}>
              <div>
                <h2>
                  Visit the shop
                </h2>
                <p
                  style={{
                    color: "var(--color-ink-3)",
                    maxWidth: 380,
                    lineHeight: 1.55,
                  }}
                >
                  There&apos;s no replacement for actually hearing a soundbar in
                  a room, or holding the keyboard before you commit.
                </p>
              </div>
              <dl>
                <dt>Address</dt>
                <dd>{shop.address}</dd>
                <dt>Hours</dt>
                <dd>{shop.hours}</dd>
                <dt>Phone</dt>
                <dd>{shop.phone}</dd>
                <dt>WhatsApp</dt>
                <dd>{shop.phone}</dd>
              </dl>
            </div>
            <div className={styles.mapCard}>
              {shop.mapEmbedUrl && (
                <iframe
                  src={shop.mapEmbedUrl}
                  title="Wireless India location"
                  loading="lazy"
                  referrerPolicy="no-referrer-when-downgrade"
                  allowFullScreen
                />
              )}
            </div>
          </div>
        </div>
      </section>
      </main>

      <SiteFooter categories={categories} shop={shop} />
    </>
  );
}

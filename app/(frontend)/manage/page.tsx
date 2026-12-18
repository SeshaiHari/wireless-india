import type { Metadata } from "next";
import Link from "next/link";
import { headers } from "next/headers";
import { getPayload } from "payload";
import config from "@payload-config";
import { payloadConfigured } from "@/lib/payload/config";
import { PRODUCT_TAGS } from "@/payload/collections/Products";
import type { Media } from "@/payload-types";
import { ManageApp, type ManageProduct } from "./ManageApp";
import { ManageLogin } from "./ManageLogin";
import styles from "./manage.module.css";

export const metadata: Metadata = {
  title: "Manage products",
  robots: { index: false, follow: false },
};

function thumb(m: number | Media | null | undefined): string {
  if (!m || typeof m === "number") return "";
  return m.sizes?.display?.url || m.url || "";
}

/** Full-size photo for ChatGPT (the "display" copy is a resized WebP). */
function original(m: number | Media | null | undefined): string {
  if (!m || typeof m === "number") return "";
  return m.url || m.sizes?.display?.url || "";
}

export default async function ManagePage() {
  if (!payloadConfigured) {
    return (
      <Shell>
        <div className={styles.notice}>
          <h1>Connect the database first</h1>
          <p>
            This page saves products to the shop&apos;s database. Add{" "}
            <code>DATABASE_URL</code> to the site&apos;s settings, then reload.
          </p>
        </div>
      </Shell>
    );
  }

  const payload = await getPayload({ config });
  const { user } = await payload.auth({ headers: await headers() });

  if (!user) {
    return (
      <Shell>
        <ManageLogin />
      </Shell>
    );
  }

  const [products, categories, brands] = await Promise.all([
    payload.find({ collection: "products", limit: 0, depth: 1, sort: "-createdAt", user, overrideAccess: false }),
    payload.find({ collection: "categories", limit: 0, depth: 0, sort: "order", user, overrideAccess: false }),
    payload.find({ collection: "brands", limit: 0, depth: 0, sort: "name", user, overrideAccess: false }),
  ]);

  const items: ManageProduct[] = products.docs.map((p) => ({
    id: p.id,
    slug: p.slug,
    name: p.name,
    price: p.price,
    wasPrice: p.wasPrice ?? null,
    categoryId: typeof p.category === "object" ? p.category.id : p.category,
    brandId: p.brand ? (typeof p.brand === "object" ? p.brand.id : p.brand) : null,
    tag: p.tag ?? "",
    inStock: p.inStock !== false,
    visible: p.visible !== false,
    specs: (p.specs ?? []).join(", "),
    description: p.description ?? "",
    image: thumb(p.images?.[0]),
    photo: original(p.images?.[0]),
    brandName: typeof p.brand === "object" && p.brand ? p.brand.name : "",
    categoryName: typeof p.category === "object" && p.category ? p.category.name : "",
    sku: p.sku ?? "",
    specTable: (p.specTable ?? []).map((r) => ({ label: r.label ?? "", value: r.value ?? "" })),
    highlights: p.highlights ?? [],
  }));

  return (
    <Shell email={user.email}>
      <ManageApp
        products={items}
        categories={categories.docs.map((c) => ({ id: c.id, name: c.name }))}
        brands={brands.docs.map((b) => ({ id: b.id, name: b.name }))}
        tags={[...PRODUCT_TAGS]}
      />
    </Shell>
  );
}

function Shell({ children, email }: { children: React.ReactNode; email?: string }) {
  return (
    <>
      <header className={styles.top}>
        <div className={`wrap ${styles.topRow}`}>
          <Link href="/" className={styles.logo}>
            <img src="/logo.svg" alt="" width={28} height={28} />
            Wireless India
          </Link>
          <span className={styles.topTitle}>Products</span>
          <nav className={styles.topLinks}>
            <Link href="/" target="_blank">
              View shop
            </Link>
            {email && <Link href="/admin">Full admin</Link>}
          </nav>
        </div>
      </header>
      <main id="main" className={`wrap ${styles.main}`}>
        {children}
      </main>
    </>
  );
}

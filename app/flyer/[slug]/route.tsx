import { readFile } from "node:fs/promises";
import path from "node:path";
import { ImageResponse } from "next/og";
import sharp from "sharp";
import { getCategory, getProduct } from "@/lib/catalog";
import { parsePrice } from "@/lib/price";
import { BRAND, FLYER_SIZE, SHOP, categoryStyle } from "@/lib/flyer/design";

// A ready-to-post 1080×1350 (4:5) product flyer, drawn from the product's
// website entry: /flyer/<product-slug>
//
//   ?price=0         leave the price off
//   ?headline=TEXT   replace the category headline
//   ?download=1      download instead of opening in the browser
//
// Everything printed comes from the admin entry (name, brand, photo, price,
// highlight pills) plus the fixed shop details, so nothing is invented.

export const runtime = "nodejs";

const FONT_DIR = path.join(process.cwd(), "lib/flyer/fonts");
let fontsPromise: Promise<{ name: string; data: Buffer; weight: 500 | 800 | 900; style: "normal" }[]> | null = null;
const FONT_STACK = "Inter Tight, Inter Tight Ext";
function loadFonts() {
  fontsPromise ??= Promise.all(
    (
      [
        ["Inter Tight", "inter-tight-latin-500-normal.woff", 500],
        ["Inter Tight", "inter-tight-latin-800-normal.woff", 800],
        ["Inter Tight", "inter-tight-latin-900-normal.woff", 900],
        // Has the ₹ sign, which the latin set lacks.
        ["Inter Tight Ext", "inter-tight-latin-ext-800-normal.woff", 800],
      ] as const
    ).map(async ([name, file, weight]) => ({
      name,
      data: await readFile(path.join(FONT_DIR, file)),
      weight,
      style: "normal" as const,
    })),
  );
  return fontsPromise;
}

/** Fetches the product photo and converts it to PNG (the renderer can't read WebP). */
async function productPhoto(src: string, origin: string): Promise<string | null> {
  try {
    const url = new URL(src, origin);
    const res = await fetch(url);
    if (!res.ok) return null;
    const png = await sharp(Buffer.from(await res.arrayBuffer()))
      .resize(900, 900, { fit: "inside", withoutEnlargement: true })
      .png()
      .toBuffer();
    return `data:image/png;base64,${png.toString("base64")}`;
  } catch {
    return null;
  }
}

function clip(text: string, max: number): string {
  const t = text.trim();
  return t.length > max ? `${t.slice(0, max - 1).trimEnd()}…` : t;
}

export async function GET(req: Request, ctx: { params: Promise<{ slug: string }> }) {
  const { slug } = await ctx.params;
  const product = await getProduct(slug);
  if (!product) return new Response("Product not found", { status: 404 });

  const url = new URL(req.url);
  const category = await getCategory(product.categoryId);
  const style = categoryStyle(category?.name ?? product.categoryId, product.name);

  const [fonts, photo] = await Promise.all([
    loadFonts(),
    product.images[0] ? productPhoto(product.images[0], url.origin) : Promise.resolve(null),
  ]);

  const showPrice = url.searchParams.get("price") !== "0" && parsePrice(product.price) > 0;
  const was = showPrice && product.was && parsePrice(product.was) > parsePrice(product.price) ? product.was : null;
  const headline = clip(url.searchParams.get("headline") || style.headline, 40).toUpperCase();
  const features = (product.highlights?.length ? product.highlights : product.specs)
    .filter(Boolean)
    .slice(0, 4)
    .map((f) => clip(f, 34));
  // The brand sits above the name, so don't repeat it at the start of the name.
  const brand = product.brand?.trim() ?? "";
  const bareName =
    brand && product.name.toLowerCase().startsWith(`${brand.toLowerCase()} `)
      ? product.name.slice(brand.length + 1)
      : product.name;
  const name = clip(bareName, 70);
  const nameSize = name.length <= 18 ? 72 : name.length <= 30 ? 62 : name.length <= 45 ? 52 : 44;
  const headlineSize = headline.length <= 26 ? 34 : 28;

  const image = new ImageResponse(
    (
      <div
        style={{
          width: "100%",
          height: "100%",
          display: "flex",
          flexDirection: "column",
          background: BRAND.lightBlue,
          fontFamily: FONT_STACK,
          color: BRAND.navy,
        }}
      >
        {/* Headline banner */}
        <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", padding: "52px 56px 0" }}>
          <div
            style={{
              display: "flex",
              background: BRAND.red,
              color: BRAND.yellow,
              fontSize: headlineSize,
              fontWeight: 900,
              letterSpacing: 0.5,
              padding: "16px 28px",
              borderRadius: 14,
              maxWidth: 700,
            }}
          >
            {headline}
          </div>
          <div
            style={{
              display: "flex",
              background: style.accent,
              color: BRAND.white,
              fontSize: 22,
              fontWeight: 800,
              padding: "12px 20px",
              borderRadius: 999,
              whiteSpace: "nowrap",
              flexShrink: 0,
              marginLeft: 20,
            }}
          >
            {style.group.toUpperCase()}
          </div>
        </div>

        {/* Product + details */}
        <div style={{ display: "flex", flex: 1, padding: "40px 56px 0", gap: 36 }}>
          <div style={{ display: "flex", flexDirection: "column", justifyContent: "center", width: 400 }}>
            {brand && (
              <div style={{ fontSize: 30, fontWeight: 800, color: style.deep, letterSpacing: 2 }}>
                {brand.toUpperCase()}
              </div>
            )}
            <div style={{ fontSize: nameSize, fontWeight: 900, lineHeight: 1.05, marginTop: 10 }}>{name}</div>

            {features.length > 0 && (
              <div style={{ display: "flex", flexDirection: "column", gap: 14, marginTop: 30 }}>
                {features.map((f) => (
                  <div
                    key={f}
                    style={{
                      display: "flex",
                      alignItems: "center",
                      background: BRAND.white,
                      borderLeft: `12px solid ${style.accent}`,
                      borderRadius: 12,
                      padding: "14px 18px",
                      fontSize: 26,
                      fontWeight: 800,
                    }}
                  >
                    {f}
                  </div>
                ))}
              </div>
            )}

            {showPrice && (
              <div style={{ display: "flex", alignItems: "flex-end", gap: 16, marginTop: 30 }}>
                <div
                  style={{
                    display: "flex",
                    background: BRAND.yellow,
                    color: BRAND.navy,
                    fontSize: 56,
                    fontWeight: 800,
                    padding: "6px 20px",
                    borderRadius: 12,
                  }}
                >
                  {product.price}
                </div>
                {was && (
                  <div style={{ fontSize: 30, fontWeight: 800, color: BRAND.navy, opacity: 0.55, textDecoration: "line-through", paddingBottom: 10 }}>
                    {was}
                  </div>
                )}
              </div>
            )}
          </div>

          {/* Accent product panel (~25% of the flyer) */}
          <div
            style={{
              display: "flex",
              flex: 1,
              alignItems: "center",
              justifyContent: "center",
              borderRadius: 36,
              background: `linear-gradient(160deg, ${style.accent} 0%, ${style.deep} 100%)`,
              position: "relative",
            }}
          >
            <div
              style={{
                position: "absolute",
                width: 500,
                height: 500,
                borderRadius: 999,
                background: "rgba(255,255,255,0.92)",
              }}
            />
            {photo ? (
              // eslint-disable-next-line jsx-a11y/alt-text
              <img src={photo} style={{ maxWidth: 480, maxHeight: 600, objectFit: "contain", borderRadius: 20 }} />
            ) : (
              <div style={{ display: "flex", fontSize: 28, fontWeight: 800, color: style.deep }}>Add a product photo</div>
            )}
          </div>
        </div>

        {/* Shop details */}
        <div style={{ display: "flex", flexDirection: "column", alignItems: "center", padding: "30px 56px 22px" }}>
          <div style={{ fontSize: 82, fontWeight: 900, letterSpacing: 1, lineHeight: 1 }}>{SHOP.name}</div>
          <div style={{ fontSize: 34, fontWeight: 800, marginTop: 12 }}>{SHOP.address}</div>
        </div>
        <div
          style={{
            display: "flex",
            alignItems: "center",
            justifyContent: "center",
            background: BRAND.navy,
            color: BRAND.yellow,
            height: 150,
            fontSize: 84,
            fontWeight: 900,
            letterSpacing: 1,
          }}
        >
          {SHOP.phone}
        </div>
      </div>
    ),
    { ...FLYER_SIZE, fonts },
  );

  const headers = new Headers(image.headers);
  headers.set("Cache-Control", "no-store");
  if (url.searchParams.get("download") === "1") {
    headers.set("Content-Disposition", `attachment; filename="wireless-india-${slug}-flyer.png"`);
  }
  return new Response(image.body, { status: image.status, headers });
}

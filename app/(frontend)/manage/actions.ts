"use server";

import { headers } from "next/headers";
import { revalidatePath } from "next/cache";
import { getPayload } from "payload";
import config from "@payload-config";
import { PRODUCT_TAGS } from "@/payload/collections/Products";
import type { Product } from "@/payload-types";

// Server actions behind /manage. Every action checks the Payload login cookie
// and runs with that user's permissions (overrideAccess: false), the same
// rules as /admin, so a direct POST without a login is refused.

export type SaveResult = { ok: true; id: number } | { ok: false; error: string };

async function requireUser() {
  const payload = await getPayload({ config });
  const { user } = await payload.auth({ headers: await headers() });
  if (!user) throw new Error("You're signed out. Sign in again to save changes.");
  return { payload, user };
}

const text = (fd: FormData, key: string) => String(fd.get(key) ?? "").trim();

function money(raw: string): number | null {
  if (!raw) return null;
  const n = Number(raw.replace(/[₹,\s]/g, ""));
  return Number.isFinite(n) && n >= 0 ? n : NaN;
}

function message(err: unknown): string {
  const e = err as { data?: { errors?: { message?: string; path?: string }[] }; message?: string };
  const first = e?.data?.errors?.[0];
  if (first?.path === "slug") return "Another product already has this name. Change the name a little.";
  if (first?.message) return first.message;
  return e?.message || "Couldn't save. Try again.";
}

export async function saveProduct(fd: FormData): Promise<SaveResult> {
  try {
    const { payload, user } = await requireUser();

    const id = Number(text(fd, "id")) || null;
    const name = text(fd, "name");
    const price = money(text(fd, "price"));
    const wasPrice = money(text(fd, "wasPrice"));
    const category = Number(text(fd, "category")) || null;
    const brand = Number(text(fd, "brand")) || null;
    const tagRaw = text(fd, "tag");
    const tag = (PRODUCT_TAGS as readonly string[]).includes(tagRaw)
      ? (tagRaw as Product["tag"])
      : null;
    const specs = text(fd, "specs")
      .split(",")
      .map((s) => s.trim())
      .filter(Boolean);
    const photo = fd.get("photo");
    const hasPhoto = photo instanceof File && photo.size > 0;

    if (!name) return { ok: false, error: "Add a product name." };
    if (price === null || Number.isNaN(price)) return { ok: false, error: "Add a price in rupees, numbers only." };
    if (Number.isNaN(wasPrice)) return { ok: false, error: "The old price should be numbers only, or left empty." };
    if (!category) return { ok: false, error: "Pick a category." };
    if (!id && !hasPhoto) return { ok: false, error: "Add a photo of the product." };

    let images: number[] | undefined;
    if (hasPhoto) {
      const media = await payload.create({
        collection: "media",
        data: { alt: name },
        file: {
          data: Buffer.from(await photo.arrayBuffer()),
          mimetype: photo.type || "image/jpeg",
          name: photo.name || `${name}.jpg`,
          size: photo.size,
        },
        user,
        overrideAccess: false,
      });
      images = [media.id];
    }

    const data = {
      name,
      price,
      wasPrice,
      category,
      brand,
      tag,
      specs,
      description: text(fd, "description") || null,
      inStock: fd.get("inStock") === "on",
      visible: fd.get("visible") === "on",
    };

    let saved: Product;
    if (id) {
      if (images) {
        // A new photo becomes the main one; extra photos added in /admin stay.
        const current = await payload.findByID({ collection: "products", id, depth: 0, user, overrideAccess: false });
        const rest = (current.images ?? []).map((m) => (typeof m === "number" ? m : m.id));
        images = [...images, ...rest.slice(1)];
      }
      saved = await payload.update({
        collection: "products",
        id,
        data: images ? { ...data, images } : data,
        user,
        overrideAccess: false,
      });
    } else {
      saved = await payload.create({
        collection: "products",
        data: { ...data, slug: "", images: images ?? [] },
        user,
        overrideAccess: false,
      });
    }

    revalidatePath("/manage");
    return { ok: true, id: saved.id };
  } catch (err) {
    return { ok: false, error: message(err) };
  }
}

export async function setProductVisible(id: number, visible: boolean): Promise<SaveResult> {
  try {
    const { payload, user } = await requireUser();
    await payload.update({ collection: "products", id, data: { visible }, user, overrideAccess: false });
    revalidatePath("/manage");
    return { ok: true, id };
  } catch (err) {
    return { ok: false, error: message(err) };
  }
}

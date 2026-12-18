"use client";

import { useEffect, useMemo, useOptimistic, useRef, useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { formatINR } from "@/lib/price";
import { accentFor, buildFlyerPrompt, productTitle } from "@/lib/flyer/prompt";
import { Icon } from "@/components/Icon";
import { saveProduct, setProductVisible } from "./actions";
import styles from "./manage.module.css";

export interface ManageProduct {
  id: number;
  slug: string;
  name: string;
  price: number;
  wasPrice: number | null;
  categoryId: number;
  brandId: number | null;
  tag: string;
  inStock: boolean;
  visible: boolean;
  specs: string;
  description: string;
  image: string;
  /** Full-size photo URL, for attaching in ChatGPT. */
  photo: string;
  brandName: string;
  categoryName: string;
  sku: string;
  specTable: { label: string; value: string }[];
  highlights: string[];
}

type Option = { id: number; name: string };
type Filter = "all" | "shown" | "hidden" | "out";

export function ManageApp({
  products,
  categories,
  brands,
  tags,
}: {
  products: ManageProduct[];
  categories: Option[];
  brands: Option[];
  tags: string[];
}) {
  const router = useRouter();
  const [query, setQuery] = useState("");
  const [filter, setFilter] = useState<Filter>("all");
  const [cat, setCat] = useState<number | "all">("all");
  const [editing, setEditing] = useState<ManageProduct | "new" | null>(null);
  const [flyerFor, setFlyerFor] = useState<ManageProduct | null>(null);
  const [toast, setToast] = useState("");
  const [, startTransition] = useTransition();

  // Hide / Show flips the tile at once and keeps it flipped while the save
  // runs; the server's answer (the action revalidates /manage) replaces it.
  // Without this the button snapped back to its old label until the page
  // refreshed, which on a slow connection looked like it hadn't worked.
  const [items, setOptimisticVisible] = useOptimistic(
    products,
    (state, change: { id: number; visible: boolean }) =>
      state.map((p) => (p.id === change.id ? { ...p, visible: change.visible } : p)),
  );

  const catName = useMemo(() => new Map(categories.map((c) => [c.id, c.name])), [categories]);

  const counts = {
    all: items.length,
    shown: items.filter((p) => p.visible).length,
    hidden: items.filter((p) => !p.visible).length,
    out: items.filter((p) => !p.inStock).length,
  };

  // Products on the site come first, hidden ones after. Within each group the
  // order is newest added first (the server's order), so a product only moves
  // when it is hidden or shown, never when it is edited.
  const shown = items
    .filter((p) => {
      if (filter === "shown" && !p.visible) return false;
      if (filter === "hidden" && p.visible) return false;
      if (filter === "out" && p.inStock) return false;
      if (cat !== "all" && p.categoryId !== cat) return false;
      const q = query.trim().toLowerCase();
      return !q || p.name.toLowerCase().includes(q);
    })
    .sort((a, b) => Number(b.visible) - Number(a.visible));

  useEffect(() => {
    if (!toast) return;
    const t = setTimeout(() => setToast(""), 2600);
    return () => clearTimeout(t);
  }, [toast]);

  const toggleVisible = (p: ManageProduct) => {
    const visible = !p.visible;
    startTransition(async () => {
      setOptimisticVisible({ id: p.id, visible });
      const res = await setProductVisible(p.id, visible);
      if (res.ok) {
        setToast(visible ? `Showing on the site: ${p.name}` : `Hidden from the site: ${p.name}`);
      } else {
        // The optimistic flip ends with the transition, so the tile goes back.
        setToast(`Couldn't change ${p.name}. ${res.error}`);
      }
    });
  };

  return (
    <>
      <div className={styles.toolbar}>
        <div>
          <h1 className={styles.h1}>Products</h1>
          <p className={styles.sub}>
            {counts.shown} on the site, {counts.hidden} hidden, {counts.out} out of stock
          </p>
        </div>
        <button type="button" className={styles.primary} onClick={() => setEditing("new")}>
          <Icon name="bag" size={16} />
          Add product
        </button>
      </div>

      <div className={styles.filters}>
        <label className={styles.find}>
          <Icon name="search" size={16} />
          <input
            type="search"
            placeholder="Find a product"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            aria-label="Find a product by name"
          />
        </label>
        <select value={cat} onChange={(e) => setCat(e.target.value === "all" ? "all" : Number(e.target.value))} aria-label="Category">
          <option value="all">All categories</option>
          {categories.map((c) => (
            <option key={c.id} value={c.id}>
              {c.name}
            </option>
          ))}
        </select>
        <div className={styles.segs} role="group" aria-label="Show">
          {(
            [
              ["all", "All"],
              ["shown", "On site"],
              ["hidden", "Hidden"],
              ["out", "Out of stock"],
            ] as [Filter, string][]
          ).map(([v, label]) => (
            <button key={v} type="button" aria-pressed={filter === v} onClick={() => setFilter(v)}>
              {label} <span>{counts[v]}</span>
            </button>
          ))}
        </div>
      </div>

      {shown.length === 0 ? (
        <div className={`panel ${styles.notice}`}>
          <p>{items.length === 0 ? "No products yet. Add your first one." : "No products match. Clear the search or pick another filter."}</p>
        </div>
      ) : (
        <ul className={styles.grid}>
          {shown.map((p) => (
            <li key={p.id} className={styles.tile} data-hidden={!p.visible || undefined}>
              <button
                type="button"
                className={styles.flyerFab}
                onClick={() => setFlyerFor(p)}
                aria-label={`Flyer prompt for ${p.name}`}
                title="Make a flyer"
              >
                <FlyerIcon />
              </button>
              <button type="button" className={styles.photo} onClick={() => setEditing(p)} aria-label={`Edit ${p.name}`}>
                {p.image ? <img src={p.image} alt="" loading="lazy" /> : <span className={styles.noPhoto}>No photo</span>}
                {!p.visible && <span className={styles.state}>Hidden</span>}
                {p.visible && !p.inStock && <span className={styles.state}>Out of stock</span>}
                <span className={`sticker ${styles.sticker}`}>
                  {formatINR(p.price)}
                  {p.wasPrice ? <s>{formatINR(p.wasPrice)}</s> : null}
                </span>
              </button>
              <div className={styles.meta}>
                <b>{p.name}</b>
                <span>{catName.get(p.categoryId) ?? "No category"}</span>
              </div>
              <div className={styles.actions}>
                <button type="button" onClick={() => setEditing(p)}>
                  Edit
                </button>
                <button
                  type="button"
                  onClick={() => toggleVisible(p)}
                  aria-label={p.visible ? `Hide ${p.name} from the site` : `Show ${p.name} on the site`}
                >
                  {p.visible ? "Hide" : "Show"}
                </button>
              </div>
            </li>
          ))}
        </ul>
      )}

      {editing && (
        <ProductEditor
          key={editing === "new" ? "new" : editing.id}
          product={editing === "new" ? null : editing}
          categories={categories}
          brands={brands}
          tags={tags}
          onClose={() => setEditing(null)}
          onSaved={(name, isNew) => {
            setEditing(null);
            setToast(isNew ? `Added: ${name}` : `Saved: ${name}`);
            router.refresh();
          }}
        />
      )}

      {flyerFor && <FlyerDialog key={flyerFor.id} product={flyerFor} onClose={() => setFlyerFor(null)} />}

      {toast && (
        <div className={styles.toast} role="status">
          {toast}
        </div>
      )}
    </>
  );
}

function CopyIcon() {
  return (
    <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
      <rect x="9" y="9" width="12" height="12" rx="2" />
      <path d="M5 15H4a1 1 0 0 1-1-1V4a1 1 0 0 1 1-1h10a1 1 0 0 1 1 1v1" />
    </svg>
  );
}

function DownloadIcon() {
  return (
    <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
      <path d="M12 3v12M7 10l5 5 5-5M4 21h16" />
    </svg>
  );
}

/** Picture with a sparkle: "make a flyer image". */
function FlyerIcon() {
  return (
    <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
      <path d="M13 3H5a2 2 0 0 0-2 2v14a2 2 0 0 0 2 2h14a2 2 0 0 0 2-2v-8" />
      <path d="m3 17 5-5 4 4 2-2 7 7" />
      <path d="M18 2v6M15 5h6" />
    </svg>
  );
}

/** The /flyers steps for one product: copy the ChatGPT prompt, save the
 *  photo, open ChatGPT. The finished flyer is uploaded in /admin. */
function FlyerDialog({ product: p, onClose }: { product: ManageProduct; onClose: () => void }) {
  const dialog = useRef<HTMLDialogElement>(null);
  const [includePrice, setIncludePrice] = useState(false);
  const [notes, setNotes] = useState("");
  const [status, setStatus] = useState("");

  useEffect(() => {
    dialog.current?.showModal();
  }, []);

  const accent = accentFor(p.categoryName);
  const prompt = buildFlyerPrompt({
    name: p.name,
    brand: p.brandName,
    category: p.categoryName,
    sku: p.sku,
    price: p.price,
    wasPrice: p.wasPrice,
    includePrice,
    specs: p.specs.split(",").map((s) => s.trim()).filter(Boolean),
    specTable: p.specTable,
    highlights: p.highlights,
    description: p.description,
    notes,
  });

  const flash = (msg: string) => {
    setStatus(msg);
    setTimeout(() => setStatus(""), 3500);
  };

  async function copy() {
    try {
      await navigator.clipboard.writeText(prompt);
      flash("Prompt copied. Paste it in ChatGPT.");
    } catch {
      flash("Couldn't copy. Open “See the prompt” and copy it from there.");
    }
  }

  async function savePhoto() {
    const url = p.photo || p.image;
    try {
      const res = await fetch(url);
      if (!res.ok) throw new Error();
      const blob = await res.blob();
      const ext = (blob.type.split("/")[1] || "jpg").replace("jpeg", "jpg");
      const a = document.createElement("a");
      a.href = URL.createObjectURL(blob);
      a.download = `${p.slug}.${ext}`;
      a.click();
      setTimeout(() => URL.revokeObjectURL(a.href), 10_000);
    } catch {
      window.open(url, "_blank");
    }
  }

  return (
    <dialog ref={dialog} className={styles.dialog} onClose={onClose} aria-labelledby="flyer-title">
      <div className={styles.editor}>
        <div className={styles.editorHead}>
          <h2 id="flyer-title">Flyer: {productTitle(p.brandName, p.name)}</h2>
          <button type="button" className={styles.close} onClick={() => dialog.current?.close()} aria-label="Close">
            ×
          </button>
        </div>
        <div className={styles.flyerBody}>
          <div className={styles.flyerPhoto}>
            {p.image || p.photo ? <img src={p.image || p.photo} alt="" /> : <span className={styles.noPhoto}>No photo</span>}
            {(p.photo || p.image) && (
              <button type="button" className={styles.photoDownload} onClick={savePhoto}>
                <DownloadIcon /> Download
              </button>
            )}
          </div>
          {accent && (
            <p className={styles.accent}>
              <span style={{ background: accent.hex }} />
              {accent.group} colour · {accent.colour}
            </p>
          )}
          {p.price > 0 && (
            <label className={styles.flyerCheck}>
              <input type="checkbox" checked={includePrice} onChange={(e) => setIncludePrice(e.target.checked)} />
              Show price on the flyer
            </label>
          )}
          <label className={styles.field}>
            <span>Extra notes (optional)</span>
            <textarea rows={2} value={notes} onChange={(e) => setNotes(e.target.value)} placeholder="e.g. mention 1 year warranty" />
          </label>
          <div className={styles.flyerSteps}>
            <div className={styles.flyerStep}>
              <span className={styles.stepNo}>1</span>
              <button type="button" className={styles.primary} onClick={copy}>
                <CopyIcon /> Copy prompt
              </button>
            </div>
            <div className={styles.flyerStep}>
              <span className={styles.stepNo}>2</span>
              <a className={styles.chatgpt} href="https://chatgpt.com/" target="_blank" rel="noreferrer">
                Open ChatGPT <span aria-hidden="true">↗</span>
              </a>
            </div>
          </div>
          {status && (
            <p className={styles.flyerStatus} role="status">
              {status}
            </p>
          )}
          <p className={styles.small}>
            In ChatGPT, open the Wireless India Flyers project, start a new chat, paste the prompt and attach the downloaded photo. Upload the finished
            flyer in Full admin → product → Flyer image.
          </p>
          <details>
            <summary className={styles.small}>See the prompt</summary>
            <textarea readOnly className={styles.flyerPrompt} value={prompt} rows={12} />
          </details>
        </div>
      </div>
    </dialog>
  );
}

/** Phone photos are often 3–8 MB. Shrink to 1600px JPEG before upload. */
async function shrinkPhoto(file: File): Promise<File> {
  if (!file.type.startsWith("image/") || file.type === "image/gif" || file.type === "image/svg+xml") return file;
  try {
    const bmp = await createImageBitmap(file);
    const scale = Math.min(1, 1600 / Math.max(bmp.width, bmp.height));
    if (scale === 1 && file.size < 1_500_000) return file;
    const canvas = document.createElement("canvas");
    canvas.width = Math.round(bmp.width * scale);
    canvas.height = Math.round(bmp.height * scale);
    const ctx = canvas.getContext("2d");
    if (!ctx) return file;
    ctx.fillStyle = "#fff";
    ctx.fillRect(0, 0, canvas.width, canvas.height);
    ctx.drawImage(bmp, 0, 0, canvas.width, canvas.height);
    const blob = await new Promise<Blob | null>((r) => canvas.toBlob(r, "image/jpeg", 0.86));
    if (!blob) return file;
    return new File([blob], file.name.replace(/\.[^.]+$/, "") + ".jpg", { type: "image/jpeg" });
  } catch {
    return file;
  }
}

function ProductEditor({
  product,
  categories,
  brands,
  tags,
  onClose,
  onSaved,
}: {
  product: ManageProduct | null;
  categories: Option[];
  brands: Option[];
  tags: string[];
  onClose: () => void;
  onSaved: (name: string, isNew: boolean) => void;
}) {
  const dialog = useRef<HTMLDialogElement>(null);
  const [preview, setPreview] = useState(product?.image ?? "");
  const [photo, setPhoto] = useState<File | null>(null);
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    dialog.current?.showModal();
  }, []);

  useEffect(() => {
    return () => {
      if (preview.startsWith("blob:")) URL.revokeObjectURL(preview);
    };
  }, [preview]);

  async function pick(e: React.ChangeEvent<HTMLInputElement>) {
    const f = e.target.files?.[0];
    if (!f) return;
    const small = await shrinkPhoto(f);
    setPhoto(small);
    setPreview(URL.createObjectURL(small));
  }

  async function onSubmit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const fd = new FormData(e.currentTarget);
    fd.delete("photoInput");
    if (photo) fd.set("photo", photo);
    if (product) fd.set("id", String(product.id));
    setBusy(true);
    setError("");
    const res = await saveProduct(fd);
    setBusy(false);
    if (res.ok) onSaved(String(fd.get("name")), !product);
    else setError(res.error);
  }

  return (
    <dialog ref={dialog} className={styles.dialog} onClose={onClose} aria-labelledby="editor-title">
      <form onSubmit={onSubmit} className={styles.editor}>
        <div className={styles.editorHead}>
          <h2 id="editor-title">{product ? "Edit product" : "Add a product"}</h2>
          <button type="button" className={styles.close} onClick={() => dialog.current?.close()} aria-label="Close without saving">
            ×
          </button>
        </div>

        <div className={styles.editorBody}>
          <label className={styles.photoPick}>
            {preview ? <img src={preview} alt="" /> : <span>Tap to take or choose a photo</span>}
            <input name="photoInput" type="file" accept="image/*" onChange={pick} />
            {preview && <em>Change photo</em>}
          </label>

          <div className={styles.fields}>
            <label className={styles.field}>
              <span>Name</span>
              <input name="name" defaultValue={product?.name} required placeholder="e.g. Zeb Juke Bar 9750 Pro" />
            </label>

            <div className={styles.two}>
              <label className={styles.field}>
                <span>Price (₹)</span>
                <input name="price" inputMode="numeric" defaultValue={product?.price ?? ""} required placeholder="1499" />
              </label>
              <label className={styles.field}>
                <span>Old price (₹, optional)</span>
                <input name="wasPrice" inputMode="numeric" defaultValue={product?.wasPrice ?? ""} placeholder="1999" />
              </label>
            </div>

            <div className={styles.two}>
              <label className={styles.field}>
                <span>Category</span>
                <select name="category" defaultValue={product?.categoryId ?? ""} required>
                  <option value="" disabled>
                    Pick one
                  </option>
                  {categories.map((c) => (
                    <option key={c.id} value={c.id}>
                      {c.name}
                    </option>
                  ))}
                </select>
              </label>
              <label className={styles.field}>
                <span>Brand</span>
                <select name="brand" defaultValue={product?.brandId ?? ""}>
                  <option value="">No brand</option>
                  {brands.map((b) => (
                    <option key={b.id} value={b.id}>
                      {b.name}
                    </option>
                  ))}
                </select>
              </label>
            </div>

            <label className={styles.field}>
              <span>Badge</span>
              <select name="tag" defaultValue={product?.tag ?? ""}>
                <option value="">None</option>
                {tags.map((t) => (
                  <option key={t} value={t}>
                    {t}
                  </option>
                ))}
              </select>
            </label>

            <label className={styles.field}>
              <span>Short specs (separate with commas)</span>
              <input name="specs" defaultValue={product?.specs} placeholder="16W, Bluetooth 5.3, 12hr battery" />
            </label>

            <label className={styles.field}>
              <span>Description (optional)</span>
              <textarea name="description" rows={4} defaultValue={product?.description} />
            </label>

            <div className={styles.checks}>
              <label>
                <input type="checkbox" name="inStock" defaultChecked={product?.inStock ?? true} />
                In stock
              </label>
              <label>
                <input type="checkbox" name="visible" defaultChecked={product?.visible ?? true} />
                Show on the site
              </label>
            </div>
          </div>
        </div>

        {error && (
          <p className={styles.error} role="alert">
            {error}
          </p>
        )}

        <div className={styles.editorFoot}>
          {product && (
            <a className={styles.link} href={`/product/${product.slug}`} target="_blank" rel="noopener">
              View on site
            </a>
          )}
          <button type="button" className={styles.secondary} onClick={() => dialog.current?.close()}>
            Cancel
          </button>
          <button type="submit" className={styles.primary} disabled={busy}>
            {busy ? "Saving…" : product ? "Save changes" : "Add product"}
          </button>
        </div>
      </form>
    </dialog>
  );
}

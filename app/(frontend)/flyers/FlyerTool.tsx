"use client";

import { useMemo, useState } from "react";
import { accentFor, buildFlyerPrompt, productTitle } from "@/lib/flyer/prompt";
import styles from "./flyers.module.css";

export interface FlyerProduct {
  slug: string;
  name: string;
  brand: string;
  category: string;
  sku: string;
  price: number | null;
  wasPrice: number | null;
  specs: string[];
  specTable: { label: string; value: string }[];
  highlights: string[];
  description: string;
  image: string;
}

function saveFile(file: Blob, name: string) {
  const a = document.createElement("a");
  a.href = URL.createObjectURL(file);
  a.download = name;
  a.click();
  setTimeout(() => URL.revokeObjectURL(a.href), 10_000);
}

export function FlyerTool({ products }: { products: FlyerProduct[] }) {
  const [category, setCategory] = useState("");
  const [selected, setSelected] = useState<FlyerProduct | null>(null);

  const categories = useMemo(() => [...new Set(products.map((p) => p.category).filter(Boolean))], [products]);
  const list = category ? products.filter((p) => p.category === category) : products;

  if (selected) {
    return <FlyerSteps product={selected} onBack={() => setSelected(null)} />;
  }

  return (
    <>
      <h1 className={styles.h1}>Make a flyer</h1>
      <p className={styles.lead}>Pick a product. You&apos;ll get a ready-made prompt for the Wireless India Flyers project in ChatGPT.</p>
      <select className={styles.search} value={category} onChange={(e) => setCategory(e.target.value)} aria-label="Category">
        <option value="">All categories</option>
        {categories.map((c) => (
          <option key={c} value={c}>
            {c}
          </option>
        ))}
      </select>
      <ul className={styles.list}>
        {list.map((p) => (
          <li key={p.slug}>
            <button type="button" className={styles.item} onClick={() => setSelected(p)}>
              {p.image ? <img src={p.image} alt="" className={styles.thumb} /> : <span className={styles.thumb} />}
              <span>
                <span className={styles.itemName}>{productTitle(p.brand, p.name)}</span>
                <span className={styles.itemMeta}>{p.category}</span>
              </span>
            </button>
          </li>
        ))}
        {list.length === 0 && <li className={styles.lead}>No products match.</li>}
      </ul>
    </>
  );
}

function FlyerSteps({
  product: p,
  onBack,
}: {
  product: FlyerProduct;
  onBack: () => void;
}) {
  const [includePrice, setIncludePrice] = useState(Boolean(p.price));
  const [notes, setNotes] = useState("");
  const [status, setStatus] = useState("");

  const title = productTitle(p.brand, p.name);
  const accent = accentFor(p.category);
  const prompt = buildFlyerPrompt({ ...p, includePrice, notes });

  const flash = (msg: string) => {
    setStatus(msg);
    setTimeout(() => setStatus(""), 3500);
  };

  const copy = async () => {
    try {
      await navigator.clipboard.writeText(prompt);
      flash("Prompt copied. Paste it in ChatGPT.");
    } catch {
      flash("Couldn't copy. Open “See the prompt” and copy it from there.");
    }
  };

  const savePhoto = async () => {
    try {
      const res = await fetch(p.image);
      if (!res.ok) throw new Error();
      const blob = await res.blob();
      const ext = (blob.type.split("/")[1] || "jpg").replace("jpeg", "jpg");
      saveFile(blob, `${p.slug}.${ext}`);
    } catch {
      window.open(p.image, "_blank");
    }
  };

  return (
    <>
      <button type="button" className={styles.back} onClick={onBack}>
        ← All products
      </button>
      <div className={styles.head}>
        {p.image && <img src={p.image} alt="" className={styles.photo} />}
        <div>
          <h1 className={styles.h1}>{title}</h1>
          {accent && (
            <p className={styles.accent}>
              <span style={{ background: accent.hex }} />
              {accent.group} · {accent.colour}
            </p>
          )}
        </div>
      </div>

      <section className={styles.step}>
        <h2>1. Get the prompt and photo</h2>
        {p.price ? (
          <label className={styles.check}>
            <input type="checkbox" checked={includePrice} onChange={(e) => setIncludePrice(e.target.checked)} />
            Show price on the flyer
          </label>
        ) : null}
        <textarea
          className={styles.notes}
          rows={2}
          placeholder="Extra notes (optional), e.g. 'mention 1 year warranty'"
          value={notes}
          onChange={(e) => setNotes(e.target.value)}
        />
        <button type="button" className={styles.primary} onClick={copy}>
          Copy ChatGPT prompt
        </button>
        <button type="button" className={styles.btn} onClick={savePhoto} disabled={!p.image}>
          Save product photo
        </button>
        {status && <p className={styles.status}>{status}</p>}
        <details>
          <summary>See the prompt</summary>
          <textarea readOnly className={styles.prompt} value={prompt} rows={14} />
        </details>
      </section>

      <section className={styles.step}>
        <h2>2. Make it in ChatGPT</h2>
        <p className={styles.lead}>
          Open the <strong>Wireless India Flyers</strong> project, start a new chat, paste the prompt and attach the photo.
          Check the shop name, address and phone number before saving the flyer.
        </p>
        <a className={styles.btn} href="https://chatgpt.com/" target="_blank" rel="noreferrer">
          Open ChatGPT
        </a>
      </section>

    </>
  );
}

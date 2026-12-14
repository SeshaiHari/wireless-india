"use client";

import { useEffect, useMemo, useState } from "react";
import { useAllFormFields } from "@payloadcms/ui";
import { buildFlyerPrompt, accentFor, productTitle } from "@/lib/flyer/prompt";

type Id = number | string;
type MediaDoc = { url?: string | null; filename?: string | null; mimeType?: string | null };

const relId = (v: unknown): Id | undefined => {
  if (v == null || v === "") return undefined;
  if (typeof v === "object" && v && "id" in v) return (v as { id: Id }).id;
  return v as Id;
};

/** Fetch one admin doc by id (same-origin, uses the admin login cookie). */
function useDoc<T>(collection: string, id: Id | undefined): T | undefined {
  const [doc, setDoc] = useState<{ key: string; value: T }>();
  const key = id == null ? "" : `${collection}/${id}`;
  useEffect(() => {
    if (!key) return;
    let alive = true;
    fetch(`/api/${key}?depth=0`, { credentials: "include" })
      .then((r) => (r.ok ? r.json() : undefined))
      .then((d) => alive && d && setDoc({ key, value: d as T }))
      .catch(() => {});
    return () => {
      alive = false;
    };
  }, [key]);
  return doc && doc.key === key ? doc.value : undefined;
}

async function fileFromMedia(media: MediaDoc, fallbackName: string): Promise<File> {
  const res = await fetch(media.url ?? "", { credentials: "include" });
  const blob = await res.blob();
  return new File([blob], media.filename || fallbackName, { type: media.mimeType || blob.type || "image/png" });
}

function download(file: File) {
  const a = document.createElement("a");
  a.href = URL.createObjectURL(file);
  a.download = file.name;
  a.click();
  setTimeout(() => URL.revokeObjectURL(a.href), 10_000);
}

const box: React.CSSProperties = {
  border: "1px solid var(--theme-elevation-150)",
  borderRadius: 6,
  padding: 12,
  marginBottom: 24,
  display: "grid",
  gap: 10,
};
const btn: React.CSSProperties = {
  padding: "8px 12px",
  borderRadius: 4,
  border: "1px solid var(--theme-elevation-250)",
  background: "var(--theme-elevation-50)",
  color: "var(--theme-text)",
  cursor: "pointer",
  font: "inherit",
  textAlign: "center",
  textDecoration: "none",
};
const primary: React.CSSProperties = { ...btn, background: "var(--theme-text)", color: "var(--theme-bg)", borderColor: "transparent" };
const small: React.CSSProperties = { fontSize: 12, color: "var(--theme-elevation-600)", margin: 0 };

export function FlyerPanel() {
  const [fields] = useAllFormFields();
  const data = useMemo(() => {
    const get = (path: string) => fields[path]?.value;
    // Array fields keep their row count as the value; rows live under "specTable.<i>.<field>".
    const rows = Number(get("specTable")) || 0;
    const specTable = Array.from({ length: rows }, (_, i) => ({
      label: get(`specTable.${i}.label`) as string | undefined,
      value: get(`specTable.${i}.value`) as string | undefined,
    }));
    const names = ["name", "slug", "sku", "price", "wasPrice", "brand", "category", "images", "flyer", "specs", "highlights", "description"];
    return { ...Object.fromEntries(names.map((n) => [n, get(n)])), specTable } as Record<string, unknown>;
  }, [fields]);

  const brand = useDoc<{ name?: string }>("brands", relId(data.brand));
  const category = useDoc<{ name?: string }>("categories", relId(data.category));
  const images = Array.isArray(data.images) ? data.images : [];
  const photo = useDoc<MediaDoc>("media", relId(images[0]));
  const flyer = useDoc<MediaDoc>("media", relId(data.flyer));
  const shop = useDoc<{ phone?: string; name?: string }>("globals", "shop-settings");

  const [includePrice, setIncludePrice] = useState(true);
  const [notes, setNotes] = useState("");
  const [status, setStatus] = useState("");
  const [flyerFile, setFlyerFile] = useState<File>();

  const prompt = buildFlyerPrompt({
    name: data.name as string,
    brand: brand?.name,
    category: category?.name,
    sku: data.sku as string,
    price: data.price as number,
    wasPrice: data.wasPrice as number,
    includePrice,
    specs: Array.isArray(data.specs) ? data.specs : [],
    specTable: data.specTable as { label?: string; value?: string }[],
    highlights: Array.isArray(data.highlights) ? data.highlights : [],
    description: data.description as string,
    notes,
  });
  const accent = accentFor(category?.name);
  const slug = (data.slug as string) || "product";

  // Load the finished flyer ahead of time: phones only allow sharing straight
  // from a tap, with no download in between.
  useEffect(() => {
    if (!flyer?.url) return;
    let alive = true;
    fileFromMedia(flyer, `${slug}-flyer.png`)
      .then((f) => alive && setFlyerFile(f))
      .catch(() => {});
    return () => {
      alive = false;
    };
  }, [flyer, slug]);

  const flash = (msg: string) => {
    setStatus(msg);
    setTimeout(() => setStatus(""), 3000);
  };

  const copy = async () => {
    try {
      await navigator.clipboard.writeText(prompt);
      flash("Prompt copied. Paste it in your ChatGPT flyer project.");
    } catch {
      flash("Couldn't copy. Select the text below and copy it.");
    }
  };

  const downloadPhoto = async () => {
    if (!photo?.url) return;
    download(await fileFromMedia(photo, `${slug}.jpg`));
  };

  const shareText = [
    `${productTitle(brand?.name, data.name as string)} is available now at ${shop?.name || "Wireless India"}, Theni.`,
    shop?.phone ? `Call ${shop.phone}` : "",
    typeof window !== "undefined" && data.slug ? `${window.location.origin}/product/${data.slug}` : "",
  ]
    .filter(Boolean)
    .join("\n");

  const canShareFile = Boolean(flyerFile && typeof navigator !== "undefined" && navigator.canShare?.({ files: [flyerFile] }));

  const share = async () => {
    if (!flyerFile) return;
    try {
      await navigator.share({ files: [flyerFile], text: shareText });
    } catch {
      // cancelled
    }
  };

  return (
    <div style={box}>
      <strong>Flyer (ChatGPT)</strong>
      <p style={small}>
        1. Copy the prompt and download the photo. 2. In your ChatGPT flyer project, paste the prompt and attach the photo. 3. Upload the
        finished flyer in the field below, save, then share it.
      </p>
      {accent && (
        <p style={{ ...small, display: "flex", alignItems: "center", gap: 6 }}>
          <span style={{ width: 14, height: 14, borderRadius: 3, background: accent.hex, display: "inline-block" }} />
          {accent.group} accent, {accent.colour} {accent.hex}
        </p>
      )}
      <label style={{ ...small, display: "flex", gap: 6, alignItems: "center" }}>
        <input type="checkbox" checked={includePrice} onChange={(e) => setIncludePrice(e.target.checked)} />
        Show price on the flyer
      </label>
      <textarea
        placeholder="Extra notes for this flyer (optional), e.g. 'mention 1 year warranty'"
        value={notes}
        onChange={(e) => setNotes(e.target.value)}
        rows={2}
        style={{ ...btn, textAlign: "left", cursor: "text", resize: "vertical" }}
      />
      <button type="button" style={primary} onClick={copy}>
        Copy ChatGPT prompt
      </button>
      <button type="button" style={btn} onClick={downloadPhoto} disabled={!photo?.url}>
        {photo?.url ? "Download product photo" : "Add a product image first"}
      </button>
      <a style={btn} href="https://chatgpt.com/" target="_blank" rel="noreferrer">
        Open ChatGPT
      </a>
      {status && <p style={{ ...small, color: "var(--theme-success-500)" }}>{status}</p>}
      <details>
        <summary style={small}>See the prompt</summary>
        <textarea readOnly value={prompt} rows={14} style={{ ...btn, width: "100%", textAlign: "left", fontSize: 12, marginTop: 6 }} />
      </details>

      {flyer?.url && (
        <>
          <hr style={{ border: 0, borderTop: "1px solid var(--theme-elevation-150)", margin: "4px 0" }} />
          <strong>Share the flyer</strong>
          <img src={flyer.url} alt="Flyer" style={{ width: "100%", borderRadius: 4 }} />
          {canShareFile && (
            <button type="button" style={primary} onClick={share}>
              Share (WhatsApp, Status, Instagram…)
            </button>
          )}
          <button type="button" style={btn} onClick={() => flyerFile && download(flyerFile)} disabled={!flyerFile}>
            Download flyer (for Google Business / catalogue)
          </button>
          {!canShareFile && <p style={small}>Open the admin on your phone to share straight to WhatsApp.</p>}
        </>
      )}
    </div>
  );
}

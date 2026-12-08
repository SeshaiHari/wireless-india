"use client";

import { useDocumentInfo, useFormFields } from "@payloadcms/ui";

/**
 * Sidebar box on the product edit screen: opens or downloads the product's
 * ready-made 1080×1350 flyer (drawn by app/flyer/[slug]/route.tsx).
 */
export function FlyerLink() {
  const slug = useFormFields(([fields]) => fields?.slug?.value) as string | undefined;
  const { id } = useDocumentInfo();

  const box: React.CSSProperties = {
    border: "1px solid var(--theme-elevation-150)",
    borderRadius: 6,
    padding: "12px 14px",
    marginBottom: 24,
  };

  if (!slug || !id) {
    return (
      <div style={box}>
        <strong>Flyer</strong>
        <p style={{ margin: "6px 0 0", opacity: 0.7 }}>Save the product to get its flyer.</p>
      </div>
    );
  }

  const href = `/flyer/${encodeURIComponent(slug)}`;
  return (
    <div style={box}>
      <strong>Flyer (1080 × 1350)</strong>
      <p style={{ margin: "6px 0 10px", opacity: 0.7 }}>
        Made from this product&apos;s name, brand, first photo, price and highlight pills. Save changes first.
      </p>
      <div style={{ display: "flex", gap: 12, flexWrap: "wrap" }}>
        <a href={href} target="_blank" rel="noopener">Open flyer</a>
        <a href={`${href}?download=1`}>Download</a>
        <a href={`${href}?price=0`} target="_blank" rel="noopener">Without price</a>
      </div>
    </div>
  );
}

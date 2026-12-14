/**
 * Builds the ChatGPT prompt for a product flyer.
 *
 * The flyer itself is made in the shop's ChatGPT project, which holds the full
 * flyer rules as its instructions (see docs/chatgpt-flyer-project.md). This
 * prompt only carries the product facts, so every flyer request is complete
 * and consistent without retyping anything.
 */

export interface FlyerAccent {
  group: string;
  hex: string;
  colour: string;
}

// The category colour system from the flyer rules, plus fixed colours for the
// shop's categories the rules don't name, so ChatGPT doesn't pick a new colour
// every time. Matched against the website category name, first hit wins.
const ACCENTS: { match: RegExp; accent: FlyerAccent }[] = [
  { match: /groom|trimmer|shaver|personal care/i, accent: { group: "Grooming & Personal Care", colour: "Teal", hex: "#00A6A6" } },
  { match: /audio|speaker|sound|earbud|headphone|headset|amplifier|amp\b/i, accent: { group: "Audio & Speakers", colour: "Purple", hex: "#7047C8" } },
  { match: /keyboard|mouse|mice|computer|router|network/i, accent: { group: "Computer & Networking", colour: "Indigo", hex: "#4657C8" } },
  { match: /charg|power|cable|wire|adapter|adaptor|smps|psu/i, accent: { group: "Charging & Power", colour: "Electric Cyan", hex: "#00AEEF" } },
  { match: /cover|guard|stand|holder|mobile/i, accent: { group: "Mobile Accessories", colour: "Orange", hex: "#FF8733" } },
  { match: /multimeter|tool|screwdriver|tester|solder/i, accent: { group: "Tools & Testing", colour: "Green", hex: "#1E9E5A" } },
  { match: /pendrive|pen drive|memory|storage|sd card|ssd/i, accent: { group: "Storage & Memory", colour: "Magenta", hex: "#C2187A" } },
  { match: /\bics?\b|fet|component|transistor|resistor|capacitor/i, accent: { group: "Electronic Components", colour: "Lime", hex: "#7CB342" } },
];

export function accentFor(categoryName: string | undefined): FlyerAccent | undefined {
  if (!categoryName) return undefined;
  return ACCENTS.find((a) => a.match.test(categoryName))?.accent;
}

const HEADLINES: Record<string, string> = {
  "Grooming & Personal Care": "UPGRADE YOUR DAILY GROOMING",
  "Audio & Speakers": "EXPERIENCE POWERFUL SOUND",
  "Charging & Power": "POWER UP YOUR DEVICES",
  "Mobile Accessories": "SMART ACCESSORIES. BETTER EXPERIENCE.",
  "Computer & Networking": "SMART ACCESSORIES. BETTER EXPERIENCE.",
};

export interface FlyerPromptInput {
  name?: string;
  brand?: string;
  category?: string;
  sku?: string;
  price?: number | null;
  wasPrice?: number | null;
  includePrice: boolean;
  specs?: string[];
  specTable?: { label?: string | null; value?: string | null }[];
  highlights?: string[];
  description?: string;
  notes?: string;
}

/** "boAt" + "Stone 358" → "boAt Stone 358", without doubling a brand the name already starts with. */
export function productTitle(brand?: string, name?: string): string {
  if (brand && name?.toLowerCase().startsWith(brand.toLowerCase())) return name;
  return [brand, name].filter(Boolean).join(" ");
}

const inr = (n: number) => `₹${n.toLocaleString("en-IN")}`;

export function buildFlyerPrompt(p: FlyerPromptInput): string {
  const accent = accentFor(p.category);
  const lines: string[] = [];

  lines.push("Create a product flyer for WIRELESS INDIA, following this project's flyer rules exactly.");
  lines.push("");
  lines.push(`Product: ${productTitle(p.brand, p.name) || "(not set)"}`);
  if (p.sku) lines.push(`Our SKU: ${p.sku}`);
  if (accent) {
    lines.push(`Category: ${p.category} → use the ${accent.group} accent, ${accent.colour} ${accent.hex}.`);
  } else if (p.category) {
    lines.push(`Category: ${p.category} → pick a suitable accent colour that complements the master brand.`);
  }
  lines.push("Photo: attached. It is the genuine product photo from our shop. Use it as the product image and keep its exact look.");

  const details: string[] = [];
  for (const s of p.specs ?? []) if (s?.trim()) details.push(s.trim());
  for (const row of p.specTable ?? []) {
    const label = row.label?.trim();
    const value = row.value?.trim();
    if (label && value) details.push(`${label}: ${value}`);
  }
  for (const h of p.highlights ?? []) if (h?.trim()) details.push(h.trim());
  const unique = [...new Set(details)];

  lines.push("");
  if (unique.length) {
    lines.push("Details from our website. Verify each one with the official source before using it, and leave out anything you can't confirm:");
    for (const d of unique) lines.push(`- ${d}`);
  } else {
    lines.push("We have no specs written down. Research the exact model and use only verified features.");
  }
  if (p.description?.trim()) {
    lines.push("");
    lines.push(`Our description (for context only): ${p.description.trim().replace(/\s+/g, " ").slice(0, 500)}`);
  }

  lines.push("");
  if (p.includePrice && p.price && p.price > 0) {
    const was = p.wasPrice && p.wasPrice > p.price ? `, was ${inr(p.wasPrice)} (show struck through)` : "";
    lines.push(`Price: ${inr(p.price)}${was}. This price is confirmed by the shop.`);
  } else {
    lines.push("Price: none. Make a price-free flyer.");
  }

  const headline = accent ? HEADLINES[accent.group] : undefined;
  lines.push(headline ? `Headline idea: ${headline} (change it if a better product-specific one fits).` : "Headline: choose a short, product-specific one.");

  if (p.notes?.trim()) {
    lines.push("");
    lines.push(`Extra notes from the shop: ${p.notes.trim()}`);
  }

  lines.push("");
  lines.push("Follow RESEARCH → REVIEW → CLARIFY → GENERATE. If anything important is unclear (wrong photo, unclear model or variant), ask me first. Otherwise make one 1080 × 1350 (4:5) flyer and run the final quality check, especially the shop name, address and phone number.");

  return lines.join("\n");
}

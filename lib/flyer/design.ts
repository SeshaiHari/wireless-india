// Wireless India flyer design rules, as code. These follow the shop's flyer
// brief (see FLYERS.md): one master brand, a distinct accent per category,
// exact shop details on every flyer, and no invented claims.

export const BRAND = {
  lightBlue: "#DDF3FF",
  navy: "#0B2855",
  red: "#E51E2A",
  yellow: "#FFD600",
  white: "#FFFFFF",
} as const;

/** Printed exactly as the brief says. Never alter. */
export const SHOP = {
  name: "WIRELESS INDIA",
  address: "8, Kadarkarai Nadar Street, Theni",
  phone: "CALL: 9865811796",
} as const;

export const FLYER_SIZE = { width: 1080, height: 1350 } as const;

export interface CategoryStyle {
  group: string;
  accent: string;
  /** A darker shade of the accent, for gradients and text on light panels. */
  deep: string;
  headline: string;
}

// Checked in order; the first group whose keywords match the category (or
// product) name wins.
const GROUPS: Array<CategoryStyle & { keywords: string[] }> = [
  {
    group: "Audio & Speakers",
    accent: "#7047C8",
    deep: "#4B2C99",
    headline: "EXPERIENCE POWERFUL SOUND",
    keywords: ["audio", "speaker", "sound", "earbud", "headphone", "headset", "amplifier", "amp", "woofer", "home theatre", "home theater", "mic"],
  },
  {
    group: "Grooming & Personal Care",
    accent: "#00A6A6",
    deep: "#007373",
    headline: "UPGRADE YOUR DAILY GROOMING",
    keywords: ["groom", "trimmer", "shaver", "personal care", "hair"],
  },
  {
    group: "Charging & Power",
    accent: "#00AEEF",
    deep: "#0077A8",
    headline: "POWER UP YOUR DEVICES",
    keywords: ["charg", "cable", "adapter", "adaptor", "power", "psu", "battery", "strip", "extension"],
  },
  {
    group: "Mobile Accessories",
    accent: "#FF8733",
    deep: "#C75A12",
    headline: "SMART ACCESSORIES. BETTER EXPERIENCE.",
    keywords: ["mobile", "phone case", "cover", "screen guard", "tempered", "stand", "holder"],
  },
  {
    group: "Computer & Networking",
    accent: "#4657C8",
    deep: "#2E3C99",
    headline: "SMART ACCESSORIES. BETTER EXPERIENCE.",
    keywords: ["keyboard", "mouse", "mice", "router", "network", "wifi", "computer", "pendrive", "pen drive", "usb drive", "storage", "memory"],
  },
  {
    // Not in the brief; a green that sits well with the light-blue base.
    group: "Tools & Components",
    accent: "#17A05D",
    deep: "#0E6E3F",
    headline: "AVAILABLE NOW AT OUR STORE",
    keywords: ["tool", "screwdriver", "multimeter", "solder", "ic", "fet", "component", "tester", "cctv"],
  },
];

const FALLBACK: CategoryStyle = {
  group: "Electronics",
  accent: "#E5486B",
  deep: "#A82A49",
  headline: "AVAILABLE NOW AT OUR STORE",
};

function matches(text: string, keyword: string): boolean {
  // Short keywords ("ic", "amp", "mic") must be whole words.
  if (keyword.length <= 3) return new RegExp(`\\b${keyword}s?\\b`, "i").test(text);
  return text.toLowerCase().includes(keyword);
}

export function categoryStyle(categoryName: string, productName = ""): CategoryStyle {
  for (const text of [categoryName, productName]) {
    if (!text) continue;
    const hit = GROUPS.find((g) => g.keywords.some((k) => matches(text, k)));
    if (hit) return { group: hit.group, accent: hit.accent, deep: hit.deep, headline: hit.headline };
  }
  return FALLBACK;
}

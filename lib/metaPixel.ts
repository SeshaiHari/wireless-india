// Meta Pixel (Facebook/Instagram ads): measures which ads bring visitors who
// view products, add to cart and start a WhatsApp chat, and lets Meta build
// retargeting audiences from site visitors.
//
// Off unless NEXT_PUBLIC_META_PIXEL_ID is set. Set it on the Production
// environment only, so preview deployments and localhost don't send events.
//
// Site events map to Meta standard events:
//
//   product_view               → ViewContent
//   add_to_cart                → AddToCart
//   whatsapp_click (any kind)  → Lead   (kind=order also carries the cart value)
//   call_click                 → Contact
//   category_view              → CategoryView (custom event)
//
// Page views are sent on first load and on each client-side route change.

import type { AnalyticsEvent, EventData } from "./analytics";

export const META_PIXEL_ID = process.env.NEXT_PUBLIC_META_PIXEL_ID;

type Fbq = (
  command: "init" | "track" | "trackCustom",
  name: string,
  params?: Record<string, unknown>,
) => void;

declare global {
  interface Window {
    fbq?: Fbq;
  }
}

const CURRENCY = "INR";

function num(v: EventData[string]): number | undefined {
  return typeof v === "number" && Number.isFinite(v) && v > 0 ? v : undefined;
}

function str(v: EventData[string]): string | undefined {
  return typeof v === "string" && v ? v.slice(0, 200) : undefined;
}

/** Drops empty values so Meta doesn't receive blanks. */
function compact(obj: Record<string, unknown>): Record<string, unknown> {
  return Object.fromEntries(Object.entries(obj).filter(([, v]) => v !== undefined));
}

function toMeta(
  event: AnalyticsEvent,
  data: EventData = {},
): { custom: boolean; name: string; params: Record<string, unknown> } | null {
  const id = str(data.sku) ?? str(data.product);
  switch (event) {
    case "product_view":
      return {
        custom: false,
        name: "ViewContent",
        params: compact({
          content_type: "product",
          content_ids: id ? [id] : undefined,
          content_name: str(data.product),
          content_category: str(data.category),
          value: num(data.price),
          currency: num(data.price) ? CURRENCY : undefined,
        }),
      };
    case "add_to_cart":
      return {
        custom: false,
        name: "AddToCart",
        params: compact({
          content_type: "product",
          content_ids: id ? [id] : undefined,
          content_name: str(data.product),
          num_items: num(data.qty),
          value: num(data.value),
          currency: num(data.value) ? CURRENCY : undefined,
        }),
      };
    case "whatsapp_click":
      return {
        custom: false,
        name: "Lead",
        params: compact({
          content_name: str(data.product) ?? str(data.interest),
          content_category: str(data.kind) ?? "chat",
          num_items: num(data.units),
          value: num(data.value),
          currency: num(data.value) ? CURRENCY : undefined,
        }),
      };
    case "call_click":
      return { custom: false, name: "Contact", params: { content_category: "call" } };
    case "category_view":
      return {
        custom: true,
        name: "CategoryView",
        params: compact({ content_category: str(data.category) }),
      };
    default:
      return null;
  }
}

type FbqStub = Fbq & {
  callMethod?: (...args: unknown[]) => void;
  queue: unknown[][];
  push: FbqStub;
  loaded: boolean;
  version: string;
};

/**
 * Sets up the standard fbq command queue (the same stub Meta's snippet makes)
 * and calls init once. Commands queue here until fbevents.js loads and drains
 * them, so events fired before the script arrives aren't lost.
 */
function ensureFbq(): Fbq | undefined {
  if (typeof window === "undefined" || !META_PIXEL_ID) return undefined;
  if (!window.fbq) {
    const stub = function (...args: unknown[]) {
      if (stub.callMethod) stub.callMethod(...args);
      else stub.queue.push(args);
    } as unknown as FbqStub;
    stub.push = stub;
    stub.loaded = true;
    stub.version = "2.0";
    stub.queue = [];
    window.fbq = stub;
    (window as unknown as { _fbq?: Fbq })._fbq = stub;
    stub("init", META_PIXEL_ID);
  }
  return window.fbq;
}

/** Called once on load: sets up the pixel and records the first page view. */
export function initMetaPixel(): void {
  const fbq = ensureFbq();
  if (fbq) fbq("track", "PageView");
}

/** Sends a site event to the Meta Pixel. No-op on the server or when the pixel is off. */
export function trackMeta(event: AnalyticsEvent, data?: EventData): void {
  if (!ensureFbq() || !window.fbq) return;
  const m = toMeta(event, data);
  if (!m) return;
  try {
    window.fbq(m.custom ? "trackCustom" : "track", m.name, m.params);
  } catch {
    // Never let analytics break the page.
  }
}

/** Records a page view (used on client-side route changes). */
export function trackMetaPageView(): void {
  if (!ensureFbq() || !window.fbq) return;
  try {
    window.fbq("track", "PageView");
  } catch {
    // ignore
  }
}

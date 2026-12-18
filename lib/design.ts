import type { SiteDesign } from "@/lib/types";
import { getShopSettings } from "@/lib/catalog";

/**
 * Which design the public site renders: the new "pegboard" product wall or
 * the original "classic" look (kept under app/(frontend)/_classic).
 *
 * Picked in the admin under Shop settings → Website design. The SITE_DESIGN
 * environment variable ("pegboard" or "classic"), when set, wins over the
 * admin setting; handy for trying a design locally.
 */
export async function getSiteDesign(): Promise<SiteDesign> {
  const env = process.env.SITE_DESIGN;
  if (env === "classic" || env === "pegboard") return env;
  return (await getShopSettings()).siteDesign;
}

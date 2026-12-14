import type { CollectionConfig } from "payload";
import { catalogHooks } from "../hooks";
import { slugField } from "../slug";

export const Categories: CollectionConfig = {
  slug: "categories",
  admin: { useAsTitle: "name", defaultColumns: ["name", "slug", "order"], group: "Catalog" },
  access: { read: () => true },
  defaultSort: "order",
  hooks: catalogHooks,
  fields: [
    { name: "name", type: "text", required: true },
    slugField(),
    {
      name: "visible",
      type: "checkbox",
      defaultValue: true,
      // No longer used: visibility is set per product. Kept (hidden) so the
      // database column stays for older deploys that still read it.
      admin: { hidden: true },
    },
    { name: "blurb", type: "text" },
    {
      name: "claimedCount",
      label: "Claimed item count",
      type: "number",
      // No longer shown on the site: cards now count the real products in the
      // category. Kept (hidden) so the database column needs no migration.
      admin: { hidden: true },
    },
    { name: "heroImage", label: "Hero image", type: "upload", relationTo: "media" },
    { name: "order", label: "Sort order", type: "number" },
  ],
};

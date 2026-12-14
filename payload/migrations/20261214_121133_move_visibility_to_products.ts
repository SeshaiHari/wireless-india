import { MigrateUpArgs, MigrateDownArgs, sql } from '@payloadcms/db-postgres'

// Visibility now lives on products only. Before the category switch goes,
// every product in a hidden category is hidden itself, so nothing that was
// off the site comes back. A category with no shown products drops off the
// site on its own.
export async function up({ db, payload, req }: MigrateUpArgs): Promise<void> {
  await db.execute(sql`
   UPDATE "products" SET "visible" = false
     WHERE "category_id" IN (SELECT "id" FROM "categories" WHERE "visible" = false);
   ALTER TABLE "categories" DROP COLUMN "visible";`)
}

export async function down({ db, payload, req }: MigrateDownArgs): Promise<void> {
  await db.execute(sql`
   ALTER TABLE "categories" ADD COLUMN "visible" boolean DEFAULT true;`)
}

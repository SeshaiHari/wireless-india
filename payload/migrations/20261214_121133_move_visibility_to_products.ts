import { MigrateUpArgs, MigrateDownArgs, sql } from '@payloadcms/db-postgres'

// Visibility now lives on products only: every product in a hidden category
// is hidden itself, so nothing that was off the site comes back. A category
// with no shown products drops off the site on its own. The old category
// column stays (unused, hidden in the admin) because preview builds share the
// live database, and the live code reads it until this change is deployed.
export async function up({ db, payload, req }: MigrateUpArgs): Promise<void> {
  await db.execute(sql`
   UPDATE "products" SET "visible" = false
     WHERE "category_id" IN (SELECT "id" FROM "categories" WHERE "visible" = false);`)
}

export async function down({ db, payload, req }: MigrateDownArgs): Promise<void> {
  // Nothing to undo: product switches keep their values.
}

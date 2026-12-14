import { MigrateUpArgs, MigrateDownArgs, sql } from '@payloadcms/db-postgres'

// An earlier version of the previous migration dropped "categories.visible".
// Preview builds share the live database, and the live code still reads that
// column, so put it back. Categories whose products are all hidden (which is
// what a hidden category became) are marked hidden again for the old code.
export async function up({ db, payload, req }: MigrateUpArgs): Promise<void> {
  await db.execute(sql`
   ALTER TABLE "categories" ADD COLUMN IF NOT EXISTS "visible" boolean DEFAULT true;
   UPDATE "categories" c SET "visible" = false
     WHERE EXISTS (SELECT 1 FROM "products" p WHERE p."category_id" = c."id")
       AND NOT EXISTS (SELECT 1 FROM "products" p WHERE p."category_id" = c."id" AND p."visible" IS DISTINCT FROM false);`)
}

export async function down({ db, payload, req }: MigrateDownArgs): Promise<void> {
  // Keep the column.
}

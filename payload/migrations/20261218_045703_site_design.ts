import { MigrateUpArgs, MigrateDownArgs, sql } from '@payloadcms/db-postgres'

export async function up({ db, payload, req }: MigrateUpArgs): Promise<void> {
  await db.execute(sql`
   CREATE TYPE "public"."enum_shop_settings_site_design" AS ENUM('pegboard', 'classic');
  ALTER TABLE "shop_settings" ADD COLUMN "site_design" "enum_shop_settings_site_design" DEFAULT 'pegboard' NOT NULL;`)
}

export async function down({ db, payload, req }: MigrateDownArgs): Promise<void> {
  await db.execute(sql`
   ALTER TABLE "shop_settings" DROP COLUMN "site_design";
  DROP TYPE "public"."enum_shop_settings_site_design";`)
}

import { MigrateUpArgs, MigrateDownArgs, sql } from '@payloadcms/db-postgres'

// Adds the optional "Flyer image" upload to products (the finished ChatGPT
// flyer, kept for sharing; not shown on the website).
export async function up({ db, payload, req }: MigrateUpArgs): Promise<void> {
  await db.execute(sql`
   ALTER TABLE "products" ADD COLUMN "flyer_id" integer;
  ALTER TABLE "products" ADD CONSTRAINT "products_flyer_id_media_id_fk" FOREIGN KEY ("flyer_id") REFERENCES "public"."media"("id") ON DELETE set null ON UPDATE no action;
  CREATE INDEX "products_flyer_idx" ON "products" USING btree ("flyer_id");`)
}

export async function down({ db, payload, req }: MigrateDownArgs): Promise<void> {
  await db.execute(sql`
   ALTER TABLE "products" DROP CONSTRAINT "products_flyer_id_media_id_fk";
  
  DROP INDEX "products_flyer_idx";
  ALTER TABLE "products" DROP COLUMN "flyer_id";`)
}

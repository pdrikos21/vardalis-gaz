import { MigrateUpArgs, MigrateDownArgs, sql } from '@payloadcms/db-postgres'

export async function up({ db, payload, req }: MigrateUpArgs): Promise<void> {
  await db.execute(sql`
   CREATE TYPE "public"."enum_pages_blocks_wizard_tone" AS ENUM('paper', 'white');
  CREATE TYPE "public"."enum_pages_blocks_contact_form_kind" AS ENUM('quote', 'question', 'repair');
  CREATE TYPE "public"."enum_pages_blocks_contact_form_tone" AS ENUM('paper', 'white');
  CREATE TYPE "public"."enum__pages_v_blocks_wizard_tone" AS ENUM('paper', 'white');
  CREATE TYPE "public"."enum__pages_v_blocks_contact_form_kind" AS ENUM('quote', 'question', 'repair');
  CREATE TYPE "public"."enum__pages_v_blocks_contact_form_tone" AS ENUM('paper', 'white');
  CREATE TYPE "public"."enum_services_wizard_results" AS ENUM('aerio-diamerisma', 'aerio-polykatoikia', 'aerio-monokatoikia', 'aerio-epaggelmatikos', 'syntirisi', 'vlavi-thermansis', 'metatropi', 'antikatastasi', 'nea-thermansi', 'vlavi-ydravlikon', 'anakainisi', 'zesto-nero');
  CREATE TYPE "public"."enum__services_v_version_wizard_results" AS ENUM('aerio-diamerisma', 'aerio-polykatoikia', 'aerio-monokatoikia', 'aerio-epaggelmatikos', 'syntirisi', 'vlavi-thermansis', 'metatropi', 'antikatastasi', 'nea-thermansi', 'vlavi-ydravlikon', 'anakainisi', 'zesto-nero');
  CREATE TABLE "pages_blocks_wizard" (
  	"_order" integer NOT NULL,
  	"_parent_id" integer NOT NULL,
  	"_path" text NOT NULL,
  	"id" varchar PRIMARY KEY NOT NULL,
  	"title" varchar DEFAULT 'Δεν ξέρετε τι χρειάζεστε;',
  	"intro" varchar DEFAULT 'Απαντήστε σε δύο ή τρεις απλές ερωτήσεις και θα σας πούμε ποια υπηρεσία σας ταιριάζει.',
  	"tone" "enum_pages_blocks_wizard_tone" DEFAULT 'white',
  	"block_name" varchar
  );
  
  CREATE TABLE "pages_blocks_contact_form" (
  	"_order" integer NOT NULL,
  	"_parent_id" integer NOT NULL,
  	"_path" text NOT NULL,
  	"id" varchar PRIMARY KEY NOT NULL,
  	"title" varchar DEFAULT 'Στείλτε μας μήνυμα',
  	"intro" varchar,
  	"kind" "enum_pages_blocks_contact_form_kind" DEFAULT 'quote',
  	"tone" "enum_pages_blocks_contact_form_tone" DEFAULT 'paper',
  	"block_name" varchar
  );
  
  CREATE TABLE "_pages_v_blocks_wizard" (
  	"_order" integer NOT NULL,
  	"_parent_id" integer NOT NULL,
  	"_path" text NOT NULL,
  	"id" serial PRIMARY KEY NOT NULL,
  	"title" varchar DEFAULT 'Δεν ξέρετε τι χρειάζεστε;',
  	"intro" varchar DEFAULT 'Απαντήστε σε δύο ή τρεις απλές ερωτήσεις και θα σας πούμε ποια υπηρεσία σας ταιριάζει.',
  	"tone" "enum__pages_v_blocks_wizard_tone" DEFAULT 'white',
  	"_uuid" varchar,
  	"block_name" varchar
  );
  
  CREATE TABLE "_pages_v_blocks_contact_form" (
  	"_order" integer NOT NULL,
  	"_parent_id" integer NOT NULL,
  	"_path" text NOT NULL,
  	"id" serial PRIMARY KEY NOT NULL,
  	"title" varchar DEFAULT 'Στείλτε μας μήνυμα',
  	"intro" varchar,
  	"kind" "enum__pages_v_blocks_contact_form_kind" DEFAULT 'quote',
  	"tone" "enum__pages_v_blocks_contact_form_tone" DEFAULT 'paper',
  	"_uuid" varchar,
  	"block_name" varchar
  );
  
  CREATE TABLE "services_wizard_results" (
  	"order" integer NOT NULL,
  	"parent_id" integer NOT NULL,
  	"value" "enum_services_wizard_results",
  	"id" serial PRIMARY KEY NOT NULL
  );
  
  CREATE TABLE "_services_v_version_wizard_results" (
  	"order" integer NOT NULL,
  	"parent_id" integer NOT NULL,
  	"value" "enum__services_v_version_wizard_results",
  	"id" serial PRIMARY KEY NOT NULL
  );
  
  ALTER TABLE "pages_blocks_wizard" ADD CONSTRAINT "pages_blocks_wizard_parent_id_fk" FOREIGN KEY ("_parent_id") REFERENCES "public"."pages"("id") ON DELETE cascade ON UPDATE no action;
  ALTER TABLE "pages_blocks_contact_form" ADD CONSTRAINT "pages_blocks_contact_form_parent_id_fk" FOREIGN KEY ("_parent_id") REFERENCES "public"."pages"("id") ON DELETE cascade ON UPDATE no action;
  ALTER TABLE "_pages_v_blocks_wizard" ADD CONSTRAINT "_pages_v_blocks_wizard_parent_id_fk" FOREIGN KEY ("_parent_id") REFERENCES "public"."_pages_v"("id") ON DELETE cascade ON UPDATE no action;
  ALTER TABLE "_pages_v_blocks_contact_form" ADD CONSTRAINT "_pages_v_blocks_contact_form_parent_id_fk" FOREIGN KEY ("_parent_id") REFERENCES "public"."_pages_v"("id") ON DELETE cascade ON UPDATE no action;
  ALTER TABLE "services_wizard_results" ADD CONSTRAINT "services_wizard_results_parent_fk" FOREIGN KEY ("parent_id") REFERENCES "public"."services"("id") ON DELETE cascade ON UPDATE no action;
  ALTER TABLE "_services_v_version_wizard_results" ADD CONSTRAINT "_services_v_version_wizard_results_parent_fk" FOREIGN KEY ("parent_id") REFERENCES "public"."_services_v"("id") ON DELETE cascade ON UPDATE no action;
  CREATE INDEX "pages_blocks_wizard_order_idx" ON "pages_blocks_wizard" USING btree ("_order");
  CREATE INDEX "pages_blocks_wizard_parent_id_idx" ON "pages_blocks_wizard" USING btree ("_parent_id");
  CREATE INDEX "pages_blocks_wizard_path_idx" ON "pages_blocks_wizard" USING btree ("_path");
  CREATE INDEX "pages_blocks_contact_form_order_idx" ON "pages_blocks_contact_form" USING btree ("_order");
  CREATE INDEX "pages_blocks_contact_form_parent_id_idx" ON "pages_blocks_contact_form" USING btree ("_parent_id");
  CREATE INDEX "pages_blocks_contact_form_path_idx" ON "pages_blocks_contact_form" USING btree ("_path");
  CREATE INDEX "_pages_v_blocks_wizard_order_idx" ON "_pages_v_blocks_wizard" USING btree ("_order");
  CREATE INDEX "_pages_v_blocks_wizard_parent_id_idx" ON "_pages_v_blocks_wizard" USING btree ("_parent_id");
  CREATE INDEX "_pages_v_blocks_wizard_path_idx" ON "_pages_v_blocks_wizard" USING btree ("_path");
  CREATE INDEX "_pages_v_blocks_contact_form_order_idx" ON "_pages_v_blocks_contact_form" USING btree ("_order");
  CREATE INDEX "_pages_v_blocks_contact_form_parent_id_idx" ON "_pages_v_blocks_contact_form" USING btree ("_parent_id");
  CREATE INDEX "_pages_v_blocks_contact_form_path_idx" ON "_pages_v_blocks_contact_form" USING btree ("_path");
  CREATE INDEX "services_wizard_results_order_idx" ON "services_wizard_results" USING btree ("order");
  CREATE INDEX "services_wizard_results_parent_idx" ON "services_wizard_results" USING btree ("parent_id");
  CREATE INDEX "_services_v_version_wizard_results_order_idx" ON "_services_v_version_wizard_results" USING btree ("order");
  CREATE INDEX "_services_v_version_wizard_results_parent_idx" ON "_services_v_version_wizard_results" USING btree ("parent_id");`)
}

export async function down({ db, payload, req }: MigrateDownArgs): Promise<void> {
  await db.execute(sql`
   DROP TABLE "pages_blocks_wizard" CASCADE;
  DROP TABLE "pages_blocks_contact_form" CASCADE;
  DROP TABLE "_pages_v_blocks_wizard" CASCADE;
  DROP TABLE "_pages_v_blocks_contact_form" CASCADE;
  DROP TABLE "services_wizard_results" CASCADE;
  DROP TABLE "_services_v_version_wizard_results" CASCADE;
  DROP TYPE "public"."enum_pages_blocks_wizard_tone";
  DROP TYPE "public"."enum_pages_blocks_contact_form_kind";
  DROP TYPE "public"."enum_pages_blocks_contact_form_tone";
  DROP TYPE "public"."enum__pages_v_blocks_wizard_tone";
  DROP TYPE "public"."enum__pages_v_blocks_contact_form_kind";
  DROP TYPE "public"."enum__pages_v_blocks_contact_form_tone";
  DROP TYPE "public"."enum_services_wizard_results";
  DROP TYPE "public"."enum__services_v_version_wizard_results";`)
}

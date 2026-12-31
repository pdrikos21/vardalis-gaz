import { MigrateUpArgs, MigrateDownArgs, sql } from '@payloadcms/db-postgres'

export async function up({ db, payload, req }: MigrateUpArgs): Promise<void> {
  await db.execute(sql`
   CREATE TYPE "public"."enum_pages_blocks_category_cards_items_icon" AS ENUM('flame', 'radiator', 'snowflake', 'faucet', 'boiler', 'pipe', 'wrench', 'shield');
  CREATE TYPE "public"."enum_pages_blocks_category_cards_tone" AS ENUM('paper', 'white', 'night');
  CREATE TYPE "public"."enum__pages_v_blocks_category_cards_items_icon" AS ENUM('flame', 'radiator', 'snowflake', 'faucet', 'boiler', 'pipe', 'wrench', 'shield');
  CREATE TYPE "public"."enum__pages_v_blocks_category_cards_tone" AS ENUM('paper', 'white', 'night');
  CREATE TABLE "pages_blocks_category_cards_items" (
  	"_order" integer NOT NULL,
  	"_parent_id" varchar NOT NULL,
  	"id" varchar PRIMARY KEY NOT NULL,
  	"category_id" integer,
  	"icon" "enum_pages_blocks_category_cards_items_icon" DEFAULT 'flame'
  );
  
  CREATE TABLE "pages_blocks_category_cards" (
  	"_order" integer NOT NULL,
  	"_parent_id" integer NOT NULL,
  	"_path" text NOT NULL,
  	"id" varchar PRIMARY KEY NOT NULL,
  	"title" varchar,
  	"intro" varchar,
  	"tone" "enum_pages_blocks_category_cards_tone" DEFAULT 'white',
  	"block_name" varchar
  );
  
  CREATE TABLE "_pages_v_blocks_category_cards_items" (
  	"_order" integer NOT NULL,
  	"_parent_id" integer NOT NULL,
  	"id" serial PRIMARY KEY NOT NULL,
  	"category_id" integer,
  	"icon" "enum__pages_v_blocks_category_cards_items_icon" DEFAULT 'flame',
  	"_uuid" varchar
  );
  
  CREATE TABLE "_pages_v_blocks_category_cards" (
  	"_order" integer NOT NULL,
  	"_parent_id" integer NOT NULL,
  	"_path" text NOT NULL,
  	"id" serial PRIMARY KEY NOT NULL,
  	"title" varchar,
  	"intro" varchar,
  	"tone" "enum__pages_v_blocks_category_cards_tone" DEFAULT 'white',
  	"_uuid" varchar,
  	"block_name" varchar
  );
  
  CREATE TABLE "services_steps" (
  	"_order" integer NOT NULL,
  	"_parent_id" integer NOT NULL,
  	"id" varchar PRIMARY KEY NOT NULL,
  	"title" varchar,
  	"text" varchar
  );
  
  CREATE TABLE "_services_v_version_steps" (
  	"_order" integer NOT NULL,
  	"_parent_id" integer NOT NULL,
  	"id" serial PRIMARY KEY NOT NULL,
  	"title" varchar,
  	"text" varchar,
  	"_uuid" varchar
  );
  
  ALTER TABLE "inquiries" ADD COLUMN "request_id" varchar;
  ALTER TABLE "pages_blocks_hero" ADD COLUMN "mobile_image_id" integer;
  ALTER TABLE "_pages_v_blocks_hero" ADD COLUMN "mobile_image_id" integer;
  ALTER TABLE "services" ADD COLUMN "technical_diagram_id" integer;
  ALTER TABLE "services" ADD COLUMN "diagram_caption" varchar DEFAULT 'Ενδεικτικό σχέδιο';
  ALTER TABLE "_services_v" ADD COLUMN "version_technical_diagram_id" integer;
  ALTER TABLE "_services_v" ADD COLUMN "version_diagram_caption" varchar DEFAULT 'Ενδεικτικό σχέδιο';
  ALTER TABLE "pages_blocks_category_cards_items" ADD CONSTRAINT "pages_blocks_category_cards_items_parent_id_fk" FOREIGN KEY ("_parent_id") REFERENCES "public"."pages_blocks_category_cards"("id") ON DELETE cascade ON UPDATE no action;
  ALTER TABLE "pages_blocks_category_cards_items" ADD CONSTRAINT "pages_blocks_category_cards_items_category_id_servi_2275fbaa_fk" FOREIGN KEY ("category_id") REFERENCES "public"."service_categories"("id") ON DELETE set null ON UPDATE no action;
  ALTER TABLE "pages_blocks_category_cards" ADD CONSTRAINT "pages_blocks_category_cards_parent_id_fk" FOREIGN KEY ("_parent_id") REFERENCES "public"."pages"("id") ON DELETE cascade ON UPDATE no action;
  ALTER TABLE "_pages_v_blocks_category_cards_items" ADD CONSTRAINT "_pages_v_blocks_category_cards_items_parent_id_fk" FOREIGN KEY ("_parent_id") REFERENCES "public"."_pages_v_blocks_category_cards"("id") ON DELETE cascade ON UPDATE no action;
  ALTER TABLE "_pages_v_blocks_category_cards_items" ADD CONSTRAINT "_pages_v_blocks_category_cards_items_category_id_se_882f416e_fk" FOREIGN KEY ("category_id") REFERENCES "public"."service_categories"("id") ON DELETE set null ON UPDATE no action;
  ALTER TABLE "_pages_v_blocks_category_cards" ADD CONSTRAINT "_pages_v_blocks_category_cards_parent_id_fk" FOREIGN KEY ("_parent_id") REFERENCES "public"."_pages_v"("id") ON DELETE cascade ON UPDATE no action;
  ALTER TABLE "services_steps" ADD CONSTRAINT "services_steps_parent_id_fk" FOREIGN KEY ("_parent_id") REFERENCES "public"."services"("id") ON DELETE cascade ON UPDATE no action;
  ALTER TABLE "_services_v_version_steps" ADD CONSTRAINT "_services_v_version_steps_parent_id_fk" FOREIGN KEY ("_parent_id") REFERENCES "public"."_services_v"("id") ON DELETE cascade ON UPDATE no action;
  CREATE INDEX "pages_blocks_category_cards_items_order_idx" ON "pages_blocks_category_cards_items" USING btree ("_order");
  CREATE INDEX "pages_blocks_category_cards_items_parent_id_idx" ON "pages_blocks_category_cards_items" USING btree ("_parent_id");
  CREATE INDEX "pages_blocks_category_cards_items_category_idx" ON "pages_blocks_category_cards_items" USING btree ("category_id");
  CREATE INDEX "pages_blocks_category_cards_order_idx" ON "pages_blocks_category_cards" USING btree ("_order");
  CREATE INDEX "pages_blocks_category_cards_parent_id_idx" ON "pages_blocks_category_cards" USING btree ("_parent_id");
  CREATE INDEX "pages_blocks_category_cards_path_idx" ON "pages_blocks_category_cards" USING btree ("_path");
  CREATE INDEX "_pages_v_blocks_category_cards_items_order_idx" ON "_pages_v_blocks_category_cards_items" USING btree ("_order");
  CREATE INDEX "_pages_v_blocks_category_cards_items_parent_id_idx" ON "_pages_v_blocks_category_cards_items" USING btree ("_parent_id");
  CREATE INDEX "_pages_v_blocks_category_cards_items_category_idx" ON "_pages_v_blocks_category_cards_items" USING btree ("category_id");
  CREATE INDEX "_pages_v_blocks_category_cards_order_idx" ON "_pages_v_blocks_category_cards" USING btree ("_order");
  CREATE INDEX "_pages_v_blocks_category_cards_parent_id_idx" ON "_pages_v_blocks_category_cards" USING btree ("_parent_id");
  CREATE INDEX "_pages_v_blocks_category_cards_path_idx" ON "_pages_v_blocks_category_cards" USING btree ("_path");
  CREATE INDEX "services_steps_order_idx" ON "services_steps" USING btree ("_order");
  CREATE INDEX "services_steps_parent_id_idx" ON "services_steps" USING btree ("_parent_id");
  CREATE INDEX "_services_v_version_steps_order_idx" ON "_services_v_version_steps" USING btree ("_order");
  CREATE INDEX "_services_v_version_steps_parent_id_idx" ON "_services_v_version_steps" USING btree ("_parent_id");
  ALTER TABLE "pages_blocks_hero" ADD CONSTRAINT "pages_blocks_hero_mobile_image_id_media_id_fk" FOREIGN KEY ("mobile_image_id") REFERENCES "public"."media"("id") ON DELETE set null ON UPDATE no action;
  ALTER TABLE "_pages_v_blocks_hero" ADD CONSTRAINT "_pages_v_blocks_hero_mobile_image_id_media_id_fk" FOREIGN KEY ("mobile_image_id") REFERENCES "public"."media"("id") ON DELETE set null ON UPDATE no action;
  ALTER TABLE "services" ADD CONSTRAINT "services_technical_diagram_id_media_id_fk" FOREIGN KEY ("technical_diagram_id") REFERENCES "public"."media"("id") ON DELETE set null ON UPDATE no action;
  ALTER TABLE "_services_v" ADD CONSTRAINT "_services_v_version_technical_diagram_id_media_id_fk" FOREIGN KEY ("version_technical_diagram_id") REFERENCES "public"."media"("id") ON DELETE set null ON UPDATE no action;
  CREATE UNIQUE INDEX "inquiries_request_id_idx" ON "inquiries" USING btree ("request_id");
  CREATE INDEX "pages_blocks_hero_mobile_image_idx" ON "pages_blocks_hero" USING btree ("mobile_image_id");
  CREATE INDEX "_pages_v_blocks_hero_mobile_image_idx" ON "_pages_v_blocks_hero" USING btree ("mobile_image_id");
  CREATE INDEX "services_technical_diagram_idx" ON "services" USING btree ("technical_diagram_id");
  CREATE INDEX "_services_v_version_version_technical_diagram_idx" ON "_services_v" USING btree ("version_technical_diagram_id");`)
}

export async function down({ db, payload, req }: MigrateDownArgs): Promise<void> {
  await db.execute(sql`
   ALTER TABLE "pages_blocks_category_cards_items" DISABLE ROW LEVEL SECURITY;
  ALTER TABLE "pages_blocks_category_cards" DISABLE ROW LEVEL SECURITY;
  ALTER TABLE "_pages_v_blocks_category_cards_items" DISABLE ROW LEVEL SECURITY;
  ALTER TABLE "_pages_v_blocks_category_cards" DISABLE ROW LEVEL SECURITY;
  ALTER TABLE "services_steps" DISABLE ROW LEVEL SECURITY;
  ALTER TABLE "_services_v_version_steps" DISABLE ROW LEVEL SECURITY;
  DROP TABLE "pages_blocks_category_cards_items" CASCADE;
  DROP TABLE "pages_blocks_category_cards" CASCADE;
  DROP TABLE "_pages_v_blocks_category_cards_items" CASCADE;
  DROP TABLE "_pages_v_blocks_category_cards" CASCADE;
  DROP TABLE "services_steps" CASCADE;
  DROP TABLE "_services_v_version_steps" CASCADE;
  ALTER TABLE "pages_blocks_hero" DROP CONSTRAINT "pages_blocks_hero_mobile_image_id_media_id_fk";
  
  ALTER TABLE "_pages_v_blocks_hero" DROP CONSTRAINT "_pages_v_blocks_hero_mobile_image_id_media_id_fk";
  
  ALTER TABLE "services" DROP CONSTRAINT "services_technical_diagram_id_media_id_fk";
  
  ALTER TABLE "_services_v" DROP CONSTRAINT "_services_v_version_technical_diagram_id_media_id_fk";
  
  DROP INDEX "inquiries_request_id_idx";
  DROP INDEX "pages_blocks_hero_mobile_image_idx";
  DROP INDEX "_pages_v_blocks_hero_mobile_image_idx";
  DROP INDEX "services_technical_diagram_idx";
  DROP INDEX "_services_v_version_version_technical_diagram_idx";
  ALTER TABLE "inquiries" DROP COLUMN "request_id";
  ALTER TABLE "pages_blocks_hero" DROP COLUMN "mobile_image_id";
  ALTER TABLE "_pages_v_blocks_hero" DROP COLUMN "mobile_image_id";
  ALTER TABLE "services" DROP COLUMN "technical_diagram_id";
  ALTER TABLE "services" DROP COLUMN "diagram_caption";
  ALTER TABLE "_services_v" DROP COLUMN "version_technical_diagram_id";
  ALTER TABLE "_services_v" DROP COLUMN "version_diagram_caption";
  DROP TYPE "public"."enum_pages_blocks_category_cards_items_icon";
  DROP TYPE "public"."enum_pages_blocks_category_cards_tone";
  DROP TYPE "public"."enum__pages_v_blocks_category_cards_items_icon";
  DROP TYPE "public"."enum__pages_v_blocks_category_cards_tone";`)
}

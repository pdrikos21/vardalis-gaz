import { MigrateUpArgs, MigrateDownArgs, sql } from '@payloadcms/db-postgres'

export async function up({ db, payload, req }: MigrateUpArgs): Promise<void> {
  await db.execute(sql`
   CREATE TYPE "public"."enum_pages_blocks_hero_hotspots_part" AS ENUM('boiler', 'pump', 'vessel', 'gauge', 'gasValve', 'pipes');
  CREATE TYPE "public"."enum_pages_blocks_hero_visual" AS ENUM('image', 'engine', 'blueprint');
  CREATE TYPE "public"."enum_pages_blocks_stats_items_source" AS ENUM('manual', 'years', 'projects', 'services', 'suppliers');
  CREATE TYPE "public"."enum__pages_v_blocks_hero_hotspots_part" AS ENUM('boiler', 'pump', 'vessel', 'gauge', 'gasValve', 'pipes');
  CREATE TYPE "public"."enum__pages_v_blocks_hero_visual" AS ENUM('image', 'engine', 'blueprint');
  CREATE TYPE "public"."enum__pages_v_blocks_stats_items_source" AS ENUM('manual', 'years', 'projects', 'services', 'suppliers');
  CREATE TYPE "public"."enum_projects_gallery_stage" AS ENUM('before', 'during', 'after');
  CREATE TYPE "public"."enum__projects_v_version_gallery_stage" AS ENUM('before', 'during', 'after');
  CREATE TYPE "public"."enum_testimonials_source" AS ENUM('direct', 'google');
  ALTER TYPE "public"."enum_pages_blocks_testimonials_source" ADD VALUE 'featured' BEFORE 'manual';
  ALTER TYPE "public"."enum__pages_v_blocks_testimonials_source" ADD VALUE 'featured' BEFORE 'manual';
  CREATE TABLE "pages_blocks_hero_hotspots" (
  	"_order" integer NOT NULL,
  	"_parent_id" varchar NOT NULL,
  	"id" varchar PRIMARY KEY NOT NULL,
  	"part" "enum_pages_blocks_hero_hotspots_part",
  	"title" varchar,
  	"text" varchar
  );
  
  CREATE TABLE "_pages_v_blocks_hero_hotspots" (
  	"_order" integer NOT NULL,
  	"_parent_id" integer NOT NULL,
  	"id" serial PRIMARY KEY NOT NULL,
  	"part" "enum__pages_v_blocks_hero_hotspots_part",
  	"title" varchar,
  	"text" varchar,
  	"_uuid" varchar
  );
  
  CREATE TABLE "services_diagram_points" (
  	"_order" integer NOT NULL,
  	"_parent_id" integer NOT NULL,
  	"id" varchar PRIMARY KEY NOT NULL,
  	"x" numeric,
  	"y" numeric,
  	"title" varchar,
  	"text" varchar
  );
  
  CREATE TABLE "_services_v_version_diagram_points" (
  	"_order" integer NOT NULL,
  	"_parent_id" integer NOT NULL,
  	"id" serial PRIMARY KEY NOT NULL,
  	"x" numeric,
  	"y" numeric,
  	"title" varchar,
  	"text" varchar,
  	"_uuid" varchar
  );
  
  CREATE TABLE "projects_metrics" (
  	"_order" integer NOT NULL,
  	"_parent_id" integer NOT NULL,
  	"id" varchar PRIMARY KEY NOT NULL,
  	"label" varchar,
  	"value" numeric,
  	"unit" varchar,
  	"source" varchar
  );
  
  CREATE TABLE "projects_phases" (
  	"_order" integer NOT NULL,
  	"_parent_id" integer NOT NULL,
  	"id" varchar PRIMARY KEY NOT NULL,
  	"title" varchar,
  	"duration" varchar,
  	"text" varchar
  );
  
  CREATE TABLE "_projects_v_version_metrics" (
  	"_order" integer NOT NULL,
  	"_parent_id" integer NOT NULL,
  	"id" serial PRIMARY KEY NOT NULL,
  	"label" varchar,
  	"value" numeric,
  	"unit" varchar,
  	"source" varchar,
  	"_uuid" varchar
  );
  
  CREATE TABLE "_projects_v_version_phases" (
  	"_order" integer NOT NULL,
  	"_parent_id" integer NOT NULL,
  	"id" serial PRIMARY KEY NOT NULL,
  	"title" varchar,
  	"duration" varchar,
  	"text" varchar,
  	"_uuid" varchar
  );
  
  ALTER TABLE "pages_blocks_hero" ADD COLUMN "visual" "enum_pages_blocks_hero_visual" DEFAULT 'image';
  ALTER TABLE "pages_blocks_stats_items" ADD COLUMN "source" "enum_pages_blocks_stats_items_source" DEFAULT 'manual';
  ALTER TABLE "pages_blocks_testimonials" ADD COLUMN "show_review_link" boolean DEFAULT true;
  ALTER TABLE "pages_blocks_timeline_items" ADD COLUMN "image_id" integer;
  ALTER TABLE "_pages_v_blocks_hero" ADD COLUMN "visual" "enum__pages_v_blocks_hero_visual" DEFAULT 'image';
  ALTER TABLE "_pages_v_blocks_stats_items" ADD COLUMN "source" "enum__pages_v_blocks_stats_items_source" DEFAULT 'manual';
  ALTER TABLE "_pages_v_blocks_testimonials" ADD COLUMN "show_review_link" boolean DEFAULT true;
  ALTER TABLE "_pages_v_blocks_timeline_items" ADD COLUMN "image_id" integer;
  ALTER TABLE "projects_gallery" ADD COLUMN "stage" "enum_projects_gallery_stage";
  ALTER TABLE "projects" ADD COLUMN "duration_days" numeric;
  ALTER TABLE "projects" ADD COLUMN "area_sqm" numeric;
  ALTER TABLE "projects" ADD COLUMN "overview" varchar;
  ALTER TABLE "projects" ADD COLUMN "challenge" varchar;
  ALTER TABLE "projects" ADD COLUMN "solution" varchar;
  ALTER TABLE "projects" ADD COLUMN "results" varchar;
  ALTER TABLE "projects_rels" ADD COLUMN "suppliers_id" integer;
  ALTER TABLE "_projects_v_version_gallery" ADD COLUMN "stage" "enum__projects_v_version_gallery_stage";
  ALTER TABLE "_projects_v" ADD COLUMN "version_duration_days" numeric;
  ALTER TABLE "_projects_v" ADD COLUMN "version_area_sqm" numeric;
  ALTER TABLE "_projects_v" ADD COLUMN "version_overview" varchar;
  ALTER TABLE "_projects_v" ADD COLUMN "version_challenge" varchar;
  ALTER TABLE "_projects_v" ADD COLUMN "version_solution" varchar;
  ALTER TABLE "_projects_v" ADD COLUMN "version_results" varchar;
  ALTER TABLE "_projects_v_rels" ADD COLUMN "suppliers_id" integer;
  ALTER TABLE "testimonials" ADD COLUMN "rating" numeric;
  ALTER TABLE "testimonials" ADD COLUMN "source" "enum_testimonials_source" DEFAULT 'direct';
  ALTER TABLE "testimonials" ADD COLUMN "published_at" timestamp(3) with time zone;
  ALTER TABLE "testimonials" ADD COLUMN "source_url" varchar;
  ALTER TABLE "testimonials" ADD COLUMN "project_id" integer;
  ALTER TABLE "testimonials" ADD COLUMN "featured" boolean DEFAULT false;
  ALTER TABLE "media" ADD COLUMN "blur_data_u_r_l" varchar;
  ALTER TABLE "media" ADD COLUMN "sizes_small_url" varchar;
  ALTER TABLE "media" ADD COLUMN "sizes_small_width" numeric;
  ALTER TABLE "media" ADD COLUMN "sizes_small_height" numeric;
  ALTER TABLE "media" ADD COLUMN "sizes_small_mime_type" varchar;
  ALTER TABLE "media" ADD COLUMN "sizes_small_filesize" numeric;
  ALTER TABLE "media" ADD COLUMN "sizes_small_filename" varchar;
  ALTER TABLE "media" ADD COLUMN "sizes_medium_url" varchar;
  ALTER TABLE "media" ADD COLUMN "sizes_medium_width" numeric;
  ALTER TABLE "media" ADD COLUMN "sizes_medium_height" numeric;
  ALTER TABLE "media" ADD COLUMN "sizes_medium_mime_type" varchar;
  ALTER TABLE "media" ADD COLUMN "sizes_medium_filesize" numeric;
  ALTER TABLE "media" ADD COLUMN "sizes_medium_filename" varchar;
  ALTER TABLE "media" ADD COLUMN "sizes_large_url" varchar;
  ALTER TABLE "media" ADD COLUMN "sizes_large_width" numeric;
  ALTER TABLE "media" ADD COLUMN "sizes_large_height" numeric;
  ALTER TABLE "media" ADD COLUMN "sizes_large_mime_type" varchar;
  ALTER TABLE "media" ADD COLUMN "sizes_large_filesize" numeric;
  ALTER TABLE "media" ADD COLUMN "sizes_large_filename" varchar;
  ALTER TABLE "media" ADD COLUMN "sizes_hero_url" varchar;
  ALTER TABLE "media" ADD COLUMN "sizes_hero_width" numeric;
  ALTER TABLE "media" ADD COLUMN "sizes_hero_height" numeric;
  ALTER TABLE "media" ADD COLUMN "sizes_hero_mime_type" varchar;
  ALTER TABLE "media" ADD COLUMN "sizes_hero_filesize" numeric;
  ALTER TABLE "media" ADD COLUMN "sizes_hero_filename" varchar;
  ALTER TABLE "media" ADD COLUMN "sizes_fullscreen_url" varchar;
  ALTER TABLE "media" ADD COLUMN "sizes_fullscreen_width" numeric;
  ALTER TABLE "media" ADD COLUMN "sizes_fullscreen_height" numeric;
  ALTER TABLE "media" ADD COLUMN "sizes_fullscreen_mime_type" varchar;
  ALTER TABLE "media" ADD COLUMN "sizes_fullscreen_filesize" numeric;
  ALTER TABLE "media" ADD COLUMN "sizes_fullscreen_filename" varchar;
  ALTER TABLE "contact" ADD COLUMN "company_founded_year" numeric;
  ALTER TABLE "contact" ADD COLUMN "company_founded_on" timestamp(3) with time zone;
  ALTER TABLE "contact" ADD COLUMN "company_review_url" varchar;
  ALTER TABLE "pages_blocks_hero_hotspots" ADD CONSTRAINT "pages_blocks_hero_hotspots_parent_id_fk" FOREIGN KEY ("_parent_id") REFERENCES "public"."pages_blocks_hero"("id") ON DELETE cascade ON UPDATE no action;
  ALTER TABLE "_pages_v_blocks_hero_hotspots" ADD CONSTRAINT "_pages_v_blocks_hero_hotspots_parent_id_fk" FOREIGN KEY ("_parent_id") REFERENCES "public"."_pages_v_blocks_hero"("id") ON DELETE cascade ON UPDATE no action;
  ALTER TABLE "services_diagram_points" ADD CONSTRAINT "services_diagram_points_parent_id_fk" FOREIGN KEY ("_parent_id") REFERENCES "public"."services"("id") ON DELETE cascade ON UPDATE no action;
  ALTER TABLE "_services_v_version_diagram_points" ADD CONSTRAINT "_services_v_version_diagram_points_parent_id_fk" FOREIGN KEY ("_parent_id") REFERENCES "public"."_services_v"("id") ON DELETE cascade ON UPDATE no action;
  ALTER TABLE "projects_metrics" ADD CONSTRAINT "projects_metrics_parent_id_fk" FOREIGN KEY ("_parent_id") REFERENCES "public"."projects"("id") ON DELETE cascade ON UPDATE no action;
  ALTER TABLE "projects_phases" ADD CONSTRAINT "projects_phases_parent_id_fk" FOREIGN KEY ("_parent_id") REFERENCES "public"."projects"("id") ON DELETE cascade ON UPDATE no action;
  ALTER TABLE "_projects_v_version_metrics" ADD CONSTRAINT "_projects_v_version_metrics_parent_id_fk" FOREIGN KEY ("_parent_id") REFERENCES "public"."_projects_v"("id") ON DELETE cascade ON UPDATE no action;
  ALTER TABLE "_projects_v_version_phases" ADD CONSTRAINT "_projects_v_version_phases_parent_id_fk" FOREIGN KEY ("_parent_id") REFERENCES "public"."_projects_v"("id") ON DELETE cascade ON UPDATE no action;
  CREATE INDEX "pages_blocks_hero_hotspots_order_idx" ON "pages_blocks_hero_hotspots" USING btree ("_order");
  CREATE INDEX "pages_blocks_hero_hotspots_parent_id_idx" ON "pages_blocks_hero_hotspots" USING btree ("_parent_id");
  CREATE INDEX "_pages_v_blocks_hero_hotspots_order_idx" ON "_pages_v_blocks_hero_hotspots" USING btree ("_order");
  CREATE INDEX "_pages_v_blocks_hero_hotspots_parent_id_idx" ON "_pages_v_blocks_hero_hotspots" USING btree ("_parent_id");
  CREATE INDEX "services_diagram_points_order_idx" ON "services_diagram_points" USING btree ("_order");
  CREATE INDEX "services_diagram_points_parent_id_idx" ON "services_diagram_points" USING btree ("_parent_id");
  CREATE INDEX "_services_v_version_diagram_points_order_idx" ON "_services_v_version_diagram_points" USING btree ("_order");
  CREATE INDEX "_services_v_version_diagram_points_parent_id_idx" ON "_services_v_version_diagram_points" USING btree ("_parent_id");
  CREATE INDEX "projects_metrics_order_idx" ON "projects_metrics" USING btree ("_order");
  CREATE INDEX "projects_metrics_parent_id_idx" ON "projects_metrics" USING btree ("_parent_id");
  CREATE INDEX "projects_phases_order_idx" ON "projects_phases" USING btree ("_order");
  CREATE INDEX "projects_phases_parent_id_idx" ON "projects_phases" USING btree ("_parent_id");
  CREATE INDEX "_projects_v_version_metrics_order_idx" ON "_projects_v_version_metrics" USING btree ("_order");
  CREATE INDEX "_projects_v_version_metrics_parent_id_idx" ON "_projects_v_version_metrics" USING btree ("_parent_id");
  CREATE INDEX "_projects_v_version_phases_order_idx" ON "_projects_v_version_phases" USING btree ("_order");
  CREATE INDEX "_projects_v_version_phases_parent_id_idx" ON "_projects_v_version_phases" USING btree ("_parent_id");
  ALTER TABLE "pages_blocks_timeline_items" ADD CONSTRAINT "pages_blocks_timeline_items_image_id_media_id_fk" FOREIGN KEY ("image_id") REFERENCES "public"."media"("id") ON DELETE set null ON UPDATE no action;
  ALTER TABLE "_pages_v_blocks_timeline_items" ADD CONSTRAINT "_pages_v_blocks_timeline_items_image_id_media_id_fk" FOREIGN KEY ("image_id") REFERENCES "public"."media"("id") ON DELETE set null ON UPDATE no action;
  ALTER TABLE "projects_rels" ADD CONSTRAINT "projects_rels_suppliers_fk" FOREIGN KEY ("suppliers_id") REFERENCES "public"."suppliers"("id") ON DELETE cascade ON UPDATE no action;
  ALTER TABLE "_projects_v_rels" ADD CONSTRAINT "_projects_v_rels_suppliers_fk" FOREIGN KEY ("suppliers_id") REFERENCES "public"."suppliers"("id") ON DELETE cascade ON UPDATE no action;
  ALTER TABLE "testimonials" ADD CONSTRAINT "testimonials_project_id_projects_id_fk" FOREIGN KEY ("project_id") REFERENCES "public"."projects"("id") ON DELETE set null ON UPDATE no action;
  CREATE INDEX "pages_blocks_timeline_items_image_idx" ON "pages_blocks_timeline_items" USING btree ("image_id");
  CREATE INDEX "_pages_v_blocks_timeline_items_image_idx" ON "_pages_v_blocks_timeline_items" USING btree ("image_id");
  CREATE INDEX "projects_rels_suppliers_id_idx" ON "projects_rels" USING btree ("suppliers_id");
  CREATE INDEX "_projects_v_rels_suppliers_id_idx" ON "_projects_v_rels" USING btree ("suppliers_id");
  CREATE INDEX "testimonials_project_idx" ON "testimonials" USING btree ("project_id");
  CREATE INDEX "media_sizes_small_sizes_small_filename_idx" ON "media" USING btree ("sizes_small_filename");
  CREATE INDEX "media_sizes_medium_sizes_medium_filename_idx" ON "media" USING btree ("sizes_medium_filename");
  CREATE INDEX "media_sizes_large_sizes_large_filename_idx" ON "media" USING btree ("sizes_large_filename");
  CREATE INDEX "media_sizes_hero_sizes_hero_filename_idx" ON "media" USING btree ("sizes_hero_filename");
  CREATE INDEX "media_sizes_fullscreen_sizes_fullscreen_filename_idx" ON "media" USING btree ("sizes_fullscreen_filename");`)
}

export async function down({ db, payload, req }: MigrateDownArgs): Promise<void> {
  await db.execute(sql`
   ALTER TABLE "pages_blocks_hero_hotspots" DISABLE ROW LEVEL SECURITY;
  ALTER TABLE "_pages_v_blocks_hero_hotspots" DISABLE ROW LEVEL SECURITY;
  ALTER TABLE "services_diagram_points" DISABLE ROW LEVEL SECURITY;
  ALTER TABLE "_services_v_version_diagram_points" DISABLE ROW LEVEL SECURITY;
  ALTER TABLE "projects_metrics" DISABLE ROW LEVEL SECURITY;
  ALTER TABLE "projects_phases" DISABLE ROW LEVEL SECURITY;
  ALTER TABLE "_projects_v_version_metrics" DISABLE ROW LEVEL SECURITY;
  ALTER TABLE "_projects_v_version_phases" DISABLE ROW LEVEL SECURITY;
  DROP TABLE "pages_blocks_hero_hotspots" CASCADE;
  DROP TABLE "_pages_v_blocks_hero_hotspots" CASCADE;
  DROP TABLE "services_diagram_points" CASCADE;
  DROP TABLE "_services_v_version_diagram_points" CASCADE;
  DROP TABLE "projects_metrics" CASCADE;
  DROP TABLE "projects_phases" CASCADE;
  DROP TABLE "_projects_v_version_metrics" CASCADE;
  DROP TABLE "_projects_v_version_phases" CASCADE;
  ALTER TABLE "pages_blocks_timeline_items" DROP CONSTRAINT "pages_blocks_timeline_items_image_id_media_id_fk";
  
  ALTER TABLE "_pages_v_blocks_timeline_items" DROP CONSTRAINT "_pages_v_blocks_timeline_items_image_id_media_id_fk";
  
  ALTER TABLE "projects_rels" DROP CONSTRAINT "projects_rels_suppliers_fk";
  
  ALTER TABLE "_projects_v_rels" DROP CONSTRAINT "_projects_v_rels_suppliers_fk";
  
  ALTER TABLE "testimonials" DROP CONSTRAINT "testimonials_project_id_projects_id_fk";
  
  ALTER TABLE "pages_blocks_testimonials" ALTER COLUMN "source" SET DATA TYPE text;
  ALTER TABLE "pages_blocks_testimonials" ALTER COLUMN "source" SET DEFAULT 'all'::text;
  DROP TYPE "public"."enum_pages_blocks_testimonials_source";
  CREATE TYPE "public"."enum_pages_blocks_testimonials_source" AS ENUM('all', 'manual');
  ALTER TABLE "pages_blocks_testimonials" ALTER COLUMN "source" SET DEFAULT 'all'::"public"."enum_pages_blocks_testimonials_source";
  ALTER TABLE "pages_blocks_testimonials" ALTER COLUMN "source" SET DATA TYPE "public"."enum_pages_blocks_testimonials_source" USING "source"::"public"."enum_pages_blocks_testimonials_source";
  ALTER TABLE "_pages_v_blocks_testimonials" ALTER COLUMN "source" SET DATA TYPE text;
  ALTER TABLE "_pages_v_blocks_testimonials" ALTER COLUMN "source" SET DEFAULT 'all'::text;
  DROP TYPE "public"."enum__pages_v_blocks_testimonials_source";
  CREATE TYPE "public"."enum__pages_v_blocks_testimonials_source" AS ENUM('all', 'manual');
  ALTER TABLE "_pages_v_blocks_testimonials" ALTER COLUMN "source" SET DEFAULT 'all'::"public"."enum__pages_v_blocks_testimonials_source";
  ALTER TABLE "_pages_v_blocks_testimonials" ALTER COLUMN "source" SET DATA TYPE "public"."enum__pages_v_blocks_testimonials_source" USING "source"::"public"."enum__pages_v_blocks_testimonials_source";
  DROP INDEX "pages_blocks_timeline_items_image_idx";
  DROP INDEX "_pages_v_blocks_timeline_items_image_idx";
  DROP INDEX "projects_rels_suppliers_id_idx";
  DROP INDEX "_projects_v_rels_suppliers_id_idx";
  DROP INDEX "testimonials_project_idx";
  DROP INDEX "media_sizes_small_sizes_small_filename_idx";
  DROP INDEX "media_sizes_medium_sizes_medium_filename_idx";
  DROP INDEX "media_sizes_large_sizes_large_filename_idx";
  DROP INDEX "media_sizes_hero_sizes_hero_filename_idx";
  DROP INDEX "media_sizes_fullscreen_sizes_fullscreen_filename_idx";
  ALTER TABLE "pages_blocks_hero" DROP COLUMN "visual";
  ALTER TABLE "pages_blocks_stats_items" DROP COLUMN "source";
  ALTER TABLE "pages_blocks_testimonials" DROP COLUMN "show_review_link";
  ALTER TABLE "pages_blocks_timeline_items" DROP COLUMN "image_id";
  ALTER TABLE "_pages_v_blocks_hero" DROP COLUMN "visual";
  ALTER TABLE "_pages_v_blocks_stats_items" DROP COLUMN "source";
  ALTER TABLE "_pages_v_blocks_testimonials" DROP COLUMN "show_review_link";
  ALTER TABLE "_pages_v_blocks_timeline_items" DROP COLUMN "image_id";
  ALTER TABLE "projects_gallery" DROP COLUMN "stage";
  ALTER TABLE "projects" DROP COLUMN "duration_days";
  ALTER TABLE "projects" DROP COLUMN "area_sqm";
  ALTER TABLE "projects" DROP COLUMN "overview";
  ALTER TABLE "projects" DROP COLUMN "challenge";
  ALTER TABLE "projects" DROP COLUMN "solution";
  ALTER TABLE "projects" DROP COLUMN "results";
  ALTER TABLE "projects_rels" DROP COLUMN "suppliers_id";
  ALTER TABLE "_projects_v_version_gallery" DROP COLUMN "stage";
  ALTER TABLE "_projects_v" DROP COLUMN "version_duration_days";
  ALTER TABLE "_projects_v" DROP COLUMN "version_area_sqm";
  ALTER TABLE "_projects_v" DROP COLUMN "version_overview";
  ALTER TABLE "_projects_v" DROP COLUMN "version_challenge";
  ALTER TABLE "_projects_v" DROP COLUMN "version_solution";
  ALTER TABLE "_projects_v" DROP COLUMN "version_results";
  ALTER TABLE "_projects_v_rels" DROP COLUMN "suppliers_id";
  ALTER TABLE "testimonials" DROP COLUMN "rating";
  ALTER TABLE "testimonials" DROP COLUMN "source";
  ALTER TABLE "testimonials" DROP COLUMN "published_at";
  ALTER TABLE "testimonials" DROP COLUMN "source_url";
  ALTER TABLE "testimonials" DROP COLUMN "project_id";
  ALTER TABLE "testimonials" DROP COLUMN "featured";
  ALTER TABLE "media" DROP COLUMN "blur_data_u_r_l";
  ALTER TABLE "media" DROP COLUMN "sizes_small_url";
  ALTER TABLE "media" DROP COLUMN "sizes_small_width";
  ALTER TABLE "media" DROP COLUMN "sizes_small_height";
  ALTER TABLE "media" DROP COLUMN "sizes_small_mime_type";
  ALTER TABLE "media" DROP COLUMN "sizes_small_filesize";
  ALTER TABLE "media" DROP COLUMN "sizes_small_filename";
  ALTER TABLE "media" DROP COLUMN "sizes_medium_url";
  ALTER TABLE "media" DROP COLUMN "sizes_medium_width";
  ALTER TABLE "media" DROP COLUMN "sizes_medium_height";
  ALTER TABLE "media" DROP COLUMN "sizes_medium_mime_type";
  ALTER TABLE "media" DROP COLUMN "sizes_medium_filesize";
  ALTER TABLE "media" DROP COLUMN "sizes_medium_filename";
  ALTER TABLE "media" DROP COLUMN "sizes_large_url";
  ALTER TABLE "media" DROP COLUMN "sizes_large_width";
  ALTER TABLE "media" DROP COLUMN "sizes_large_height";
  ALTER TABLE "media" DROP COLUMN "sizes_large_mime_type";
  ALTER TABLE "media" DROP COLUMN "sizes_large_filesize";
  ALTER TABLE "media" DROP COLUMN "sizes_large_filename";
  ALTER TABLE "media" DROP COLUMN "sizes_hero_url";
  ALTER TABLE "media" DROP COLUMN "sizes_hero_width";
  ALTER TABLE "media" DROP COLUMN "sizes_hero_height";
  ALTER TABLE "media" DROP COLUMN "sizes_hero_mime_type";
  ALTER TABLE "media" DROP COLUMN "sizes_hero_filesize";
  ALTER TABLE "media" DROP COLUMN "sizes_hero_filename";
  ALTER TABLE "media" DROP COLUMN "sizes_fullscreen_url";
  ALTER TABLE "media" DROP COLUMN "sizes_fullscreen_width";
  ALTER TABLE "media" DROP COLUMN "sizes_fullscreen_height";
  ALTER TABLE "media" DROP COLUMN "sizes_fullscreen_mime_type";
  ALTER TABLE "media" DROP COLUMN "sizes_fullscreen_filesize";
  ALTER TABLE "media" DROP COLUMN "sizes_fullscreen_filename";
  ALTER TABLE "contact" DROP COLUMN "company_founded_year";
  ALTER TABLE "contact" DROP COLUMN "company_founded_on";
  ALTER TABLE "contact" DROP COLUMN "company_review_url";
  DROP TYPE "public"."enum_pages_blocks_hero_hotspots_part";
  DROP TYPE "public"."enum_pages_blocks_hero_visual";
  DROP TYPE "public"."enum_pages_blocks_stats_items_source";
  DROP TYPE "public"."enum__pages_v_blocks_hero_hotspots_part";
  DROP TYPE "public"."enum__pages_v_blocks_hero_visual";
  DROP TYPE "public"."enum__pages_v_blocks_stats_items_source";
  DROP TYPE "public"."enum_projects_gallery_stage";
  DROP TYPE "public"."enum__projects_v_version_gallery_stage";
  DROP TYPE "public"."enum_testimonials_source";`)
}

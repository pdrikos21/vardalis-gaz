import { MigrateUpArgs, MigrateDownArgs, sql } from '@payloadcms/db-postgres'

export async function up({ db, payload, req }: MigrateUpArgs): Promise<void> {
  await db.execute(sql`
   CREATE TYPE "public"."enum_pages_blocks_savings_tone" AS ENUM('paper', 'white');
  CREATE TYPE "public"."enum__pages_v_blocks_savings_tone" AS ENUM('paper', 'white');
  CREATE TABLE "pages_blocks_savings" (
  	"_order" integer NOT NULL,
  	"_parent_id" integer NOT NULL,
  	"_path" text NOT NULL,
  	"id" varchar PRIMARY KEY NOT NULL,
  	"title" varchar DEFAULT 'Πόσα θα γλιτώνατε με φυσικό αέριο;',
  	"intro" varchar DEFAULT 'Βάλτε πόσο πετρέλαιο καίτε, πόσα πληρώνετε ή τα τετραγωνικά του σπιτιού σας. Ο υπολογισμός αλλάζει μπροστά σας.',
  	"service_id" integer,
  	"tone" "enum_pages_blocks_savings_tone" DEFAULT 'white',
  	"block_name" varchar
  );
  
  CREATE TABLE "_pages_v_blocks_savings" (
  	"_order" integer NOT NULL,
  	"_parent_id" integer NOT NULL,
  	"_path" text NOT NULL,
  	"id" serial PRIMARY KEY NOT NULL,
  	"title" varchar DEFAULT 'Πόσα θα γλιτώνατε με φυσικό αέριο;',
  	"intro" varchar DEFAULT 'Βάλτε πόσο πετρέλαιο καίτε, πόσα πληρώνετε ή τα τετραγωνικά του σπιτιού σας. Ο υπολογισμός αλλάζει μπροστά σας.',
  	"service_id" integer,
  	"tone" "enum__pages_v_blocks_savings_tone" DEFAULT 'white',
  	"_uuid" varchar,
  	"block_name" varchar
  );
  
  CREATE TABLE "savings" (
  	"id" serial PRIMARY KEY NOT NULL,
  	"oil_price" numeric DEFAULT 1.15 NOT NULL,
  	"gas_price" numeric DEFAULT 0.095 NOT NULL,
  	"gas_fixed" numeric DEFAULT 60 NOT NULL,
  	"conversion_cost" numeric DEFAULT 3500 NOT NULL,
  	"gas_efficiency" numeric DEFAULT 95 NOT NULL,
  	"oil_efficiency_neos" numeric DEFAULT 85 NOT NULL,
  	"oil_efficiency_mesaios" numeric DEFAULT 78 NOT NULL,
  	"oil_efficiency_palios" numeric DEFAULT 70 NOT NULL,
  	"demand_kali" numeric DEFAULT 60 NOT NULL,
  	"demand_metria" numeric DEFAULT 100 NOT NULL,
  	"demand_kaki" numeric DEFAULT 140 NOT NULL,
  	"updated_on" timestamp(3) with time zone,
  	"updated_at" timestamp(3) with time zone,
  	"created_at" timestamp(3) with time zone
  );
  
  ALTER TABLE "pages_blocks_savings" ADD CONSTRAINT "pages_blocks_savings_service_id_services_id_fk" FOREIGN KEY ("service_id") REFERENCES "public"."services"("id") ON DELETE set null ON UPDATE no action;
  ALTER TABLE "pages_blocks_savings" ADD CONSTRAINT "pages_blocks_savings_parent_id_fk" FOREIGN KEY ("_parent_id") REFERENCES "public"."pages"("id") ON DELETE cascade ON UPDATE no action;
  ALTER TABLE "_pages_v_blocks_savings" ADD CONSTRAINT "_pages_v_blocks_savings_service_id_services_id_fk" FOREIGN KEY ("service_id") REFERENCES "public"."services"("id") ON DELETE set null ON UPDATE no action;
  ALTER TABLE "_pages_v_blocks_savings" ADD CONSTRAINT "_pages_v_blocks_savings_parent_id_fk" FOREIGN KEY ("_parent_id") REFERENCES "public"."_pages_v"("id") ON DELETE cascade ON UPDATE no action;
  CREATE INDEX "pages_blocks_savings_order_idx" ON "pages_blocks_savings" USING btree ("_order");
  CREATE INDEX "pages_blocks_savings_parent_id_idx" ON "pages_blocks_savings" USING btree ("_parent_id");
  CREATE INDEX "pages_blocks_savings_path_idx" ON "pages_blocks_savings" USING btree ("_path");
  CREATE INDEX "pages_blocks_savings_service_idx" ON "pages_blocks_savings" USING btree ("service_id");
  CREATE INDEX "_pages_v_blocks_savings_order_idx" ON "_pages_v_blocks_savings" USING btree ("_order");
  CREATE INDEX "_pages_v_blocks_savings_parent_id_idx" ON "_pages_v_blocks_savings" USING btree ("_parent_id");
  CREATE INDEX "_pages_v_blocks_savings_path_idx" ON "_pages_v_blocks_savings" USING btree ("_path");
  CREATE INDEX "_pages_v_blocks_savings_service_idx" ON "_pages_v_blocks_savings" USING btree ("service_id");`)
}

export async function down({ db, payload, req }: MigrateDownArgs): Promise<void> {
  await db.execute(sql`
   DROP TABLE "pages_blocks_savings" CASCADE;
  DROP TABLE "_pages_v_blocks_savings" CASCADE;
  DROP TABLE "savings" CASCADE;
  DROP TYPE "public"."enum_pages_blocks_savings_tone";
  DROP TYPE "public"."enum__pages_v_blocks_savings_tone";`)
}

import { MigrateUpArgs, MigrateDownArgs, sql } from '@payloadcms/db-postgres'

export async function up({ db, payload, req }: MigrateUpArgs): Promise<void> {
  await db.execute(sql`
   CREATE TABLE "pages_blocks_gas_journey" (
  	"_order" integer NOT NULL,
  	"_parent_id" integer NOT NULL,
  	"_path" text NOT NULL,
  	"id" varchar PRIMARY KEY NOT NULL,
  	"title" varchar DEFAULT 'Από τον δρόμο ως το καλοριφέρ',
  	"intro" varchar DEFAULT 'Κατεβείτε τη σελίδα και δείτε πώς φτάνει το φυσικό αέριο στο σπίτι σας, βήμα βήμα.',
  	"dromos_title" varchar,
  	"dromos_service_id" integer,
  	"dromos_text" varchar,
  	"metritis_title" varchar,
  	"metritis_service_id" integer,
  	"metritis_text" varchar,
  	"solinoseis_title" varchar,
  	"solinoseis_service_id" integer,
  	"solinoseis_text" varchar,
  	"levitas_title" varchar,
  	"levitas_service_id" integer,
  	"levitas_text" varchar,
  	"thermansi_title" varchar,
  	"thermansi_service_id" integer,
  	"thermansi_text" varchar,
  	"block_name" varchar
  );
  
  CREATE TABLE "_pages_v_blocks_gas_journey" (
  	"_order" integer NOT NULL,
  	"_parent_id" integer NOT NULL,
  	"_path" text NOT NULL,
  	"id" serial PRIMARY KEY NOT NULL,
  	"title" varchar DEFAULT 'Από τον δρόμο ως το καλοριφέρ',
  	"intro" varchar DEFAULT 'Κατεβείτε τη σελίδα και δείτε πώς φτάνει το φυσικό αέριο στο σπίτι σας, βήμα βήμα.',
  	"dromos_title" varchar,
  	"dromos_service_id" integer,
  	"dromos_text" varchar,
  	"metritis_title" varchar,
  	"metritis_service_id" integer,
  	"metritis_text" varchar,
  	"solinoseis_title" varchar,
  	"solinoseis_service_id" integer,
  	"solinoseis_text" varchar,
  	"levitas_title" varchar,
  	"levitas_service_id" integer,
  	"levitas_text" varchar,
  	"thermansi_title" varchar,
  	"thermansi_service_id" integer,
  	"thermansi_text" varchar,
  	"_uuid" varchar,
  	"block_name" varchar
  );
  
  ALTER TABLE "pages_blocks_gas_journey" ADD CONSTRAINT "pages_blocks_gas_journey_dromos_service_id_services_id_fk" FOREIGN KEY ("dromos_service_id") REFERENCES "public"."services"("id") ON DELETE set null ON UPDATE no action;
  ALTER TABLE "pages_blocks_gas_journey" ADD CONSTRAINT "pages_blocks_gas_journey_metritis_service_id_services_id_fk" FOREIGN KEY ("metritis_service_id") REFERENCES "public"."services"("id") ON DELETE set null ON UPDATE no action;
  ALTER TABLE "pages_blocks_gas_journey" ADD CONSTRAINT "pages_blocks_gas_journey_solinoseis_service_id_services_id_fk" FOREIGN KEY ("solinoseis_service_id") REFERENCES "public"."services"("id") ON DELETE set null ON UPDATE no action;
  ALTER TABLE "pages_blocks_gas_journey" ADD CONSTRAINT "pages_blocks_gas_journey_levitas_service_id_services_id_fk" FOREIGN KEY ("levitas_service_id") REFERENCES "public"."services"("id") ON DELETE set null ON UPDATE no action;
  ALTER TABLE "pages_blocks_gas_journey" ADD CONSTRAINT "pages_blocks_gas_journey_thermansi_service_id_services_id_fk" FOREIGN KEY ("thermansi_service_id") REFERENCES "public"."services"("id") ON DELETE set null ON UPDATE no action;
  ALTER TABLE "pages_blocks_gas_journey" ADD CONSTRAINT "pages_blocks_gas_journey_parent_id_fk" FOREIGN KEY ("_parent_id") REFERENCES "public"."pages"("id") ON DELETE cascade ON UPDATE no action;
  ALTER TABLE "_pages_v_blocks_gas_journey" ADD CONSTRAINT "_pages_v_blocks_gas_journey_dromos_service_id_services_id_fk" FOREIGN KEY ("dromos_service_id") REFERENCES "public"."services"("id") ON DELETE set null ON UPDATE no action;
  ALTER TABLE "_pages_v_blocks_gas_journey" ADD CONSTRAINT "_pages_v_blocks_gas_journey_metritis_service_id_services_id_fk" FOREIGN KEY ("metritis_service_id") REFERENCES "public"."services"("id") ON DELETE set null ON UPDATE no action;
  ALTER TABLE "_pages_v_blocks_gas_journey" ADD CONSTRAINT "_pages_v_blocks_gas_journey_levitas_service_id_services_id_fk" FOREIGN KEY ("levitas_service_id") REFERENCES "public"."services"("id") ON DELETE set null ON UPDATE no action;
  ALTER TABLE "_pages_v_blocks_gas_journey" ADD CONSTRAINT "_pages_v_blocks_gas_journey_thermansi_service_id_services_id_fk" FOREIGN KEY ("thermansi_service_id") REFERENCES "public"."services"("id") ON DELETE set null ON UPDATE no action;
  ALTER TABLE "_pages_v_blocks_gas_journey" ADD CONSTRAINT "_pages_v_blocks_gas_journey_parent_id_fk" FOREIGN KEY ("_parent_id") REFERENCES "public"."_pages_v"("id") ON DELETE cascade ON UPDATE no action;
  ALTER TABLE "_pages_v_blocks_gas_journey" ADD CONSTRAINT "_pages_v_blocks_gas_journey_solinoseis_service_id_s_4f130371_fk" FOREIGN KEY ("solinoseis_service_id") REFERENCES "public"."services"("id") ON DELETE set null ON UPDATE no action;
  CREATE INDEX "pages_blocks_gas_journey_order_idx" ON "pages_blocks_gas_journey" USING btree ("_order");
  CREATE INDEX "pages_blocks_gas_journey_parent_id_idx" ON "pages_blocks_gas_journey" USING btree ("_parent_id");
  CREATE INDEX "pages_blocks_gas_journey_path_idx" ON "pages_blocks_gas_journey" USING btree ("_path");
  CREATE INDEX "pages_blocks_gas_journey_dromos_dromos_service_idx" ON "pages_blocks_gas_journey" USING btree ("dromos_service_id");
  CREATE INDEX "pages_blocks_gas_journey_metritis_metritis_service_idx" ON "pages_blocks_gas_journey" USING btree ("metritis_service_id");
  CREATE INDEX "pages_blocks_gas_journey_solinoseis_solinoseis_service_idx" ON "pages_blocks_gas_journey" USING btree ("solinoseis_service_id");
  CREATE INDEX "pages_blocks_gas_journey_levitas_levitas_service_idx" ON "pages_blocks_gas_journey" USING btree ("levitas_service_id");
  CREATE INDEX "pages_blocks_gas_journey_thermansi_thermansi_service_idx" ON "pages_blocks_gas_journey" USING btree ("thermansi_service_id");
  CREATE INDEX "_pages_v_blocks_gas_journey_order_idx" ON "_pages_v_blocks_gas_journey" USING btree ("_order");
  CREATE INDEX "_pages_v_blocks_gas_journey_parent_id_idx" ON "_pages_v_blocks_gas_journey" USING btree ("_parent_id");
  CREATE INDEX "_pages_v_blocks_gas_journey_path_idx" ON "_pages_v_blocks_gas_journey" USING btree ("_path");
  CREATE INDEX "_pages_v_blocks_gas_journey_dromos_dromos_service_idx" ON "_pages_v_blocks_gas_journey" USING btree ("dromos_service_id");
  CREATE INDEX "_pages_v_blocks_gas_journey_metritis_metritis_service_idx" ON "_pages_v_blocks_gas_journey" USING btree ("metritis_service_id");
  CREATE INDEX "_pages_v_blocks_gas_journey_solinoseis_solinoseis_servic_idx" ON "_pages_v_blocks_gas_journey" USING btree ("solinoseis_service_id");
  CREATE INDEX "_pages_v_blocks_gas_journey_levitas_levitas_service_idx" ON "_pages_v_blocks_gas_journey" USING btree ("levitas_service_id");
  CREATE INDEX "_pages_v_blocks_gas_journey_thermansi_thermansi_service_idx" ON "_pages_v_blocks_gas_journey" USING btree ("thermansi_service_id");`)
}

export async function down({ db, payload, req }: MigrateDownArgs): Promise<void> {
  await db.execute(sql`
   DROP TABLE "pages_blocks_gas_journey" CASCADE;
  DROP TABLE "_pages_v_blocks_gas_journey" CASCADE;`)
}

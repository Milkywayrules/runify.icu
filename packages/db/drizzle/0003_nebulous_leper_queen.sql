CREATE TYPE "public"."file_kind" AS ENUM('paper', 'certificate', 'medal', 'photo');--> statement-breakpoint
CREATE TYPE "public"."race_photo_kind" AS ENUM('picture', 'gallery');--> statement-breakpoint
CREATE TYPE "public"."report_status" AS ENUM('open', 'fixed', 'not_a_mistake');--> statement-breakpoint
CREATE TABLE "after_race_step" (
	"entry_id" uuid NOT NULL,
	"step" text NOT NULL,
	"done_on" date NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE "entry_file" (
	"id" uuid PRIMARY KEY NOT NULL,
	"entry_id" uuid NOT NULL,
	"user_id" uuid NOT NULL,
	"kind" "file_kind" NOT NULL,
	"name" text NOT NULL,
	"content_type" text NOT NULL,
	"size" integer NOT NULL,
	"storage_key" text NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL,
	"created_by" uuid NOT NULL,
	"updated_by" uuid NOT NULL
);
--> statement-breakpoint
CREATE TABLE "race_notice" (
	"id" uuid PRIMARY KEY NOT NULL,
	"edition_id" uuid NOT NULL,
	"text" text NOT NULL,
	"deleted_at" timestamp with time zone,
	"deleted_by" uuid,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL,
	"created_by" uuid NOT NULL,
	"updated_by" uuid NOT NULL
);
--> statement-breakpoint
CREATE TABLE "race_photo" (
	"id" uuid PRIMARY KEY NOT NULL,
	"edition_id" uuid NOT NULL,
	"kind" "race_photo_kind" NOT NULL,
	"source" text NOT NULL,
	"content_type" text NOT NULL,
	"size" integer NOT NULL,
	"storage_key" text NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL,
	"created_by" uuid NOT NULL,
	"updated_by" uuid NOT NULL
);
--> statement-breakpoint
CREATE TABLE "race_report" (
	"id" uuid PRIMARY KEY NOT NULL,
	"edition_id" uuid NOT NULL,
	"reported_by" uuid NOT NULL,
	"text" text NOT NULL,
	"status" "report_status" DEFAULT 'open' NOT NULL,
	"note" text,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL,
	"created_by" uuid NOT NULL,
	"updated_by" uuid NOT NULL
);
--> statement-breakpoint
CREATE TABLE "registration_alert" (
	"user_id" uuid NOT NULL,
	"edition_id" uuid NOT NULL,
	"phase_key" text NOT NULL,
	"moment" text NOT NULL,
	"date" date NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE "storage_cleanup" (
	"storage_key" text PRIMARY KEY NOT NULL,
	"due_at" timestamp with time zone NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE "audit_trail" (
	"id" uuid PRIMARY KEY NOT NULL,
	"at" timestamp with time zone DEFAULT now() NOT NULL,
	"actor_id" uuid NOT NULL,
	"source" text NOT NULL,
	"action" text NOT NULL,
	"entity_type" text NOT NULL,
	"entity_id" text NOT NULL,
	"parent_id" text,
	"changes" jsonb NOT NULL
);
--> statement-breakpoint
ALTER TABLE "category_row" ADD COLUMN "race_pack_starts_on" date;--> statement-breakpoint
ALTER TABLE "category_row" ADD COLUMN "race_pack_ends_on" date;--> statement-breakpoint
ALTER TABLE "event_edition" ADD COLUMN "expected_month" text;--> statement-breakpoint
ALTER TABLE "event_edition" ADD COLUMN "phases" jsonb DEFAULT '[]'::jsonb NOT NULL;--> statement-breakpoint
ALTER TABLE "event_edition" ADD COLUMN "banner" jsonb;--> statement-breakpoint
ALTER TABLE "event_edition" ADD COLUMN "map_embed_url" text;--> statement-breakpoint
ALTER TABLE "event_edition" ADD COLUMN "source_url" text;--> statement-breakpoint
ALTER TABLE "event_edition" ADD COLUMN "checked_at" timestamp with time zone;--> statement-breakpoint
ALTER TABLE "event_edition" ADD COLUMN "checked_by" uuid;--> statement-breakpoint
ALTER TABLE "schedule_entry" ADD COLUMN "finish_seconds" integer;--> statement-breakpoint
ALTER TABLE "schedule_entry" ADD COLUMN "story" text;--> statement-breakpoint
ALTER TABLE "schedule_entry" ADD COLUMN "results_url" text;--> statement-breakpoint
ALTER TABLE "schedule_entry" ADD COLUMN "photos_url" text;--> statement-breakpoint
ALTER TABLE "schedule_entry" ADD COLUMN "keep_files" boolean DEFAULT false NOT NULL;--> statement-breakpoint
ALTER TABLE "after_race_step" ADD CONSTRAINT "after_race_step_entry_id_schedule_entry_id_fk" FOREIGN KEY ("entry_id") REFERENCES "public"."schedule_entry"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "entry_file" ADD CONSTRAINT "entry_file_entry_id_schedule_entry_id_fk" FOREIGN KEY ("entry_id") REFERENCES "public"."schedule_entry"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "entry_file" ADD CONSTRAINT "entry_file_user_id_user_id_fk" FOREIGN KEY ("user_id") REFERENCES "public"."user"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "race_notice" ADD CONSTRAINT "race_notice_edition_id_event_edition_id_fk" FOREIGN KEY ("edition_id") REFERENCES "public"."event_edition"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "race_photo" ADD CONSTRAINT "race_photo_edition_id_event_edition_id_fk" FOREIGN KEY ("edition_id") REFERENCES "public"."event_edition"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "race_report" ADD CONSTRAINT "race_report_edition_id_event_edition_id_fk" FOREIGN KEY ("edition_id") REFERENCES "public"."event_edition"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "race_report" ADD CONSTRAINT "race_report_reported_by_user_id_fk" FOREIGN KEY ("reported_by") REFERENCES "public"."user"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "registration_alert" ADD CONSTRAINT "registration_alert_user_id_user_id_fk" FOREIGN KEY ("user_id") REFERENCES "public"."user"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "registration_alert" ADD CONSTRAINT "registration_alert_edition_id_event_edition_id_fk" FOREIGN KEY ("edition_id") REFERENCES "public"."event_edition"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
CREATE UNIQUE INDEX "after_race_step_uq" ON "after_race_step" USING btree ("entry_id","step");--> statement-breakpoint
CREATE INDEX "entry_file_entry_idx" ON "entry_file" USING btree ("entry_id");--> statement-breakpoint
CREATE INDEX "entry_file_user_idx" ON "entry_file" USING btree ("user_id");--> statement-breakpoint
CREATE INDEX "race_notice_edition_idx" ON "race_notice" USING btree ("edition_id","created_at");--> statement-breakpoint
CREATE INDEX "race_photo_edition_idx" ON "race_photo" USING btree ("edition_id");--> statement-breakpoint
CREATE UNIQUE INDEX "race_photo_picture_uq" ON "race_photo" USING btree ("edition_id") WHERE "race_photo"."kind" = 'picture';--> statement-breakpoint
CREATE INDEX "race_report_queue_idx" ON "race_report" USING btree ("status","created_at");--> statement-breakpoint
CREATE UNIQUE INDEX "registration_alert_uq" ON "registration_alert" USING btree ("user_id","edition_id","phase_key","moment","date");--> statement-breakpoint
CREATE INDEX "registration_alert_edition_idx" ON "registration_alert" USING btree ("edition_id");--> statement-breakpoint
CREATE INDEX "storage_cleanup_due_idx" ON "storage_cleanup" USING btree ("due_at");--> statement-breakpoint
CREATE INDEX "audit_trail_entity_idx" ON "audit_trail" USING btree ("entity_type","entity_id","at");--> statement-breakpoint
CREATE INDEX "audit_trail_parent_idx" ON "audit_trail" USING btree ("parent_id","at");--> statement-breakpoint
CREATE INDEX "audit_trail_actor_idx" ON "audit_trail" USING btree ("actor_id","at");--> statement-breakpoint
CREATE FUNCTION "audit_trail_is_append_only"() RETURNS trigger LANGUAGE plpgsql AS $$
BEGIN
  RAISE EXCEPTION 'audit_trail is append-only';
END;
$$;--> statement-breakpoint
CREATE TRIGGER "audit_trail_no_change" BEFORE UPDATE OR DELETE ON "audit_trail" FOR EACH ROW EXECUTE FUNCTION "audit_trail_is_append_only"();--> statement-breakpoint
CREATE TRIGGER "audit_trail_no_truncate" BEFORE TRUNCATE ON "audit_trail" FOR EACH STATEMENT EXECUTE FUNCTION "audit_trail_is_append_only"();

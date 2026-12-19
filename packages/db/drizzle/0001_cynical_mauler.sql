CREATE TABLE "race_reminder" (
	"user_id" uuid NOT NULL,
	"edition_id" uuid NOT NULL,
	"stage" integer NOT NULL,
	"start_date" date NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
ALTER TABLE "category_row" ADD COLUMN "benefits" jsonb DEFAULT '[]'::jsonb NOT NULL;--> statement-breakpoint
ALTER TABLE "event_edition" ADD COLUMN "race_pack_starts_on" date;--> statement-breakpoint
ALTER TABLE "event_edition" ADD COLUMN "race_pack_ends_on" date;--> statement-breakpoint
ALTER TABLE "event_edition" ADD COLUMN "race_pack_venue" text;--> statement-breakpoint
ALTER TABLE "event_edition" ADD COLUMN "race_pack_info" text;--> statement-breakpoint
ALTER TABLE "race_reminder" ADD CONSTRAINT "race_reminder_user_id_user_id_fk" FOREIGN KEY ("user_id") REFERENCES "public"."user"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "race_reminder" ADD CONSTRAINT "race_reminder_edition_id_event_edition_id_fk" FOREIGN KEY ("edition_id") REFERENCES "public"."event_edition"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
CREATE UNIQUE INDEX "race_reminder_uq" ON "race_reminder" USING btree ("user_id","edition_id","stage","start_date");--> statement-breakpoint
CREATE INDEX "race_reminder_edition_idx" ON "race_reminder" USING btree ("edition_id");
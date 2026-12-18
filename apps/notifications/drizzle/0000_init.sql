CREATE SCHEMA IF NOT EXISTS "notify";
--> statement-breakpoint
CREATE TABLE "notify"."inbox_item" (
	"id" uuid PRIMARY KEY NOT NULL,
	"event_id" uuid NOT NULL,
	"user_id" uuid NOT NULL,
	"type" text NOT NULL,
	"title" text NOT NULL,
	"lines" jsonb NOT NULL,
	"href" text,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	"read_at" timestamp with time zone,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL,
	"created_by" uuid NOT NULL,
	"updated_by" uuid NOT NULL,
	CONSTRAINT "inbox_item_event_user_uq" UNIQUE("event_id","user_id")
);
--> statement-breakpoint
CREATE INDEX "inbox_item_user_list_idx" ON "notify"."inbox_item" USING btree ("user_id","created_at","id");
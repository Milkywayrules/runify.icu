CREATE TYPE "public"."race_pack_proxy" AS ENUM('allowed', 'not_allowed');--> statement-breakpoint
ALTER TABLE "event_edition" ADD COLUMN "race_pack_proxy" "race_pack_proxy";
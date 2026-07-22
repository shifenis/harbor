ALTER TABLE "app_users" ALTER COLUMN "type" SET DATA TYPE text;--> statement-breakpoint
DROP TYPE "public"."app_user_type";--> statement-breakpoint
CREATE TYPE "public"."app_user_type" AS ENUM('consuleee', 'client');--> statement-breakpoint
ALTER TABLE "app_users" ALTER COLUMN "type" SET DATA TYPE "public"."app_user_type" USING "type"::"public"."app_user_type";
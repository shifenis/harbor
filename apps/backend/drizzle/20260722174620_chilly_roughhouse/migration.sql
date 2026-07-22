ALTER TABLE "app_users" ALTER COLUMN "type" SET DATA TYPE text;--> statement-breakpoint
DROP TYPE "app_user_type";--> statement-breakpoint
CREATE TYPE "app_user_type" AS ENUM('consulee', 'client');--> statement-breakpoint
ALTER TABLE "app_users" ALTER COLUMN "type" SET DATA TYPE "app_user_type" USING "type"::"app_user_type";--> statement-breakpoint
ALTER TABLE "app_users" ALTER COLUMN "type" SET DEFAULT 'consulee'::"app_user_type";--> statement-breakpoint
ALTER TABLE "jwks" ALTER COLUMN "created_at" SET DATA TYPE timestamp(6) with time zone USING "created_at"::timestamp(6) with time zone;--> statement-breakpoint
ALTER TABLE "jwks" ALTER COLUMN "expires_at" SET DATA TYPE timestamp(6) with time zone USING "expires_at"::timestamp(6) with time zone;
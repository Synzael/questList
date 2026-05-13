CREATE TABLE "avatar_config" (
	"user_id" text PRIMARY KEY NOT NULL,
	"hair" integer DEFAULT 0 NOT NULL,
	"skin_tone" integer DEFAULT 2 NOT NULL,
	"eye_style" integer DEFAULT 0 NOT NULL,
	"outfit_id" integer DEFAULT 0 NOT NULL,
	"has_wheelchair" boolean DEFAULT false NOT NULL,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
ALTER TABLE "characters" ADD COLUMN "gems" integer DEFAULT 0 NOT NULL;--> statement-breakpoint
ALTER TABLE "characters" ADD COLUMN "mp" integer DEFAULT 50 NOT NULL;--> statement-breakpoint
ALTER TABLE "characters" ADD COLUMN "max_mp" integer DEFAULT 50 NOT NULL;--> statement-breakpoint
ALTER TABLE "characters" ADD COLUMN "strength" integer DEFAULT 0 NOT NULL;--> statement-breakpoint
ALTER TABLE "characters" ADD COLUMN "intelligence" integer DEFAULT 0 NOT NULL;--> statement-breakpoint
ALTER TABLE "characters" ADD COLUMN "constitution" integer DEFAULT 0 NOT NULL;--> statement-breakpoint
ALTER TABLE "characters" ADD COLUMN "perception" integer DEFAULT 0 NOT NULL;--> statement-breakpoint
ALTER TABLE "characters" ADD COLUMN "stat_points" integer DEFAULT 0 NOT NULL;--> statement-breakpoint
ALTER TABLE "characters" ADD COLUMN "death_count" integer DEFAULT 0 NOT NULL;--> statement-breakpoint
ALTER TABLE "characters" ADD COLUMN "active_class_skill" text;--> statement-breakpoint
ALTER TABLE "characters" ADD COLUMN "pending_level_up" boolean DEFAULT false NOT NULL;--> statement-breakpoint
ALTER TABLE "characters" ADD COLUMN "pending_death" boolean DEFAULT false NOT NULL;--> statement-breakpoint
ALTER TABLE "avatar_config" ADD CONSTRAINT "avatar_config_user_id_users_id_fk" FOREIGN KEY ("user_id") REFERENCES "public"."users"("id") ON DELETE cascade ON UPDATE no action;
CREATE TABLE "site_session" (
	"id" uuid PRIMARY KEY NOT NULL,
	"user_id" text,
	"country_code" text DEFAULT 'ZZ' NOT NULL,
	"current_path" text NOT NULL,
	"started_at" timestamp with time zone DEFAULT now() NOT NULL,
	"last_seen_at" timestamp with time zone DEFAULT now() NOT NULL,
	"active_seconds" integer DEFAULT 0 NOT NULL,
	"page_views" integer DEFAULT 1 NOT NULL,
	"is_active" boolean DEFAULT true NOT NULL
);
--> statement-breakpoint
CREATE TABLE "student_lesson_progress" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"user_id" text NOT NULL,
	"lesson_id" text NOT NULL,
	"current_step" integer NOT NULL,
	"total_steps" integer NOT NULL,
	"completed" boolean DEFAULT false NOT NULL,
	"answers" jsonb DEFAULT '{}'::jsonb NOT NULL,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
ALTER TABLE "site_session" ADD CONSTRAINT "site_session_user_id_user_id_fk" FOREIGN KEY ("user_id") REFERENCES "public"."user"("id") ON DELETE set null ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "student_lesson_progress" ADD CONSTRAINT "student_lesson_progress_user_id_user_id_fk" FOREIGN KEY ("user_id") REFERENCES "public"."user"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
CREATE INDEX "site_session_started_at_idx" ON "site_session" USING btree ("started_at");--> statement-breakpoint
CREATE INDEX "site_session_user_id_idx" ON "site_session" USING btree ("user_id");--> statement-breakpoint
CREATE INDEX "site_session_country_code_idx" ON "site_session" USING btree ("country_code");--> statement-breakpoint
CREATE UNIQUE INDEX "student_lesson_progress_user_lesson_idx" ON "student_lesson_progress" USING btree ("user_id","lesson_id");--> statement-breakpoint
CREATE INDEX "student_lesson_progress_updated_at_idx" ON "student_lesson_progress" USING btree ("updated_at");
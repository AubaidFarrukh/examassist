CREATE TABLE "content_submissions" (
	"id" serial PRIMARY KEY NOT NULL,
	"user_id" varchar NOT NULL,
	"platform" varchar NOT NULL,
	"post_url" text NOT NULL,
	"post_date" timestamp,
	"days_since_post" integer DEFAULT 0,
	"content_type" varchar NOT NULL,
	"submission_date" timestamp DEFAULT now(),
	"status" varchar DEFAULT 'PENDING' NOT NULL,
	"rejection_reason" text,
	"ai_analysis" jsonb,
	"quality_score" numeric(3, 2),
	"auto_approved" boolean DEFAULT false,
	"base_reward" numeric(10, 2) NOT NULL,
	"engagement_bonus" numeric(10, 2) DEFAULT '0.00',
	"reach_bonus" numeric(10, 2) DEFAULT '0.00',
	"conversion_bonus" numeric(10, 2) DEFAULT '0.00',
	"total_earned" numeric(10, 2) DEFAULT '0.00',
	"review_date" timestamp,
	CONSTRAINT "content_submissions_post_url_unique" UNIQUE("post_url")
);
--> statement-breakpoint
CREATE TABLE "offers" (
	"id" serial PRIMARY KEY NOT NULL,
	"name" varchar NOT NULL,
	"type" varchar NOT NULL,
	"value" numeric(10, 2) NOT NULL,
	"is_active" boolean DEFAULT true,
	"created_at" timestamp DEFAULT now()
);
--> statement-breakpoint
CREATE TABLE "payment_configs" (
	"id" varchar PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"platform" varchar NOT NULL,
	"base_reward" numeric(10, 2) NOT NULL,
	"max_reward" numeric(10, 2) NOT NULL,
	"referral_reward" numeric(10, 2) DEFAULT '25.00' NOT NULL,
	"created_at" timestamp DEFAULT now(),
	"updated_at" timestamp DEFAULT now(),
	CONSTRAINT "payment_configs_platform_unique" UNIQUE("platform")
);
--> statement-breakpoint
CREATE TABLE "payments" (
	"id" serial PRIMARY KEY NOT NULL,
	"user_id" varchar NOT NULL,
	"stripe_payment_intent_id" varchar NOT NULL,
	"amount" numeric(10, 2) NOT NULL,
	"currency" varchar DEFAULT 'gbp' NOT NULL,
	"status" varchar NOT NULL,
	"payment_method" varchar,
	"description" text,
	"created_at" timestamp DEFAULT now()
);
--> statement-breakpoint
CREATE TABLE "referrals" (
	"id" serial PRIMARY KEY NOT NULL,
	"referrer_user_id" varchar NOT NULL,
	"referred_user_id" varchar,
	"referred_email" varchar NOT NULL,
	"referral_code_used" varchar NOT NULL,
	"referral_date" timestamp DEFAULT now(),
	"signup_completed" boolean DEFAULT false,
	"first_subscription_completed" boolean DEFAULT false,
	"referrer_reward_amount" numeric(10, 2) DEFAULT '25.00',
	"referee_discount_amount" numeric(10, 2) DEFAULT '10.00'
);
--> statement-breakpoint
CREATE TABLE "sessions" (
	"sid" varchar PRIMARY KEY NOT NULL,
	"sess" jsonb NOT NULL,
	"expire" timestamp NOT NULL
);
--> statement-breakpoint
CREATE TABLE "users" (
	"id" varchar PRIMARY KEY NOT NULL,
	"email" varchar,
	"first_name" varchar,
	"last_name" varchar,
	"profile_image_url" varchar,
	"referral_code" varchar NOT NULL,
	"total_earnings" numeric(10, 2) DEFAULT '0.00' NOT NULL,
	"account_balance" numeric(10, 2) DEFAULT '0.00' NOT NULL,
	"stripe_customer_id" varchar,
	"created_at" timestamp DEFAULT now(),
	"updated_at" timestamp DEFAULT now(),
	CONSTRAINT "users_email_unique" UNIQUE("email"),
	CONSTRAINT "users_referral_code_unique" UNIQUE("referral_code")
);
--> statement-breakpoint
ALTER TABLE "content_submissions" ADD CONSTRAINT "content_submissions_user_id_users_id_fk" FOREIGN KEY ("user_id") REFERENCES "public"."users"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "payments" ADD CONSTRAINT "payments_user_id_users_id_fk" FOREIGN KEY ("user_id") REFERENCES "public"."users"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "referrals" ADD CONSTRAINT "referrals_referrer_user_id_users_id_fk" FOREIGN KEY ("referrer_user_id") REFERENCES "public"."users"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "referrals" ADD CONSTRAINT "referrals_referred_user_id_users_id_fk" FOREIGN KEY ("referred_user_id") REFERENCES "public"."users"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
CREATE INDEX "IDX_session_expire" ON "sessions" USING btree ("expire");
CREATE TABLE `budgets` (
	`id` text PRIMARY KEY NOT NULL,
	`user_id` text NOT NULL,
	`category_id` text,
	`amount_paise` integer NOT NULL,
	`period` text DEFAULT 'monthly' NOT NULL,
	`deleted_at` text,
	`created_at` text NOT NULL,
	`updated_at` text NOT NULL,
	`server_updated_at` text,
	`dirty` integer DEFAULT true NOT NULL,
	`sync_error` text,
	CONSTRAINT "budgets_amount_check" CHECK("budgets"."amount_paise" > 0)
);
--> statement-breakpoint
CREATE TABLE `categories` (
	`id` text PRIMARY KEY NOT NULL,
	`user_id` text NOT NULL,
	`kind` text NOT NULL,
	`name` text NOT NULL,
	`icon` text DEFAULT 'tag' NOT NULL,
	`color` text DEFAULT '#059669' NOT NULL,
	`sort_order` integer DEFAULT 0 NOT NULL,
	`is_archived` integer DEFAULT false NOT NULL,
	`deleted_at` text,
	`created_at` text NOT NULL,
	`updated_at` text NOT NULL,
	`server_updated_at` text,
	`dirty` integer DEFAULT true NOT NULL,
	`sync_error` text,
	CONSTRAINT "categories_kind_check" CHECK("categories"."kind" IN ('money','time'))
);
--> statement-breakpoint
CREATE TABLE `expenses` (
	`id` text PRIMARY KEY NOT NULL,
	`user_id` text NOT NULL,
	`category_id` text NOT NULL,
	`amount_paise` integer NOT NULL,
	`note` text,
	`entry_date` text NOT NULL,
	`deleted_at` text,
	`created_at` text NOT NULL,
	`updated_at` text NOT NULL,
	`server_updated_at` text,
	`dirty` integer DEFAULT true NOT NULL,
	`sync_error` text,
	CONSTRAINT "expenses_amount_check" CHECK("expenses"."amount_paise" > 0)
);
--> statement-breakpoint
CREATE INDEX `idx_expenses_date` ON `expenses` (`entry_date`) WHERE "expenses"."deleted_at" IS NULL;--> statement-breakpoint
CREATE INDEX `idx_expenses_cat` ON `expenses` (`category_id`) WHERE "expenses"."deleted_at" IS NULL;--> statement-breakpoint
CREATE TABLE `quick_items` (
	`id` text PRIMARY KEY NOT NULL,
	`user_id` text NOT NULL,
	`category_id` text NOT NULL,
	`name` text NOT NULL,
	`default_amount_paise` integer,
	`default_duration_minutes` integer,
	`sort_order` integer DEFAULT 0 NOT NULL,
	`deleted_at` text,
	`created_at` text NOT NULL,
	`updated_at` text NOT NULL,
	`server_updated_at` text,
	`dirty` integer DEFAULT true NOT NULL,
	`sync_error` text
);
--> statement-breakpoint
CREATE TABLE `sync_state` (
	`key` text PRIMARY KEY NOT NULL,
	`value` text NOT NULL
);
--> statement-breakpoint
CREATE TABLE `time_entries` (
	`id` text PRIMARY KEY NOT NULL,
	`user_id` text NOT NULL,
	`category_id` text NOT NULL,
	`activity` text,
	`duration_minutes` integer NOT NULL,
	`entry_date` text NOT NULL,
	`deleted_at` text,
	`created_at` text NOT NULL,
	`updated_at` text NOT NULL,
	`server_updated_at` text,
	`dirty` integer DEFAULT true NOT NULL,
	`sync_error` text,
	CONSTRAINT "time_duration_check" CHECK("time_entries"."duration_minutes" BETWEEN 1 AND 1440)
);
--> statement-breakpoint
CREATE INDEX `idx_time_date` ON `time_entries` (`entry_date`) WHERE "time_entries"."deleted_at" IS NULL;--> statement-breakpoint
CREATE INDEX `idx_time_cat` ON `time_entries` (`category_id`) WHERE "time_entries"."deleted_at" IS NULL;--> statement-breakpoint
CREATE TABLE `user_settings` (
	`user_id` text PRIMARY KEY NOT NULL,
	`display_name` text,
	`monthly_income_paise` integer,
	`onboarding_completed` integer DEFAULT false NOT NULL,
	`created_at` text NOT NULL,
	`updated_at` text NOT NULL,
	`server_updated_at` text,
	`dirty` integer DEFAULT true NOT NULL,
	`sync_error` text,
	CONSTRAINT "income_check" CHECK("user_settings"."monthly_income_paise" IS NULL OR "user_settings"."monthly_income_paise" >= 0)
);

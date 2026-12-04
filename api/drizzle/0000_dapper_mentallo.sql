CREATE TABLE `account_deletion_notices` (
	`id` text PRIMARY KEY NOT NULL,
	`app_id` text NOT NULL,
	`account_id` text NOT NULL,
	`attempts` integer DEFAULT 0 NOT NULL,
	`next_attempt_at` integer NOT NULL,
	`created_at` integer NOT NULL
);
--> statement-breakpoint
CREATE INDEX `account_deletion_notices_next_attempt_index` ON `account_deletion_notices` (`next_attempt_at`);--> statement-breakpoint
CREATE TABLE `account_permissions` (
	`account_id` text NOT NULL,
	`permission` text NOT NULL,
	PRIMARY KEY(`account_id`, `permission`),
	FOREIGN KEY (`account_id`) REFERENCES `accounts`(`id`) ON UPDATE no action ON DELETE cascade
);
--> statement-breakpoint
CREATE TABLE `accounts` (
	`id` text PRIMARY KEY NOT NULL,
	`email` text NOT NULL,
	`name` text NOT NULL,
	`password_hash` text NOT NULL,
	`avatar` text DEFAULT '' NOT NULL,
	`locale` text DEFAULT 'en' NOT NULL,
	`created_at` integer NOT NULL
);
--> statement-breakpoint
CREATE UNIQUE INDEX `accounts_email_unique` ON `accounts` (`email`);--> statement-breakpoint
CREATE TABLE `activity_events` (
	`id` text PRIMARY KEY NOT NULL,
	`occurred_at` integer NOT NULL,
	`level` text NOT NULL,
	`action` text NOT NULL,
	`account_id` text,
	`app_id` text,
	`details` text NOT NULL
);
--> statement-breakpoint
CREATE INDEX `activity_events_occurred_at_idx` ON `activity_events` (`occurred_at`,`id`);--> statement-breakpoint
CREATE INDEX `activity_events_account_idx` ON `activity_events` (`account_id`,`occurred_at`,`id`);--> statement-breakpoint
CREATE INDEX `activity_events_app_idx` ON `activity_events` (`app_id`,`occurred_at`,`id`);--> statement-breakpoint
CREATE INDEX `activity_events_action_idx` ON `activity_events` (`action`,`occurred_at`,`id`);--> statement-breakpoint
CREATE TABLE `app_consents` (
	`account_id` text NOT NULL,
	`app_id` text NOT NULL,
	`permissions` text NOT NULL,
	`consented_at` integer NOT NULL,
	PRIMARY KEY(`account_id`, `app_id`),
	FOREIGN KEY (`account_id`) REFERENCES `accounts`(`id`) ON UPDATE no action ON DELETE cascade,
	FOREIGN KEY (`app_id`) REFERENCES `apps`(`id`) ON UPDATE no action ON DELETE cascade
);
--> statement-breakpoint
CREATE TABLE `apps` (
	`id` text PRIMARY KEY NOT NULL,
	`url` text NOT NULL,
	`manifest` text NOT NULL,
	`pending_manifest` text,
	`pending_manifest_received_at` integer,
	`enrolled_by` text,
	`enrolled_at` integer NOT NULL,
	`position` integer DEFAULT 0 NOT NULL,
	FOREIGN KEY (`enrolled_by`) REFERENCES `accounts`(`id`) ON UPDATE no action ON DELETE set null
);
--> statement-breakpoint
CREATE UNIQUE INDEX `apps_url_unique` ON `apps` (`url`);--> statement-breakpoint
CREATE TABLE `browser_sessions` (
	`token_hash` text PRIMARY KEY NOT NULL,
	`account_id` text NOT NULL,
	`expires_at` integer NOT NULL,
	FOREIGN KEY (`account_id`) REFERENCES `accounts`(`id`) ON UPDATE no action ON DELETE cascade
);
--> statement-breakpoint
CREATE TABLE `entity_shares` (
	`type` text NOT NULL,
	`provider_id` text NOT NULL,
	`owner_id` text NOT NULL,
	`entity_id` text NOT NULL,
	`account_id` text NOT NULL,
	`permissions` text NOT NULL,
	`granted_by` text,
	`granted_at` integer NOT NULL,
	PRIMARY KEY(`type`, `provider_id`, `owner_id`, `entity_id`, `account_id`),
	FOREIGN KEY (`owner_id`) REFERENCES `accounts`(`id`) ON UPDATE no action ON DELETE cascade,
	FOREIGN KEY (`account_id`) REFERENCES `accounts`(`id`) ON UPDATE no action ON DELETE cascade,
	FOREIGN KEY (`granted_by`) REFERENCES `accounts`(`id`) ON UPDATE no action ON DELETE set null
);
--> statement-breakpoint
CREATE INDEX `entity_shares_account_type_idx` ON `entity_shares` (`account_id`,`type`);--> statement-breakpoint
CREATE TABLE `oidc_records` (
	`model` text NOT NULL,
	`id` text NOT NULL,
	`payload` text NOT NULL,
	`grant_id` text,
	`uid` text,
	`user_code` text,
	`account_id` text,
	`client_id` text,
	`expires_at` integer,
	PRIMARY KEY(`model`, `id`)
);
--> statement-breakpoint
CREATE INDEX `oidc_records_grant_id_index` ON `oidc_records` (`grant_id`);--> statement-breakpoint
CREATE INDEX `oidc_records_uid_index` ON `oidc_records` (`uid`);--> statement-breakpoint
CREATE INDEX `oidc_records_account_id_index` ON `oidc_records` (`account_id`);--> statement-breakpoint
CREATE INDEX `oidc_records_client_id_index` ON `oidc_records` (`client_id`);--> statement-breakpoint
CREATE TABLE `oidc_secrets` (
	`name` text PRIMARY KEY NOT NULL,
	`value` text NOT NULL
);
--> statement-breakpoint
CREATE TABLE `stored_files` (
	`id` text PRIMARY KEY NOT NULL,
	`owner` text NOT NULL,
	`visibility` text NOT NULL,
	`content_type` text NOT NULL,
	`size` integer NOT NULL,
	`content` blob NOT NULL,
	`created_at` integer NOT NULL
);
--> statement-breakpoint
CREATE INDEX `stored_files_owner_index` ON `stored_files` (`owner`);
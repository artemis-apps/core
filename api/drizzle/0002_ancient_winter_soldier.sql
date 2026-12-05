CREATE TABLE `native_clients` (
	`id` text PRIMARY KEY NOT NULL,
	`manifest` text NOT NULL,
	`enrolled_by` text,
	`enrolled_at` integer NOT NULL,
	FOREIGN KEY (`enrolled_by`) REFERENCES `accounts`(`id`) ON UPDATE no action ON DELETE set null
);
--> statement-breakpoint
PRAGMA foreign_keys=OFF;--> statement-breakpoint
CREATE TABLE `__new_app_consents` (
	`account_id` text NOT NULL,
	`app_id` text NOT NULL,
	`permissions` text NOT NULL,
	`consented_at` integer NOT NULL,
	PRIMARY KEY(`account_id`, `app_id`),
	FOREIGN KEY (`account_id`) REFERENCES `accounts`(`id`) ON UPDATE no action ON DELETE cascade
);
--> statement-breakpoint
INSERT INTO `__new_app_consents`("account_id", "app_id", "permissions", "consented_at") SELECT "account_id", "app_id", "permissions", "consented_at" FROM `app_consents`;--> statement-breakpoint
DROP TABLE `app_consents`;--> statement-breakpoint
ALTER TABLE `__new_app_consents` RENAME TO `app_consents`;--> statement-breakpoint
PRAGMA foreign_keys=ON;
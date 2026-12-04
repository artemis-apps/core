CREATE TABLE `app_repositories` (
	`id` text PRIMARY KEY NOT NULL,
	`url` text NOT NULL,
	`added_by` text,
	`added_at` integer NOT NULL,
	FOREIGN KEY (`added_by`) REFERENCES `accounts`(`id`) ON UPDATE no action ON DELETE set null
);
--> statement-breakpoint
CREATE UNIQUE INDEX `app_repositories_url_unique` ON `app_repositories` (`url`);--> statement-breakpoint
CREATE TABLE `installations` (
	`app_id` text PRIMARY KEY NOT NULL,
	`repository_id` text,
	`package` text NOT NULL,
	`installed_by` text,
	`installed_at` integer NOT NULL,
	FOREIGN KEY (`repository_id`) REFERENCES `app_repositories`(`id`) ON UPDATE no action ON DELETE set null,
	FOREIGN KEY (`installed_by`) REFERENCES `accounts`(`id`) ON UPDATE no action ON DELETE set null
);

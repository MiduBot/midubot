CREATE TABLE `ai_mod_quarantine` (
	`guild_id` text NOT NULL,
	`user_id` text NOT NULL,
	`message_count` integer NOT NULL,
	PRIMARY KEY(`guild_id`, `user_id`)
);
--> statement-breakpoint
CREATE TABLE `ai_mod_rollout` (
	`id` integer PRIMARY KEY NOT NULL,
	`started_at` integer DEFAULT (unixepoch('subsec') * 1000) NOT NULL
);
--> statement-breakpoint
INSERT INTO ai_mod_rollout (id) VALUES (1);

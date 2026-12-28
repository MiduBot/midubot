CREATE TABLE `file_exemptions` (
	`guild_id` text NOT NULL,
	`user_id` text NOT NULL,
	`added_by` text,
	`created_at` integer DEFAULT (unixepoch()) NOT NULL,
	PRIMARY KEY(`guild_id`, `user_id`)
);
--> statement-breakpoint
-- Preserve the existing exemption in the midudev server.
INSERT INTO file_exemptions (guild_id, user_id)
SELECT guild_id, '559318171077574667' FROM log_channels
WHERE guild_id = '741237973663612969';

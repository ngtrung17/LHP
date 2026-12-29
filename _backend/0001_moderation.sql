ALTER TABLE players ADD COLUMN hidden INTEGER NOT NULL DEFAULT 0;
--> statement-breakpoint
ALTER TABLE players ADD COLUMN locked INTEGER NOT NULL DEFAULT 0;
--> statement-breakpoint
CREATE TABLE admin_owner (slot INTEGER PRIMARY KEY CHECK(slot=1), subject TEXT NOT NULL);
--> statement-breakpoint
CREATE TABLE moderation_log (id INTEGER PRIMARY KEY, player_id TEXT NOT NULL, action TEXT NOT NULL, changed_at INTEGER NOT NULL);

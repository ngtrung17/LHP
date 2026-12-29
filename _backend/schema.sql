CREATE TABLE IF NOT EXISTS players (id TEXT PRIMARY KEY, nickname TEXT NOT NULL UNIQUE COLLATE NOCASE, token_hash TEXT NOT NULL UNIQUE, created_at INTEGER NOT NULL);
--> statement-breakpoint
CREATE TABLE IF NOT EXISTS solved (player_id TEXT NOT NULL REFERENCES players(id) ON DELETE CASCADE, question_id TEXT NOT NULL, solved_at INTEGER NOT NULL, PRIMARY KEY(player_id, question_id));
ALTER TABLE players ADD COLUMN hidden INTEGER NOT NULL DEFAULT 0;
--> statement-breakpoint
ALTER TABLE players ADD COLUMN locked INTEGER NOT NULL DEFAULT 0;
--> statement-breakpoint
CREATE TABLE admin_owner (slot INTEGER PRIMARY KEY CHECK(slot=1), subject TEXT NOT NULL);
--> statement-breakpoint
CREATE TABLE moderation_log (id INTEGER PRIMARY KEY, player_id TEXT NOT NULL, action TEXT NOT NULL, changed_at INTEGER NOT NULL);

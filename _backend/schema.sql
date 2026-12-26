CREATE TABLE IF NOT EXISTS players (id TEXT PRIMARY KEY, nickname TEXT NOT NULL UNIQUE COLLATE NOCASE, token_hash TEXT NOT NULL UNIQUE, created_at INTEGER NOT NULL);
--> statement-breakpoint
CREATE TABLE IF NOT EXISTS solved (player_id TEXT NOT NULL REFERENCES players(id) ON DELETE CASCADE, question_id TEXT NOT NULL, solved_at INTEGER NOT NULL, PRIMARY KEY(player_id, question_id));

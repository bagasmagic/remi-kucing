CREATE TABLE IF NOT EXISTS users (
  player_id TEXT PRIMARY KEY,
  username TEXT UNIQUE NOT NULL,
  username_lower TEXT UNIQUE NOT NULL,
  pin_hash TEXT NOT NULL,
  house_code TEXT UNIQUE NOT NULL,
  profile_json TEXT NOT NULL,
  auth_token TEXT UNIQUE NOT NULL,
  updated_at INTEGER NOT NULL
);

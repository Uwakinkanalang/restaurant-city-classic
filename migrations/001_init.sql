CREATE TABLE IF NOT EXISTS rc_players (
  id BIGINT GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
  email TEXT NOT NULL UNIQUE,
  username TEXT NOT NULL,
  password_hash TEXT NOT NULL,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  last_seen_at TIMESTAMPTZ
);
ALTER TABLE rc_players ADD COLUMN IF NOT EXISTS last_seen_at TIMESTAMPTZ;
CREATE UNIQUE INDEX IF NOT EXISTS rc_players_username_unique_idx ON rc_players(lower(username));
CREATE TABLE IF NOT EXISTS rc_sessions (
  token_hash TEXT PRIMARY KEY,
  player_id BIGINT NOT NULL REFERENCES rc_players(id) ON DELETE CASCADE,
  expires_at TIMESTAMPTZ NOT NULL,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);
CREATE INDEX IF NOT EXISTS rc_sessions_player_idx ON rc_sessions(player_id);
CREATE TABLE IF NOT EXISTS rc_saves (
  player_id BIGINT PRIMARY KEY REFERENCES rc_players(id) ON DELETE CASCADE,
  restaurant_name TEXT NOT NULL DEFAULT 'The Cozy Spoon',
  level INTEGER NOT NULL DEFAULT 1,
  coins BIGINT NOT NULL DEFAULT 1250,
  reputation BIGINT NOT NULL DEFAULT 12,
  save_data JSONB NOT NULL DEFAULT '{}'::jsonb,
  version INTEGER NOT NULL DEFAULT 1,
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now()
);
ALTER TABLE rc_saves ADD COLUMN IF NOT EXISTS version INTEGER NOT NULL DEFAULT 1;
CREATE INDEX IF NOT EXISTS rc_saves_leaderboard_idx ON rc_saves(level DESC, reputation DESC, coins DESC);
CREATE TABLE IF NOT EXISTS rc_friendships (
  id BIGINT GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
  player_low BIGINT NOT NULL REFERENCES rc_players(id) ON DELETE CASCADE,
  player_high BIGINT NOT NULL REFERENCES rc_players(id) ON DELETE CASCADE,
  requested_by BIGINT NOT NULL REFERENCES rc_players(id) ON DELETE CASCADE,
  status TEXT NOT NULL DEFAULT 'pending' CHECK(status IN ('pending','accepted')),
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  CHECK(player_low<player_high),
  UNIQUE(player_low,player_high)
);
CREATE INDEX IF NOT EXISTS rc_friendships_low_idx ON rc_friendships(player_low,status);
CREATE INDEX IF NOT EXISTS rc_friendships_high_idx ON rc_friendships(player_high,status);
CREATE TABLE IF NOT EXISTS rc_restaurant_visits (
  id BIGINT GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
  visitor_id BIGINT NOT NULL REFERENCES rc_players(id) ON DELETE CASCADE,
  host_id BIGINT NOT NULL REFERENCES rc_players(id) ON DELETE CASCADE,
  visited_at TIMESTAMPTZ NOT NULL DEFAULT now()
);
CREATE INDEX IF NOT EXISTS rc_visits_host_idx ON rc_restaurant_visits(host_id,visited_at DESC);

CREATE TABLE IF NOT EXISTS rc_guestbook_entries (
  id BIGINT GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
  owner_id BIGINT NOT NULL REFERENCES rc_players(id) ON DELETE CASCADE,
  author_id BIGINT NOT NULL REFERENCES rc_players(id) ON DELETE CASCADE,
  message TEXT NOT NULL CHECK(length(message) BETWEEN 1 AND 180),
  created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);
CREATE INDEX IF NOT EXISTS rc_guestbook_owner_idx ON rc_guestbook_entries(owner_id,created_at DESC);

CREATE TABLE IF NOT EXISTS rc_gifts (
  id BIGINT GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
  sender_id BIGINT NOT NULL REFERENCES rc_players(id) ON DELETE CASCADE,
  receiver_id BIGINT NOT NULL REFERENCES rc_players(id) ON DELETE CASCADE,
  ingredient_id TEXT NOT NULL,
  quantity INTEGER NOT NULL CHECK(quantity BETWEEN 1 AND 5),
  status TEXT NOT NULL DEFAULT 'pending' CHECK(status IN ('pending','claimed')),
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  claimed_at TIMESTAMPTZ
);
CREATE INDEX IF NOT EXISTS rc_gifts_receiver_idx ON rc_gifts(receiver_id,status,created_at DESC);

ALTER TABLE rc_players ADD COLUMN IF NOT EXISTS discord_id TEXT;
ALTER TABLE rc_players ADD COLUMN IF NOT EXISTS discord_username TEXT;
ALTER TABLE rc_players ADD COLUMN IF NOT EXISTS discord_avatar TEXT;
CREATE UNIQUE INDEX IF NOT EXISTS rc_players_discord_id_unique_idx ON rc_players(discord_id) WHERE discord_id IS NOT NULL;

-- One row per visit. The id is a random number made up when the game opens. The address and rough place are there so the owner can tell players apart; only the private page shows them.
CREATE TABLE IF NOT EXISTS plays (
  id TEXT PRIMARY KEY,
  started INTEGER NOT NULL,          -- unix seconds
  seen INTEGER NOT NULL,             -- last heard from
  until INTEGER NOT NULL,            -- counts as playing until then
  secs INTEGER NOT NULL DEFAULT 0,   -- time really spent playing
  device TEXT NOT NULL,              -- 'phone' or 'computer'
  far INTEGER NOT NULL DEFAULT 0,    -- the furthest task reached, as a place in STEPS
  me INTEGER NOT NULL DEFAULT 0,     -- 1 when it's a browser the owner has marked as their own
  ip TEXT,                           -- the address it started from, and Cloudflare's guess at where that is
  city TEXT,
  region TEXT,
  country TEXT
);
CREATE INDEX IF NOT EXISTS plays_started ON plays (started);
CREATE INDEX IF NOT EXISTS plays_until ON plays (until);
-- Plays started in each hour (hours since 1970), and all of them in hour 0, so totals never have to read the whole log
CREATE TABLE IF NOT EXISTS hours (h INTEGER PRIMARY KEY, n INTEGER NOT NULL);
CREATE TRIGGER IF NOT EXISTS plays_counted AFTER INSERT ON plays BEGIN
  INSERT INTO hours (h, n) VALUES (NEW.started / 3600, 1), (0, 1) ON CONFLICT (h) DO UPDATE SET n = n + 1;
END;

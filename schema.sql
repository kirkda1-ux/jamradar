-- Jam Radar database (Cloudflare D1). Safe to run more than once.
CREATE TABLE IF NOT EXISTS names (
  id TEXT PRIMARY KEY,
  name TEXT NOT NULL,
  city TEXT NOT NULL DEFAULT 'stl',
  ts INTEGER NOT NULL,
  by_uid TEXT,
  hidden INTEGER NOT NULL DEFAULT 0
);
CREATE UNIQUE INDEX IF NOT EXISTS names_city_name ON names (city, name COLLATE NOCASE);
CREATE TABLE IF NOT EXISTS votes (uid TEXT NOT NULL, name_id TEXT NOT NULL, PRIMARY KEY (uid, name_id));
CREATE INDEX IF NOT EXISTS votes_name ON votes (name_id);
CREATE TABLE IF NOT EXISTS state (uid TEXT PRIMARY KEY, json TEXT NOT NULL, ts INTEGER NOT NULL);
CREATE TABLE IF NOT EXISTS preds (uid TEXT NOT NULL, show TEXT NOT NULL, json TEXT NOT NULL, opener TEXT, ts INTEGER NOT NULL, PRIMARY KEY (uid, show));
CREATE TABLE IF NOT EXISTS setlists (show TEXT PRIMARY KEY, json TEXT NOT NULL);
CREATE TABLE IF NOT EXISTS cityvotes (uid TEXT PRIMARY KEY, city TEXT NOT NULL);

-- Starter names so the leaderboard isn't empty on day one.
INSERT OR IGNORE INTO names (id, name, city, ts, by_uid) VALUES
 ('seed-0001', 'Toasted Ravioli Orchestra', 'stl', 1796536000000, 'seed'),
 ('seed-0002', 'The Flood Stage Catfish', 'stl', 1796536001000, 'seed'),
 ('seed-0003', 'Provel Paddlewheel Revival', 'stl', 1796536002000, 'seed'),
 ('seed-0004', 'Gooey Butter Cake String Band', 'stl', 1796536003000, 'seed'),
 ('seed-0005', 'Possum & the Cosmic Levees', 'stl', 1796536004000, 'seed');

-- One cumulative snapshot per consented visit or play. Never store raw URLs or events.
CREATE TABLE IF NOT EXISTS runs (
  id TEXT PRIMARY KEY,
  browser TEXT NOT NULL,
  source TEXT NOT NULL,
  mode TEXT NOT NULL,
  day TEXT NOT NULL,
  updated INTEGER NOT NULL,
  revision INTEGER NOT NULL,
  seconds INTEGER NOT NULL,
  last_room INTEGER NOT NULL,
  rooms TEXT NOT NULL,
  deaths INTEGER NOT NULL,
  won INTEGER NOT NULL,
  ended INTEGER NOT NULL
) WITHOUT ROWID;
CREATE INDEX IF NOT EXISTS runs_day ON runs(day);

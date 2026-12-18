CREATE TABLE IF NOT EXISTS drafts (
  id TEXT PRIMARY KEY,
  version INTEGER NOT NULL,
  body TEXT NOT NULL CHECK(json_valid(body)),
  updated INTEGER NOT NULL
);
CREATE TABLE IF NOT EXISTS history (
  id TEXT NOT NULL, version INTEGER NOT NULL, body TEXT NOT NULL, updated INTEGER NOT NULL,
  PRIMARY KEY(id, version)
);
CREATE TRIGGER IF NOT EXISTS checkpoint BEFORE UPDATE ON drafts
BEGIN
  INSERT INTO history VALUES (old.id, old.version, old.body, old.updated);
END;
CREATE TABLE IF NOT EXISTS releases (
  id TEXT PRIMARY KEY, previous TEXT, created INTEGER NOT NULL, label TEXT NOT NULL
);

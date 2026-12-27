-- my-Travel-passport schema (Cloudflare D1)
CREATE TABLE IF NOT EXISTS users (
  email TEXT PRIMARY KEY, name TEXT, role TEXT NOT NULL DEFAULT 'member',
  pass_hash TEXT, pass_salt TEXT, must_change INTEGER NOT NULL DEFAULT 1,
  active INTEGER NOT NULL DEFAULT 1, fail_count INTEGER NOT NULL DEFAULT 0,
  locked_until INTEGER NOT NULL DEFAULT 0, created_at INTEGER, buddy TEXT DEFAULT 'cat', favs TEXT DEFAULT '[]');
CREATE TABLE IF NOT EXISTS sessions (
  token_hash TEXT PRIMARY KEY, email TEXT NOT NULL, created_at INTEGER, expires_at INTEGER);
CREATE TABLE IF NOT EXISTS pins (
  id INTEGER PRIMARY KEY AUTOINCREMENT, pin_hash TEXT NOT NULL, hint TEXT, email TEXT,
  batch TEXT, created_by TEXT, created_at INTEGER, expires_at INTEGER,
  used_by TEXT, used_at INTEGER, revoked INTEGER NOT NULL DEFAULT 0);
CREATE INDEX IF NOT EXISTS idx_pins_hash ON pins(pin_hash);
CREATE TABLE IF NOT EXISTS reset_requests (
  id INTEGER PRIMARY KEY AUTOINCREMENT, email TEXT NOT NULL, created_at INTEGER,
  status TEXT NOT NULL DEFAULT 'pending', handled_by TEXT, handled_at INTEGER, claim_hash TEXT, claimed_at INTEGER);
CREATE TABLE IF NOT EXISTS countries (
  code TEXT PRIMARY KEY, iso_num TEXT, name TEXT NOT NULL, continent TEXT NOT NULL,
  lat REAL, lng REAL, active INTEGER NOT NULL DEFAULT 1);
CREATE TABLE IF NOT EXISTS catalog_places (
  id INTEGER PRIMARY KEY AUTOINCREMENT, country_code TEXT NOT NULL, name TEXT NOT NULL,
  UNIQUE(country_code, name));
CREATE TABLE IF NOT EXISTS place_requests (
  id INTEGER PRIMARY KEY AUTOINCREMENT, email TEXT NOT NULL, country_code TEXT NOT NULL,
  name TEXT NOT NULL, created_at INTEGER, status TEXT NOT NULL DEFAULT 'pending');
CREATE TABLE IF NOT EXISTS stamps (
  id INTEGER PRIMARY KEY AUTOINCREMENT, email TEXT NOT NULL, country_code TEXT NOT NULL,
  city TEXT NOT NULL, city_key TEXT NOT NULL, years TEXT NOT NULL DEFAULT '[]', note TEXT,
  created_at INTEGER, updated_at INTEGER, UNIQUE(email, country_code, city_key));
CREATE INDEX IF NOT EXISTS idx_stamps_email ON stamps(email);
CREATE TABLE IF NOT EXISTS photos (
  stamp_id INTEGER PRIMARY KEY, data TEXT NOT NULL, updated_at INTEGER);
CREATE TABLE IF NOT EXISTS access_requests (
  id INTEGER PRIMARY KEY AUTOINCREMENT, email TEXT NOT NULL, name TEXT, message TEXT, created_at INTEGER,
  status TEXT NOT NULL DEFAULT 'pending', handled_by TEXT, handled_at INTEGER, claim_hash TEXT, claimed_at INTEGER);
CREATE TABLE IF NOT EXISTS hikes_done (
  email TEXT NOT NULL, hike_id TEXT NOT NULL, years TEXT NOT NULL DEFAULT '[]', created_at INTEGER, updated_at INTEGER,
  PRIMARY KEY (email, hike_id));

-- The Gradino waitlist (D1 database gradino-waitlist, binding WAITLIST). Only these three fields: no IP address,
-- no user agent. Delete the rows after the launch email is sent (see README.md).
CREATE TABLE IF NOT EXISTS signups (
  email      TEXT PRIMARY KEY,
  source     TEXT NOT NULL CHECK (source IN ('mess', 'private', 'between', 'none')),
  created_at TEXT NOT NULL
);

-- The Lexmio page's daily totals (same database, binding WAITLIST). Two numbers a day, in Turkey's time (UTC+3):
-- opens of https://plainrootstudio.com/lexmio and taps on its App Store links (/lexmio/app). Nothing about a visitor.
-- The Worker creates this table itself on its first count.
CREATE TABLE IF NOT EXISTS lexmio_page_days (
  day   TEXT PRIMARY KEY,
  opens INTEGER NOT NULL DEFAULT 0,
  taps  INTEGER NOT NULL DEFAULT 0
);

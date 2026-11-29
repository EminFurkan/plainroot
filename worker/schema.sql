-- The Gradino waitlist (D1 database gradino-waitlist, binding WAITLIST). Only these three fields: no IP address,
-- no user agent. Delete the rows after the launch email is sent (see README.md).
CREATE TABLE IF NOT EXISTS signups (
  email      TEXT PRIMARY KEY,
  source     TEXT NOT NULL CHECK (source IN ('mess', 'private', 'between', 'none')),
  created_at TEXT NOT NULL
);

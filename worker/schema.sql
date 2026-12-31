-- The Lexmio page's daily totals (D1 database gradino-waitlist, binding WAITLIST). Two numbers a day, in Turkey's time
-- (UTC+3): opens of https://plainrootstudio.com/lexmio and taps on its App Store links (/lexmio/app). Nothing about a
-- visitor. The Worker creates this table itself on its first count.
CREATE TABLE IF NOT EXISTS lexmio_page_days (
  day   TEXT PRIMARY KEY,
  opens INTEGER NOT NULL DEFAULT 0,
  taps  INTEGER NOT NULL DEFAULT 0
);

-- The search pages' daily totals, in Turkey's time: how many times a page was opened, its quiz finished, and its app
-- link or button tapped. Nothing about a visitor. The Worker creates this table itself on its first count.
CREATE TABLE IF NOT EXISTS page_days (
  day   TEXT NOT NULL,
  page  TEXT NOT NULL,
  event TEXT NOT NULL,
  total INTEGER NOT NULL DEFAULT 0,
  PRIMARY KEY (day, page, event)
);

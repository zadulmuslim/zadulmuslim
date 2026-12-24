-- Bookmarks saved to the reader's account, so they follow them to every device.
CREATE TABLE user_bookmarks (
  user_id    TEXT NOT NULL REFERENCES users (id) ON DELETE CASCADE,
  kind       TEXT NOT NULL CHECK (kind IN ('quran', 'hadith')),
  ref        TEXT NOT NULL CHECK (length(ref) BETWEEN 3 AND 40),
  created_at TEXT NOT NULL DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ', 'now')),
  PRIMARY KEY (user_id, kind, ref)
);

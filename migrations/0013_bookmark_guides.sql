-- Learning-guide progress (নামাজ শিক্ষা, সুন্নাহ, হজ্জ) saved to the account: adds 'guide'.
CREATE TABLE user_bookmarks_new (
  user_id    TEXT NOT NULL REFERENCES users (id) ON DELETE CASCADE,
  kind       TEXT NOT NULL CHECK (kind IN ('quran', 'hadith', 'name', 'guide')),
  ref        TEXT NOT NULL CHECK (length(ref) BETWEEN 3 AND 60),
  created_at TEXT NOT NULL DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ', 'now')),
  PRIMARY KEY (user_id, kind, ref)
);
INSERT INTO user_bookmarks_new (user_id, kind, ref, created_at) SELECT user_id, kind, ref, created_at FROM user_bookmarks;
DROP TABLE user_bookmarks;
ALTER TABLE user_bookmarks_new RENAME TO user_bookmarks;

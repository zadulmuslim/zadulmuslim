-- Zadulmuslim on Cloudflare D1 (SQLite).
-- Conventions: ids are UUID text (generated in the app), timestamps are ISO-8601 UTC text,
-- booleans are 0/1 integers, arrays/objects are JSON text.

PRAGMA foreign_keys = ON;

-- ── Auth (replaces Supabase Auth) ─────────────────────────────────────
CREATE TABLE users (
  id                TEXT PRIMARY KEY,
  email             TEXT NOT NULL UNIQUE COLLATE NOCASE,
  password_hash     TEXT,                       -- NULL for Google-only accounts
  email_verified_at TEXT,
  google_sub        TEXT UNIQUE,
  last_sign_in_at   TEXT,
  created_at        TEXT NOT NULL DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ', 'now')),
  updated_at        TEXT NOT NULL DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ', 'now'))
);

CREATE TABLE sessions (
  id          TEXT PRIMARY KEY,                 -- public session id (also used for staff OTP)
  token_hash  TEXT NOT NULL UNIQUE,             -- SHA-256 of the cookie token
  user_id     TEXT NOT NULL REFERENCES users (id) ON DELETE CASCADE,
  remember    INTEGER NOT NULL DEFAULT 0,
  user_agent  TEXT,
  expires_at  TEXT NOT NULL,
  created_at  TEXT NOT NULL DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ', 'now')),
  last_seen_at TEXT NOT NULL DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ', 'now'))
);
CREATE INDEX sessions_user_idx ON sessions (user_id);

-- Email confirmation, password reset and email change links.
CREATE TABLE auth_tokens (
  token_hash  TEXT PRIMARY KEY,
  user_id     TEXT NOT NULL REFERENCES users (id) ON DELETE CASCADE,
  purpose     TEXT NOT NULL CHECK (purpose IN ('confirm', 'reset', 'email_change')),
  new_email   TEXT,
  expires_at  TEXT NOT NULL,
  created_at  TEXT NOT NULL DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ', 'now'))
);
CREATE INDEX auth_tokens_user_idx ON auth_tokens (user_id, purpose);

-- ── Profiles ──────────────────────────────────────────────────────────
CREATE TABLE profiles (
  id              TEXT PRIMARY KEY REFERENCES users (id) ON DELETE CASCADE,
  display_name    TEXT,
  role            TEXT NOT NULL DEFAULT 'member' CHECK (role IN ('member', 'editor', 'admin', 'super_admin')),
  avatar_media_id TEXT REFERENCES media (id) ON DELETE SET NULL,
  bio             TEXT CHECK (bio IS NULL OR length(bio) <= 300),
  location        TEXT CHECK (location IS NULL OR length(location) <= 80),
  occupation      TEXT CHECK (occupation IS NULL OR length(occupation) <= 80),
  phone           TEXT CHECK (phone IS NULL OR length(phone) <= 20),
  created_at      TEXT NOT NULL DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ', 'now')),
  updated_at      TEXT NOT NULL DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ', 'now'))
);

-- ── Media (files live in R2) ──────────────────────────────────────────
CREATE TABLE media (
  id                TEXT PRIMARY KEY,
  category          TEXT NOT NULL CHECK (category IN ('article-featured', 'article-inline', 'quran', 'hadith', 'book',
                      'lecture-thumbnail', 'lecture-video', 'audio', 'document', 'profile', 'site-asset')),
  visibility        TEXT NOT NULL DEFAULT 'public' CHECK (visibility IN ('public', 'authenticated', 'private')),
  bucket            TEXT NOT NULL,
  object_key        TEXT NOT NULL,
  public_url        TEXT,
  mime_type         TEXT NOT NULL,
  size_bytes        INTEGER NOT NULL CHECK (size_bytes > 0),
  original_filename TEXT NOT NULL,
  alt_text          TEXT,
  width             INTEGER,
  height            INTEGER,
  duration_seconds  INTEGER,
  status            TEXT NOT NULL DEFAULT 'pending' CHECK (status IN ('pending', 'ready', 'deleted')),
  owner_id          TEXT REFERENCES users (id) ON DELETE SET NULL,
  replaces_id       TEXT REFERENCES media (id) ON DELETE CASCADE,
  metadata          TEXT NOT NULL DEFAULT '{}',
  created_at        TEXT NOT NULL DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ', 'now')),
  updated_at        TEXT NOT NULL DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ', 'now')),
  UNIQUE (bucket, object_key)
);
CREATE INDEX media_owner_idx ON media (owner_id);
CREATE INDEX media_category_idx ON media (category, status);

-- ── Articles ──────────────────────────────────────────────────────────
CREATE TABLE article_categories (
  id             TEXT PRIMARY KEY,
  slug           TEXT NOT NULL UNIQUE,
  name_bn        TEXT NOT NULL,
  description_bn TEXT,
  sort_order     INTEGER NOT NULL DEFAULT 0
);

CREATE TABLE articles (
  id                TEXT PRIMARY KEY,
  slug              TEXT NOT NULL UNIQUE,
  title             TEXT NOT NULL,
  excerpt           TEXT,
  body              TEXT NOT NULL DEFAULT '',
  category_id       TEXT REFERENCES article_categories (id) ON DELETE SET NULL,
  author_id         TEXT REFERENCES users (id) ON DELETE SET NULL,
  author_name       TEXT,
  featured_media_id TEXT REFERENCES media (id) ON DELETE SET NULL,
  reading_minutes   INTEGER,
  status            TEXT NOT NULL DEFAULT 'draft' CHECK (status IN ('draft', 'published', 'archived')),
  published_at      TEXT,
  created_at        TEXT NOT NULL DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ', 'now')),
  updated_at        TEXT NOT NULL DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ', 'now'))
);
CREATE INDEX articles_published_idx ON articles (status, published_at DESC);
CREATE INDEX articles_category_idx ON articles (category_id);

CREATE TABLE article_media (
  article_id TEXT NOT NULL REFERENCES articles (id) ON DELETE CASCADE,
  media_id   TEXT NOT NULL REFERENCES media (id) ON DELETE CASCADE,
  position   INTEGER NOT NULL DEFAULT 0,
  PRIMARY KEY (article_id, media_id)
);

-- ── Q&A ───────────────────────────────────────────────────────────────
CREATE TABLE question_categories (
  id         TEXT PRIMARY KEY,
  slug       TEXT NOT NULL UNIQUE,
  name_bn    TEXT NOT NULL,
  sort_order INTEGER NOT NULL DEFAULT 0
);

CREATE TABLE questions (
  id           TEXT PRIMARY KEY,
  slug         TEXT UNIQUE,
  title        TEXT NOT NULL,
  question     TEXT NOT NULL,
  answer       TEXT,
  category_id  TEXT REFERENCES question_categories (id) ON DELETE SET NULL,
  asker_id     TEXT REFERENCES users (id) ON DELETE SET NULL,
  asker_email  TEXT,
  asker_name   TEXT,
  notify_email INTEGER NOT NULL DEFAULT 1,
  notified_at  TEXT,
  status       TEXT NOT NULL DEFAULT 'pending' CHECK (status IN ('pending', 'in_review', 'answered', 'rejected')),
  is_public    INTEGER NOT NULL DEFAULT 1,
  answered_by  TEXT REFERENCES users (id) ON DELETE SET NULL,
  answered_at  TEXT,
  published_at TEXT,
  created_at   TEXT NOT NULL DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ', 'now')),
  updated_at   TEXT NOT NULL DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ', 'now'))
);
CREATE INDEX questions_public_idx ON questions (status, is_public, published_at DESC);
CREATE INDEX questions_asker_idx ON questions (asker_id);
CREATE INDEX questions_category_idx ON questions (category_id);

-- ── Lectures & library ────────────────────────────────────────────────
CREATE TABLE lectures (
  id                 TEXT PRIMARY KEY,
  slug               TEXT NOT NULL UNIQUE,
  title              TEXT NOT NULL,
  description        TEXT,
  speaker            TEXT,
  kind               TEXT NOT NULL DEFAULT 'video' CHECK (kind IN ('video', 'audio', 'nasheed')),
  thumbnail_media_id TEXT REFERENCES media (id) ON DELETE SET NULL,
  video_media_id     TEXT REFERENCES media (id) ON DELETE SET NULL,
  audio_media_id     TEXT REFERENCES media (id) ON DELETE SET NULL,
  external_video_url TEXT,
  duration_seconds   INTEGER,
  status             TEXT NOT NULL DEFAULT 'draft' CHECK (status IN ('draft', 'published', 'archived')),
  published_at       TEXT,
  created_at         TEXT NOT NULL DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ', 'now')),
  updated_at         TEXT NOT NULL DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ', 'now'))
);
CREATE INDEX lectures_published_idx ON lectures (status, published_at DESC);

CREATE TABLE books (
  id             TEXT PRIMARY KEY,
  slug           TEXT NOT NULL UNIQUE,
  title          TEXT NOT NULL,
  author_name    TEXT,
  description    TEXT,
  subject        TEXT,
  cover_media_id TEXT REFERENCES media (id) ON DELETE SET NULL,
  file_media_id  TEXT REFERENCES media (id) ON DELETE SET NULL,
  status         TEXT NOT NULL DEFAULT 'draft' CHECK (status IN ('draft', 'published', 'archived')),
  published_at   TEXT,
  created_at     TEXT NOT NULL DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ', 'now')),
  updated_at     TEXT NOT NULL DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ', 'now'))
);
CREATE INDEX books_published_idx ON books (status, published_at DESC);

-- ── Audit log ─────────────────────────────────────────────────────────
CREATE TABLE audit_log (
  id          INTEGER PRIMARY KEY AUTOINCREMENT,
  actor_id    TEXT REFERENCES users (id) ON DELETE SET NULL,
  actor_name  TEXT,
  action      TEXT NOT NULL,
  entity_type TEXT NOT NULL,
  entity_id   TEXT,
  summary     TEXT,
  metadata    TEXT NOT NULL DEFAULT '{}',
  created_at  TEXT NOT NULL DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ', 'now'))
);
CREATE INDEX audit_log_created_idx ON audit_log (created_at DESC);
CREATE INDEX audit_log_entity_idx ON audit_log (entity_type, created_at DESC);

-- ── Quran ─────────────────────────────────────────────────────────────
CREATE TABLE quran_surahs (
  number           INTEGER PRIMARY KEY,
  name_ar          TEXT NOT NULL,
  name_bn          TEXT NOT NULL,
  name_translit    TEXT NOT NULL,
  meaning_bn       TEXT NOT NULL,
  revelation       TEXT NOT NULL CHECK (revelation IN ('meccan', 'medinan')),
  ayah_count       INTEGER NOT NULL,
  revelation_order INTEGER,
  rukus            INTEGER
);

CREATE TABLE quran_ayahs (
  surah       INTEGER NOT NULL REFERENCES quran_surahs (number),
  ayah        INTEGER NOT NULL,
  juz         INTEGER,
  text_ar     TEXT NOT NULL,
  text_bn     TEXT,
  footnotes_bn TEXT,
  has_notes   INTEGER NOT NULL DEFAULT 0,
  PRIMARY KEY (surah, ayah)
) WITHOUT ROWID;

CREATE TABLE content_sources (
  key         TEXT PRIMARY KEY,
  title_bn    TEXT NOT NULL,
  attribution TEXT NOT NULL,
  url         TEXT NOT NULL,
  license     TEXT NOT NULL,
  version     TEXT,
  imported_at TEXT NOT NULL DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ', 'now'))
);

-- ── Hadith & du'a ─────────────────────────────────────────────────────
CREATE TABLE hadith_categories (
  id             INTEGER PRIMARY KEY,
  title_bn       TEXT NOT NULL,
  parent_id      INTEGER REFERENCES hadith_categories (id),
  hadeeths_count INTEGER NOT NULL DEFAULT 0
);

CREATE TABLE hadiths (
  id             INTEGER PRIMARY KEY,
  title_bn       TEXT NOT NULL,
  hadeeth_bn     TEXT NOT NULL,
  hadeeth_ar     TEXT,
  attribution_bn TEXT,
  attribution_ar TEXT,
  grade_bn       TEXT,
  grade_ar       TEXT,
  explanation_bn TEXT,
  hints_bn       TEXT NOT NULL DEFAULT '[]',     -- JSON array of strings
  categories     TEXT NOT NULL DEFAULT '[]',     -- JSON array of category ids
  search_bn      TEXT NOT NULL DEFAULT '',       -- NFC text for search
  imported_at    TEXT NOT NULL DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ', 'now'))
);

-- Hadith ↔ category lookup (replaces Postgres array containment).
CREATE TABLE hadith_category_map (
  hadith_id   INTEGER NOT NULL REFERENCES hadiths (id) ON DELETE CASCADE,
  category_id INTEGER NOT NULL REFERENCES hadith_categories (id) ON DELETE CASCADE,
  PRIMARY KEY (category_id, hadith_id)
) WITHOUT ROWID;

-- ── Comments, reactions, reports ──────────────────────────────────────
CREATE TABLE comments (
  id          TEXT PRIMARY KEY,
  target_type TEXT NOT NULL CHECK (target_type IN ('question', 'article', 'hadith', 'lecture')),
  target_id   TEXT NOT NULL,
  parent_id   TEXT REFERENCES comments (id) ON DELETE CASCADE,
  author_id   TEXT NOT NULL REFERENCES users (id) ON DELETE CASCADE,
  body        TEXT NOT NULL CHECK (length(body) BETWEEN 1 AND 3000),
  status      TEXT NOT NULL DEFAULT 'visible' CHECK (status IN ('visible', 'hidden')),
  edited_at   TEXT,
  created_at  TEXT NOT NULL DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ', 'now'))
);
CREATE INDEX comments_target_idx ON comments (target_type, target_id, created_at);
CREATE INDEX comments_parent_idx ON comments (parent_id);
CREATE INDEX comments_author_idx ON comments (author_id, created_at DESC);

CREATE TABLE comment_reports (
  comment_id TEXT NOT NULL REFERENCES comments (id) ON DELETE CASCADE,
  user_id    TEXT NOT NULL REFERENCES users (id) ON DELETE CASCADE,
  reason     TEXT,
  created_at TEXT NOT NULL DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ', 'now')),
  PRIMARY KEY (comment_id, user_id)
);

CREATE TABLE post_reactions (
  target_type TEXT NOT NULL CHECK (target_type IN ('question', 'article', 'hadith', 'lecture')),
  target_id   TEXT NOT NULL CHECK (length(target_id) BETWEEN 1 AND 64),
  user_id     TEXT NOT NULL REFERENCES users (id) ON DELETE CASCADE,
  kind        TEXT NOT NULL CHECK (kind IN ('like', 'love', 'care', 'wow', 'sad', 'dua')),
  created_at  TEXT NOT NULL DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ', 'now')),
  PRIMARY KEY (target_type, target_id, user_id)
);
CREATE INDEX post_reactions_user_idx ON post_reactions (user_id);

-- ── Contact messages ──────────────────────────────────────────────────
CREATE TABLE contact_messages (
  id         TEXT PRIMARY KEY,
  name       TEXT NOT NULL CHECK (length(name) BETWEEN 2 AND 80),
  email      TEXT NOT NULL CHECK (length(email) <= 200),
  topic      TEXT NOT NULL CHECK (topic IN ('general', 'correction', 'suggestion', 'technical', 'partnership', 'other')),
  subject    TEXT NOT NULL CHECK (length(subject) BETWEEN 4 AND 150),
  message    TEXT NOT NULL CHECK (length(message) BETWEEN 20 AND 5000),
  page_url   TEXT CHECK (page_url IS NULL OR length(page_url) <= 300),
  user_id    TEXT REFERENCES users (id) ON DELETE SET NULL,
  status     TEXT NOT NULL DEFAULT 'new' CHECK (status IN ('new', 'read', 'replied', 'archived')),
  created_at TEXT NOT NULL DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ', 'now'))
);
CREATE INDEX contact_messages_status_idx ON contact_messages (status, created_at DESC);
CREATE INDEX contact_messages_email_idx ON contact_messages (email, created_at DESC);

-- ── Staff 2-step login & captcha ──────────────────────────────────────
CREATE TABLE staff_sessions (
  session_id  TEXT PRIMARY KEY REFERENCES sessions (id) ON DELETE CASCADE,
  user_id     TEXT NOT NULL REFERENCES users (id) ON DELETE CASCADE,
  verified_at TEXT NOT NULL DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ', 'now'))
);

CREATE TABLE login_otps (
  session_id   TEXT PRIMARY KEY REFERENCES sessions (id) ON DELETE CASCADE,
  user_id      TEXT NOT NULL REFERENCES users (id) ON DELETE CASCADE,
  code_hash    TEXT NOT NULL,
  expires_at   TEXT NOT NULL,
  attempts     INTEGER NOT NULL DEFAULT 0,
  sends        INTEGER NOT NULL DEFAULT 1,
  last_sent_at TEXT NOT NULL DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ', 'now'))
);

CREATE TABLE captcha_used (
  nonce      TEXT PRIMARY KEY,
  expires_at TEXT NOT NULL
);

-- Generic rate-limit counters (login attempts, sign-ups, resets).
CREATE TABLE rate_limits (
  key        TEXT PRIMARY KEY,
  count      INTEGER NOT NULL DEFAULT 0,
  reset_at   TEXT NOT NULL
);

-- ISR tag cache used by OpenNext (revalidatePath / revalidateTag).
CREATE TABLE IF NOT EXISTS revalidations (
  tag TEXT NOT NULL,
  revalidatedAt INTEGER NOT NULL,
  stale INTEGER,
  expire INTEGER DEFAULT NULL,
  UNIQUE (tag) ON CONFLICT REPLACE
);

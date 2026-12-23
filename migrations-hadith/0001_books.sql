-- Hadith collections (books -> chapters -> hadiths), Bengali with Arabic.
-- Kept in their own database so the main one stays small.
CREATE TABLE hb_books (
  slug          TEXT PRIMARY KEY,
  ord           INTEGER NOT NULL,
  name_bn       TEXT NOT NULL,
  name_ar       TEXT NOT NULL,
  title_bn      TEXT NOT NULL,
  author_bn     TEXT NOT NULL,
  about_bn      TEXT NOT NULL,
  hadith_count  INTEGER NOT NULL DEFAULT 0,
  chapter_count INTEGER NOT NULL DEFAULT 0
);

CREATE TABLE hb_chapters (
  book     TEXT NOT NULL REFERENCES hb_books (slug),
  num      INTEGER NOT NULL,
  name_bn  TEXT NOT NULL,
  name_en  TEXT NOT NULL,
  first    REAL,
  last     REAL,
  count    INTEGER NOT NULL DEFAULT 0,
  PRIMARY KEY (book, num)
);

CREATE TABLE hb_hadiths (
  id       INTEGER PRIMARY KEY,
  book     TEXT NOT NULL,
  num      REAL NOT NULL,
  ar_num   REAL,
  chapter  INTEGER NOT NULL,
  text_bn  TEXT NOT NULL,
  text_ar  TEXT NOT NULL,
  grades   TEXT NOT NULL DEFAULT '[]'
);
CREATE UNIQUE INDEX hb_hadiths_book_num ON hb_hadiths (book, num);
CREATE INDEX hb_hadiths_chapter ON hb_hadiths (book, chapter, num);

-- Full-text index over the Bengali text (external content: stores only the index).
-- Bengali vowel signs and joiners are declared token characters, or words would split at every sign.
CREATE VIRTUAL TABLE hb_fts USING fts5 (text_bn, content = 'hb_hadiths', content_rowid = 'id', tokenize = "unicode61 remove_diacritics 0 tokenchars 'ঁংঃ়ািীুূৃৄেৈোৌ্ৗৢৣ‌‍'");

CREATE TABLE hb_meta (key TEXT PRIMARY KEY, value TEXT NOT NULL);

-- Full-text indexes for site search, so a search reads only the matching rows
-- instead of scanning every ayah or hadith with LIKE '%…%' (D1 counts every
-- scanned row against the daily read limit). Same Bengali tokenizer as hb_fts:
-- vowel signs, hasanta and nukta are part of a word, so prefix queries like
-- "নামাজ"* match নামাজের, নামাজী.

-- Quran: quran_ayahs is WITHOUT ROWID, so the index keeps its own copy of the
-- text with the ayah's key alongside. The Quran text never changes.
CREATE VIRTUAL TABLE IF NOT EXISTS quran_fts USING fts5 (text_bn, surah UNINDEXED, ayah UNINDEXED, tokenize = "unicode61 remove_diacritics 0 tokenchars 'ঁংঃ়ািীুূৃৄেৈোৌ্ৗৢৣ‌‍'");
INSERT INTO quran_fts (text_bn, surah, ayah) SELECT text_bn, surah, ayah FROM quran_ayahs WHERE text_bn IS NOT NULL AND text_bn <> '';

-- Topic hadiths: an index over hadiths.search_bn, reading the text from the table itself.
CREATE VIRTUAL TABLE IF NOT EXISTS hadiths_fts USING fts5 (search_bn, content = 'hadiths', content_rowid = 'id', tokenize = "unicode61 remove_diacritics 0 tokenchars 'ঁংঃ়ািীুূৃৄেৈোৌ্ৗৢৣ‌‍'");
INSERT INTO hadiths_fts (hadiths_fts) VALUES ('rebuild');
CREATE TRIGGER IF NOT EXISTS hadiths_fts_ai AFTER INSERT ON hadiths BEGIN
  INSERT INTO hadiths_fts (rowid, search_bn) VALUES (new.id, new.search_bn);
END;
CREATE TRIGGER IF NOT EXISTS hadiths_fts_ad AFTER DELETE ON hadiths BEGIN
  INSERT INTO hadiths_fts (hadiths_fts, rowid, search_bn) VALUES ('delete', old.id, old.search_bn);
END;
CREATE TRIGGER IF NOT EXISTS hadiths_fts_au AFTER UPDATE OF search_bn ON hadiths BEGIN
  INSERT INTO hadiths_fts (hadiths_fts, rowid, search_bn) VALUES ('delete', old.id, old.search_bn);
  INSERT INTO hadiths_fts (rowid, search_bn) VALUES (new.id, new.search_bn);
END;

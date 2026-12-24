-- Reports from readers about a post or page (wrong information, reference or translation errors ...).
CREATE TABLE content_reports (
  id          TEXT PRIMARY KEY,
  target_type TEXT NOT NULL,
  target_id   TEXT,
  page_url    TEXT NOT NULL,
  page_title  TEXT,
  reason      TEXT NOT NULL CHECK (reason IN ('wrong_info', 'reference', 'translation', 'typo', 'offensive', 'broken', 'other')),
  details     TEXT,
  reporter_id TEXT REFERENCES users (id) ON DELETE SET NULL,
  status      TEXT NOT NULL DEFAULT 'new' CHECK (status IN ('new', 'reviewing', 'resolved', 'dismissed')),
  admin_note  TEXT,
  handled_by  TEXT REFERENCES users (id) ON DELETE SET NULL,
  created_at  TEXT NOT NULL DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ', 'now')),
  handled_at  TEXT
);
CREATE INDEX content_reports_status_idx ON content_reports (status, created_at DESC);

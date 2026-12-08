CREATE TABLE IF NOT EXISTS blog_post_votes (
  post_slug TEXT NOT NULL,
  user_id TEXT NOT NULL,
  value INTEGER NOT NULL CHECK (value IN (-1, 1)),
  created_at TEXT NOT NULL,
  PRIMARY KEY (post_slug, user_id)
);

CREATE INDEX IF NOT EXISTS blog_post_votes_post ON blog_post_votes (post_slug);
CREATE INDEX IF NOT EXISTS blog_post_votes_user ON blog_post_votes (user_id);

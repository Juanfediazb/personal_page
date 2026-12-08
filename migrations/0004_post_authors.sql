-- Posts belong to the reader account that wrote them.

ALTER TABLE blog_posts ADD COLUMN user_id TEXT;

CREATE INDEX IF NOT EXISTS blog_posts_user ON blog_posts (user_id);

-- StarBridge (星桥) 数据库初始化脚本
-- 全新部署直接在空库里执行本文件即可；docker compose 会自动导入。

CREATE TABLE IF NOT EXISTS users (
  id BIGINT NOT NULL,
  type TEXT NOT NULL CHECK (type IN ('GitHub', 'Gitee')),
  name TEXT NOT NULL DEFAULT '',
  avatar TEXT NOT NULL DEFAULT '',
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  return_reminder_seen_at TIMESTAMPTZ,
  PRIMARY KEY (type, id)
);

CREATE TABLE IF NOT EXISTS cards (
  id BIGSERIAL PRIMARY KEY,
  type TEXT NOT NULL CHECK (type IN ('GitHub', 'Gitee')),
  user_id BIGINT NOT NULL,
  title TEXT NOT NULL,
  context TEXT NOT NULL DEFAULT '',
  repo_meta JSONB,
  repo_meta_at TIMESTAMPTZ,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_cards_type_updated_at ON cards (type, updated_at DESC);
CREATE INDEX IF NOT EXISTS idx_cards_user ON cards (type, user_id);

CREATE TABLE IF NOT EXISTS user_star (
  id BIGSERIAL PRIMARY KEY,
  type TEXT NOT NULL CHECK (type IN ('GitHub', 'Gitee')),
  user_id BIGINT NOT NULL,
  card_id BIGINT NOT NULL,
  card_title TEXT NOT NULL,
  author_id BIGINT NOT NULL,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  UNIQUE (type, user_id, card_id)
);

CREATE INDEX IF NOT EXISTS idx_user_star_user ON user_star (type, user_id);
CREATE INDEX IF NOT EXISTS idx_user_star_card ON user_star (card_id);

CREATE TABLE IF NOT EXISTS user_fork (
  id BIGSERIAL PRIMARY KEY,
  type TEXT NOT NULL CHECK (type IN ('GitHub', 'Gitee')),
  user_id BIGINT NOT NULL,
  card_id BIGINT NOT NULL,
  card_title TEXT NOT NULL,
  author_id BIGINT NOT NULL,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  UNIQUE (type, user_id, card_id)
);

CREATE INDEX IF NOT EXISTS idx_user_fork_user ON user_fork (type, user_id);
CREATE INDEX IF NOT EXISTS idx_user_fork_card ON user_fork (card_id);
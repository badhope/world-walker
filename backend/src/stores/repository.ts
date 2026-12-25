import { Pool, type PoolClient } from 'pg'
import serviceConfig from '../config'
import { badRequest, conflict, forbidden, notFound } from '../errors'
import type {
  ActivityItem,
  AuthType,
  Card,
  CardHelper,
  CardHelpers,
  CardOwner,
  GroupedCardsPage,
  RepoMeta,
  ReturnFavoriteItem,
  ReturnFavoritesPage,
  StarQuota,
  User,
  UserActivity,
  UserStar,
  UserSummary,
} from '../types'
import { normalizeRepoMeta } from '../utils/repo_meta'

interface UserRow {
  id: string
  type: AuthType
  name: string
  avatar: string
  created_at: Date
  updated_at: Date
}

interface CardRow {
  id: string
  type: AuthType
  user_id: string
  title: string
  context: string
  star_count?: number | string | null
  fork_count?: number | string | null
  repo_meta?: unknown
  repo_meta_at?: Date | null
  owner_name?: string | null
  owner_avatar?: string | null
  created_at: Date
  updated_at: Date
}

interface OwnerRow {
  user_id: string
  owner_name: string | null
  owner_avatar: string | null
}

interface UserStarRow {
  id: string
  type: AuthType
  user_id: string
  card_id: string
  card_title: string
  author_id: string
  created_at: Date
}

interface HelperRow {
  name: string | null
  avatar: string | null
  created_at: Date
}

interface ActivityRow {
  card_id: string
  title: string
  context: string
  owner_name: string | null
  owner_avatar: string | null
  star_count: number
  fork_count: number
  created_at: Date
}

interface ReturnFavoriteRow {
  claimer_id: string
  claim_count: number
  returned_count: number
  last_claimed_at: Date
  claimer_name: string
  claimer_avatar: string
  returned: boolean
  card_id: string | null
  card_title: string | null
  card_context: string | null
  card_updated_at: Date | null
}

export interface CardsPage {
  count: number
  data: Card[]
}

function toUser(row: UserRow): User {
  return {
    id: BigInt(row.id),
    type: row.type,
    name: row.name,
    avatar: row.avatar,
    createdAt: row.created_at,
    updatedAt: row.updated_at,
  }
}

function repoOwnerFromTitle(title: string): string {
  const matched = /^https:\/\/(?:github\.com|gitee\.com)\/([^/]+)\//.exec(title)
  return matched ? matched[1] : ''
}

function toCardOwner(row: CardRow): CardOwner | undefined {
  if (row.owner_name === undefined && row.owner_avatar === undefined) {
    return undefined
  }
  return {
    name: (row.owner_name || '').trim() || repoOwnerFromTitle(row.title) || '匿名作者',
    avatar: (row.owner_avatar || '').trim(),
  }
}

function toCard(row: CardRow): Card {
  const owner = toCardOwner(row)
  return {
    id: BigInt(row.id),
    type: row.type,
    userId: BigInt(row.user_id),
    title: row.title,
    context: row.context,
    starCount: Number(row.star_count ?? 0),
    forkCount: Number(row.fork_count ?? 0),
    repo: normalizeRepoMeta(row.repo_meta),
    repoMetaAt: row.repo_meta_at ? new Date(row.repo_meta_at) : null,
    ...(owner ? { owner } : {}),
    createdAt: row.created_at,
    updatedAt: row.updated_at,
  }
}

function toUserStar(row: UserStarRow): UserStar {
  return {
    id: BigInt(row.id),
    type: row.type,
    userId: BigInt(row.user_id),
    cardId: BigInt(row.card_id),
    cardTitle: row.card_title,
    authorId: BigInt(row.author_id),
    createdAt: row.created_at,
  }
}

function toCardHelper(row: HelperRow): CardHelper {
  return {
    name: (row.name || '').trim() || '匿名伙伴',
    avatar: (row.avatar || '').trim(),
    createdAt: row.created_at,
  }
}

function toActivityItem(row: ActivityRow, type: AuthType): ActivityItem {
  return {
    cardId: BigInt(row.card_id),
    type,
    title: row.title,
    context: row.context ?? '',
    owner: {
      name:
        (row.owner_name || '').trim() ||
        repoOwnerFromTitle(row.title) ||
        '匿名作者',
      avatar: (row.owner_avatar || '').trim(),
    },
    starCount: Number(row.star_count ?? 0),
    forkCount: Number(row.fork_count ?? 0),
    createdAt: row.created_at,
  }
}

function toReturnFavorite(
  row: ReturnFavoriteRow,
  type: AuthType,
): ReturnFavoriteItem {
  const card =
    row.card_id && row.card_updated_at
      ? {
          id: BigInt(row.card_id),
          title: row.card_title ?? '',
          context: row.card_context ?? '',
          updatedAt: row.card_updated_at,
        }
      : null
  return {
    claimer: {
      id: BigInt(row.claimer_id),
      type,
      name: row.claimer_name,
      avatar: row.claimer_avatar,
    },
    claimCount: Number(row.claim_count),
    returnedCount: Number(row.returned_count),
    lastClaimedAt: row.last_claimed_at,
    returned: row.returned,
    card,
  }
}

const PAGE_SIZE = 10
// 发现页按作者分组的“每页作者数”；一个作者的全部仓库始终放在同一页同一组里。
const GROUP_PAGE_SIZE = 4

export type GroupedSort = 'active' | 'stars' | 'forks'

export interface GroupedCardsOptions {
  query?: string
  sort?: GroupedSort
}

// 分组列表的公共筛选基础：按仓库名、推荐语、作者名、官方简介、语言、话题搜索。
const GROUPED_BASE_SELECT = `
  SELECT c.*,
    COALESCE(u.name, '') AS owner_name,
    COALESCE(u.avatar, '') AS owner_avatar,
    (SELECT COUNT(*)::int FROM user_star us
     WHERE us.type = c.type AND us.card_id = c.id) AS star_count,
    (SELECT COUNT(*)::int FROM user_fork uf
     WHERE uf.type = c.type AND uf.card_id = c.id) AS fork_count
  FROM cards c
  LEFT JOIN users u ON u.type = c.type AND u.id = c.user_id
  WHERE c.type = $1
    AND (
      $2 = ''
      OR strpos(lower(c.title), lower($2)) > 0
      OR strpos(lower(COALESCE(c.context, '')), lower($2)) > 0
      OR strpos(lower(COALESCE(u.name, '')), lower($2)) > 0
      OR strpos(lower(COALESCE(c.repo_meta->>'description', '')), lower($2)) > 0
      OR strpos(lower(COALESCE(c.repo_meta->>'language', '')), lower($2)) > 0
      OR strpos(lower(COALESCE(c.repo_meta->>'topics', '')), lower($2)) > 0
    )
`

export class RepositoryPostgres {
  private readonly pool: Pool

  constructor() {
    this.pool = new Pool({
      connectionString: serviceConfig.databaseUrl,
      max: 10,
      idleTimeoutMillis: 30_000,
    })
    // 连接池里空闲连接的异步错误不应该让整个进程崩溃
    this.pool.on('error', (err) => {
      console.error('[pg] idle client error', err)
    })
  }

  async ping(): Promise<void> {
    await this.pool.query('SELECT 1')
  }

  /**
   * 幂等的增量结构检查：老库启动时自动补上仓库元数据列与 Fork 记录表。
   * 只做新增，不删除/不改写已有数据。
   */
  async ensureSchema(): Promise<void> {
    await this.pool.query(`
      ALTER TABLE cards ADD COLUMN IF NOT EXISTS repo_meta JSONB;
      ALTER TABLE cards ADD COLUMN IF NOT EXISTS repo_meta_at TIMESTAMPTZ;
      ALTER TABLE users ADD COLUMN IF NOT EXISTS return_reminder_seen_at TIMESTAMPTZ;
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
    `)
  }

  async close(): Promise<void> {
    await this.pool.end()
  }

  private async withTransaction<T>(
    fn: (client: PoolClient) => Promise<T>,
  ): Promise<T> {
    const client = await this.pool.connect()
    try {
      await client.query('BEGIN')
      const result = await fn(client)
      await client.query('COMMIT')
      return result
    } catch (err) {
      try {
        await client.query('ROLLBACK')
      } catch (rollbackErr) {
        console.error('[pg] rollback failed', rollbackErr)
      }
      throw err
    } finally {
      client.release()
    }
  }

  async upsertUser(
    type: AuthType,
    id: bigint,
    name: string,
    avatar: string,
  ): Promise<User> {
    const result = await this.pool.query(
      `INSERT INTO users (id, type, name, avatar, created_at, updated_at)
       VALUES ($1, $2, $3, $4, NOW(), NOW())
       ON CONFLICT (type, id)
       DO UPDATE SET name = EXCLUDED.name, avatar = EXCLUDED.avatar, updated_at = NOW()
       RETURNING *`,
      [id.toString(), type, name, avatar],
    )
    return toUser(result.rows[0] as UserRow)
  }

  async getUserById(type: AuthType, userId: bigint): Promise<User | undefined> {
    const result = await this.pool.query(
      'SELECT * FROM users WHERE type = $1 AND id = $2',
      [type, userId.toString()],
    )
    return result.rows[0] ? toUser(result.rows[0] as UserRow) : undefined
  }

  async getCardById(type: AuthType, cardId: bigint): Promise<Card | undefined> {
    const result = await this.pool.query(
      `SELECT cards.*,
         COALESCE(owners.name, '') AS owner_name,
         COALESCE(owners.avatar, '') AS owner_avatar,
         (SELECT COUNT(*)::int FROM user_star us
          WHERE us.type = cards.type AND us.card_id = cards.id) AS star_count,
         (SELECT COUNT(*)::int FROM user_fork uf
          WHERE uf.type = cards.type AND uf.card_id = cards.id) AS fork_count
       FROM cards
       LEFT JOIN users owners
         ON owners.type = cards.type AND owners.id = cards.user_id
       WHERE cards.type = $1 AND cards.id = $2`,
      [type, cardId.toString()],
    )
    return result.rows[0] ? toCard(result.rows[0] as CardRow) : undefined
  }

  /**
   * 按 owner/repo 查找公开卡片，用于可读项目页 /p/:owner/:repo。
   */
  async getCardByRepoFullName(
    type: AuthType,
    fullName: string,
  ): Promise<Card | undefined> {
    const host = type === 'Gitee' ? 'https://gitee.com' : 'https://github.com'
    const title = `${host}/${fullName}`
    const result = await this.pool.query(
      `SELECT cards.*,
         COALESCE(owners.name, '') AS owner_name,
         COALESCE(owners.avatar, '') AS owner_avatar,
         (SELECT COUNT(*)::int FROM user_star us
          WHERE us.type = cards.type AND us.card_id = cards.id) AS star_count,
         (SELECT COUNT(*)::int FROM user_fork uf
          WHERE uf.type = cards.type AND uf.card_id = cards.id) AS fork_count
       FROM cards
       LEFT JOIN users owners
         ON owners.type = cards.type AND owners.id = cards.user_id
       WHERE cards.type = $1 AND LOWER(cards.title) = LOWER($2)
       LIMIT 1`,
      [type, title],
    )
    return result.rows[0] ? toCard(result.rows[0] as CardRow) : undefined
  }

  /**
   * 站点地图索引：只取公开项目的最小字段。
   */
  async getPublicCardIndex(): Promise<
    Pick<Card, 'id' | 'type' | 'title' | 'updatedAt'>[]
  > {
    const result = await this.pool.query(
      `SELECT id, type, title, updated_at
       FROM cards
       ORDER BY updated_at DESC, id DESC
       LIMIT 5000`,
    )
    return (
      result.rows as Pick<CardRow, 'id' | 'type' | 'title' | 'updated_at'>[]
    ).map((row) => ({
      id: BigInt(row.id),
      type: row.type,
      title: row.title,
      updatedAt: new Date(row.updated_at),
    }))
  }

  /**
   * 发布互助仓库：免费发布，不再涉及任何货币或悬赏。
   */
  async createCard(
    userId: bigint,
    type: AuthType,
    title: string,
    context: string,
  ): Promise<Card> {
    const existing = await this.pool.query(
      'SELECT 1 FROM cards WHERE type = $1 AND user_id = $2 AND title = $3',
      [type, userId.toString(), title],
    )
    if ((existing.rowCount ?? 0) > 0) {
      throw conflict('REPO_ALREADY_PUBLISHED', '你已经发布过这个仓库了')
    }

    const result = await this.pool.query(
      `INSERT INTO cards
         (type, user_id, title, context, created_at, updated_at)
       VALUES ($1, $2, $3, $4, NOW(), NOW())
       RETURNING *, 0::int AS star_count, 0::int AS fork_count`,
      [type, userId.toString(), title, context],
    )
    return toCard(result.rows[0] as CardRow)
  }

  /**
   * 修改卡片：仓库地址发布后不可修改，只更新简介，校验归属。
   */
  async updateCard(
    cardId: bigint,
    type: AuthType,
    userId: bigint,
    title: string,
    context: string,
  ): Promise<Card> {
    return this.withTransaction(async (client) => {
      const found = await client.query(
        'SELECT * FROM cards WHERE id = $1 AND type = $2 FOR UPDATE',
        [cardId.toString(), type],
      )
      if (!found.rows[0]) throw notFound('CARD_NOT_FOUND', '卡片不存在')
      const card = found.rows[0] as CardRow
      if (BigInt(card.user_id) !== userId) {
        throw forbidden('NOT_CARD_OWNER', '只能修改自己发布的卡片')
      }
      if (card.title !== title) {
        throw badRequest(
          'REPO_URL_IMMUTABLE',
          '仓库地址发布后不可修改，如需更换请删除后重新发布',
        )
      }

      const updated = await client.query(
        `UPDATE cards
         SET context = $2,
             updated_at = NOW()
         WHERE id = $1
         RETURNING *,
           (SELECT COUNT(*)::int FROM user_star us
            WHERE us.type = $3 AND us.card_id = cards.id) AS star_count,
           (SELECT COUNT(*)::int FROM user_fork uf
            WHERE uf.type = $3 AND uf.card_id = cards.id) AS fork_count`,
        [cardId.toString(), context, type],
      )
      return toCard(updated.rows[0] as CardRow)
    })
  }

  /**
   * 删除卡片：校验归属后删除，不影响已有的互 Star 记录。
   */
  async deleteCard(
    type: AuthType,
    userId: bigint,
    cardId: bigint,
  ): Promise<void> {
    await this.withTransaction(async (client) => {
      const found = await client.query(
        'SELECT * FROM cards WHERE id = $1 AND type = $2 FOR UPDATE',
        [cardId.toString(), type],
      )
      if (!found.rows[0]) throw notFound('CARD_NOT_FOUND', '卡片不存在')
      const card = found.rows[0] as CardRow
      if (BigInt(card.user_id) !== userId) {
        throw forbidden('NOT_CARD_OWNER', '只能删除自己发布的卡片')
      }

      await client.query('DELETE FROM cards WHERE id = $1', [cardId.toString()])
    })
  }

  async findUserStar(
    type: AuthType,
    userId: bigint,
    cardId: bigint,
  ): Promise<boolean> {
    const result = await this.pool.query(
      'SELECT 1 FROM user_star WHERE type = $1 AND user_id = $2 AND card_id = $3',
      [type, userId.toString(), cardId.toString()],
    )
    return (result.rowCount ?? 0) > 0
  }

  /**
   * 帮点 Star：记录互助关系并返回最新卡片；同一用户对同一卡片只能帮点一次。
   */
  async starCard(
    type: AuthType,
    userId: bigint,
    cardId: bigint,
  ): Promise<Card> {
    return this.withTransaction(async (client) => {
      const found = await client.query(
        'SELECT * FROM cards WHERE id = $1 AND type = $2 FOR UPDATE',
        [cardId.toString(), type],
      )
      if (!found.rows[0]) throw notFound('CARD_NOT_FOUND', '卡片不存在')
      const card = found.rows[0] as CardRow

      if (BigInt(card.user_id) === userId) {
        throw badRequest('CANNOT_STAR_OWN_CARD', '不能给自己发布的仓库点 Star')
      }

      const existed = await client.query(
        'SELECT 1 FROM user_star WHERE type = $1 AND user_id = $2 AND card_id = $3',
        [type, userId.toString(), cardId.toString()],
      )
      if ((existed.rowCount ?? 0) > 0) {
        throw conflict('ALREADY_STARRED', '你已经帮这个仓库点过 Star 了')
      }

      await client.query(
        `INSERT INTO user_star (type, user_id, card_id, card_title, author_id, created_at)
         VALUES ($1, $2, $3, $4, $5, NOW())`,
        [
          type,
          userId.toString(),
          cardId.toString(),
          card.title,
          card.user_id,
        ],
      )

      const updated = await client.query(
        `UPDATE cards
         SET updated_at = NOW()
         WHERE id = $1
         RETURNING *,
           (SELECT COUNT(*)::int FROM user_star us
            WHERE us.type = $2 AND us.card_id = cards.id) AS star_count,
           (SELECT COUNT(*)::int FROM user_fork uf
            WHERE uf.type = $2 AND uf.card_id = cards.id) AS fork_count`,
        [cardId.toString(), type],
      )

      return toCard(updated.rows[0] as CardRow)
    })
  }

  async findUserFork(
    type: AuthType,
    userId: bigint,
    cardId: bigint,
  ): Promise<boolean> {
    const result = await this.pool.query(
      'SELECT 1 FROM user_fork WHERE type = $1 AND user_id = $2 AND card_id = $3',
      [type, userId.toString(), cardId.toString()],
    )
    return (result.rowCount ?? 0) > 0
  }

  async getUserForkedCardIds(
    type: AuthType,
    userId: bigint,
  ): Promise<string[]> {
    const result = await this.pool.query(
      'SELECT card_id FROM user_fork WHERE type = $1 AND user_id = $2',
      [type, userId.toString()],
    )
    return (result.rows as { card_id: string }[]).map((row) =>
      String(row.card_id),
    )
  }

  /**
   * 记录一次站内 Fork：平台上的 Fork 已由控制器调用授权接口完成。
   * 同一用户对同一卡片只记录一次，不重复计数。
   */
  async forkCard(
    type: AuthType,
    userId: bigint,
    cardId: bigint,
  ): Promise<Card> {
    await this.withTransaction(async (client) => {
      const found = await client.query(
        'SELECT * FROM cards WHERE id = $1 AND type = $2 FOR UPDATE',
        [cardId.toString(), type],
      )
      if (!found.rows[0]) throw notFound('CARD_NOT_FOUND', '卡片不存在')
      const card = found.rows[0] as CardRow
      if (BigInt(card.user_id) === userId) {
        throw badRequest('CANNOT_FORK_OWN_CARD', '不能 Fork 自己发布的仓库')
      }
      const existed = await client.query(
        'SELECT 1 FROM user_fork WHERE type = $1 AND user_id = $2 AND card_id = $3',
        [type, userId.toString(), cardId.toString()],
      )
      if ((existed.rowCount ?? 0) > 0) {
        throw conflict('ALREADY_FORKED', '你已经 Fork 过这个仓库了')
      }
      await client.query(
        `INSERT INTO user_fork (type, user_id, card_id, card_title, author_id, created_at)
         VALUES ($1, $2, $3, $4, $5, NOW())`,
        [type, userId.toString(), cardId.toString(), card.title, card.user_id],
      )
      await client.query(
        'UPDATE cards SET updated_at = NOW() WHERE id = $1 AND type = $2',
        [cardId.toString(), type],
      )
    })
    const updated = await this.getCardById(type, cardId)
    if (!updated) throw notFound('CARD_NOT_FOUND', '卡片不存在')
    return updated
  }

  /**
   * 保存仓库元数据快照；meta 为 null 表示本次获取失败，只刷新尝试时间并保留旧快照。
   */
  async saveRepoMeta(
    cardId: bigint,
    type: AuthType,
    meta: RepoMeta | null,
  ): Promise<void> {
    if (meta) {
      await this.pool.query(
        `UPDATE cards
         SET repo_meta = $3::jsonb, repo_meta_at = NOW()
         WHERE id = $1 AND type = $2`,
        [cardId.toString(), type, JSON.stringify(meta)],
      )
    } else {
      await this.pool.query(
        `UPDATE cards
         SET repo_meta_at = NOW()
         WHERE id = $1 AND type = $2`,
        [cardId.toString(), type],
      )
    }
  }

  async getCardsByTimeSort(
    type: AuthType,
    offset: number,
  ): Promise<CardsPage> {
    const safeOffset = Math.max(0, Math.floor(offset) || 0)
    const [listResult, countResult] = await Promise.all([
      this.pool.query(
        `SELECT cards.*,
           COALESCE(owners.name, '') AS owner_name,
           COALESCE(owners.avatar, '') AS owner_avatar,
           (SELECT COUNT(*)::int FROM user_star us
            WHERE us.type = cards.type AND us.card_id = cards.id) AS star_count,
           (SELECT COUNT(*)::int FROM user_fork uf
            WHERE uf.type = cards.type AND uf.card_id = cards.id) AS fork_count
         FROM cards
         LEFT JOIN users owners
           ON owners.type = cards.type AND owners.id = cards.user_id
         WHERE cards.type = $1
         ORDER BY cards.updated_at DESC, cards.id DESC
         LIMIT $2 OFFSET $3`,
        [type, PAGE_SIZE, safeOffset],
      ),
      this.pool.query(
        'SELECT COUNT(*)::int AS count FROM cards WHERE type = $1',
        [type],
      ),
    ])
    return {
      count: countResult.rows[0].count as number,
      data: (listResult.rows as CardRow[]).map(toCard),
    }
  }

  async getCardsByUserId(
    type: AuthType,
    userId: bigint,
    offset: number,
  ): Promise<CardsPage> {
    const safeOffset = Math.max(0, Math.floor(offset) || 0)
    const [listResult, countResult] = await Promise.all([
      this.pool.query(
        `SELECT cards.*,
           COALESCE(owners.name, '') AS owner_name,
           COALESCE(owners.avatar, '') AS owner_avatar,
           (SELECT COUNT(*)::int FROM user_star us
            WHERE us.type = cards.type AND us.card_id = cards.id) AS star_count,
           (SELECT COUNT(*)::int FROM user_fork uf
            WHERE uf.type = cards.type AND uf.card_id = cards.id) AS fork_count
         FROM cards
         LEFT JOIN users owners
           ON owners.type = cards.type AND owners.id = cards.user_id
         WHERE cards.type = $1 AND cards.user_id = $2
         ORDER BY cards.updated_at DESC, cards.id DESC
         LIMIT $3 OFFSET $4`,
        [type, userId.toString(), PAGE_SIZE, safeOffset],
      ),
      this.pool.query(
        'SELECT COUNT(*)::int AS count FROM cards WHERE type = $1 AND user_id = $2',
        [type, userId.toString()],
      ),
    ])
    return {
      count: countResult.rows[0].count as number,
      data: (listResult.rows as CardRow[]).map(toCard),
    }
  }

  /**
   * 发现页按发布者分组：同一作者的仓库放在同一组，绝不跨页拆散。
   * 作者按最近更新时间排序；组内仓库也按最近更新时间排序。
   */
  async getGroupedCards(
    type: AuthType,
    page: number,
    options: GroupedCardsOptions = {},
  ): Promise<GroupedCardsPage> {
    const safePage = Math.max(1, Math.floor(page) || 1)
    const offset = (safePage - 1) * GROUP_PAGE_SIZE
    const query = String(options.query || '').trim().slice(0, 60)
    const sort: GroupedSort =
      options.sort === 'stars' || options.sort === 'forks'
        ? options.sort
        : 'active'
    const baseWithGrouped = `WITH base AS (${GROUPED_BASE_SELECT})`

    const [ownerList, countResult] = await Promise.all([
      this.pool.query(
        `${baseWithGrouped}
         SELECT user_id,
           COALESCE(MAX(owner_name), '') AS owner_name,
           COALESCE(MAX(owner_avatar), '') AS owner_avatar
         FROM base
         GROUP BY user_id
         ORDER BY
           CASE WHEN $3 = 'stars' THEN SUM(star_count) ELSE 0 END DESC,
           CASE WHEN $3 = 'forks' THEN SUM(fork_count) ELSE 0 END DESC,
           MAX(updated_at) DESC,
           user_id DESC
         LIMIT $4 OFFSET $5`,
        [type, query, sort, GROUP_PAGE_SIZE, offset],
      ),
      this.pool.query(
        `${baseWithGrouped}
         SELECT COUNT(*)::int AS count,
           COUNT(DISTINCT user_id)::int AS owner_count
         FROM base`,
        [type, query],
      ),
    ])

    const ownerRows = ownerList.rows as OwnerRow[]
    const cardsByUser = new Map<string, Card[]>()
    if (ownerRows.length) {
      const ownerIds = ownerRows.map((row) => row.user_id)
      const cardsResult = await this.pool.query(
        `${baseWithGrouped}
         SELECT *
         FROM base
         WHERE user_id = ANY($3::bigint[])
         ORDER BY
           CASE WHEN $4 = 'stars' THEN star_count ELSE 0 END DESC,
           CASE WHEN $4 = 'forks' THEN fork_count ELSE 0 END DESC,
           updated_at DESC,
           id DESC`,
        [type, query, ownerIds, sort],
      )
      for (const row of cardsResult.rows as CardRow[]) {
        const card = toCard(row)
        const list = cardsByUser.get(row.user_id)
        if (list) list.push(card)
        else cardsByUser.set(row.user_id, [card])
      }
    }

    const groups = ownerRows.map((row) => {
      const cards = cardsByUser.get(row.user_id) || []
      const owner: CardOwner = {
        name:
          (row.owner_name || '').trim() ||
          repoOwnerFromTitle(cards[0]?.title || '') ||
          '匿名作者',
        avatar: (row.owner_avatar || '').trim(),
      }
      return {
        userId: BigInt(row.user_id),
        owner,
        cards,
      }
    })

    return {
      count: countResult.rows[0].count as number,
      ownerCount: countResult.rows[0].owner_count as number,
      pageSize: GROUP_PAGE_SIZE,
      groups,
    }
  }

  /**
   * 项目的最近帮点 / Fork 伙伴：只返回公开昵称、头像与操作时间，不暴露 userId。
   */
  async getCardHelpers(
    type: AuthType,
    cardId: bigint,
    limit = 8,
  ): Promise<CardHelpers> {
    const safeLimit = Math.min(Math.max(1, Math.floor(limit) || 8), 20)
    const [starResult, forkResult] = await Promise.all([
      this.pool.query(
        `SELECT COALESCE(u.name, '') AS name,
           COALESCE(u.avatar, '') AS avatar,
           us.created_at
         FROM user_star us
         JOIN users u ON u.type = us.type AND u.id = us.user_id
         WHERE us.type = $1 AND us.card_id = $2
         ORDER BY us.created_at DESC, us.id DESC
         LIMIT $3`,
        [type, cardId.toString(), safeLimit],
      ),
      this.pool.query(
        `SELECT COALESCE(u.name, '') AS name,
           COALESCE(u.avatar, '') AS avatar,
           uf.created_at
         FROM user_fork uf
         JOIN users u ON u.type = uf.type AND u.id = uf.user_id
         WHERE uf.type = $1 AND uf.card_id = $2
         ORDER BY uf.created_at DESC, uf.id DESC
         LIMIT $3`,
        [type, cardId.toString(), safeLimit],
      ),
    ])
    return {
      starHelpers: (starResult.rows as HelperRow[]).map(toCardHelper),
      forkHelpers: (forkResult.rows as HelperRow[]).map(toCardHelper),
    }
  }

  /**
   * 同作者的其他公开仓库（用于项目详情里的作者项目串联）。
   */
  async getOwnerOtherCards(
    type: AuthType,
    userId: bigint,
    excludeCardId: bigint,
    limit = 12,
  ): Promise<Card[]> {
    const safeLimit = Math.min(Math.max(1, Math.floor(limit) || 12), 30)
    const result = await this.pool.query(
      `SELECT cards.*,
         COALESCE(owners.name, '') AS owner_name,
         COALESCE(owners.avatar, '') AS owner_avatar,
         (SELECT COUNT(*)::int FROM user_star us
          WHERE us.type = cards.type AND us.card_id = cards.id) AS star_count,
         (SELECT COUNT(*)::int FROM user_fork uf
          WHERE uf.type = cards.type AND uf.card_id = cards.id) AS fork_count
       FROM cards
       LEFT JOIN users owners
         ON owners.type = cards.type AND owners.id = cards.user_id
       WHERE cards.type = $1
         AND cards.user_id = $2
         AND cards.id <> $3
       ORDER BY cards.updated_at DESC, cards.id DESC
       LIMIT $4`,
      [type, userId.toString(), excludeCardId.toString(), safeLimit],
    )
    return (result.rows as CardRow[]).map(toCard)
  }

  /**
   * 我的仓库总览：只统计当前仍存在的仓库与真实完成的站内 Star / Fork。
   */
  async getUserSummary(type: AuthType, userId: bigint): Promise<UserSummary> {
    const result = await this.pool.query(
      `SELECT
         (SELECT COUNT(*)::int FROM cards
          WHERE type = $1 AND user_id = $2) AS card_count,
         (SELECT COUNT(*)::int
          FROM user_star us
          JOIN cards c ON c.type = us.type AND c.id = us.card_id
          WHERE us.type = $1 AND us.author_id = $2 AND c.user_id = $2) AS received_stars,
         (SELECT COUNT(*)::int
          FROM user_fork uf
          JOIN cards c ON c.type = uf.type AND c.id = uf.card_id
          WHERE uf.type = $1 AND uf.author_id = $2 AND c.user_id = $2) AS received_forks,
         (SELECT COUNT(*)::int
          FROM user_star us
          JOIN cards c ON c.type = us.type AND c.id = us.card_id
          WHERE us.type = $1 AND us.user_id = $2 AND c.user_id <> $2) AS given_stars,
         (SELECT COUNT(*)::int
          FROM user_fork uf
          JOIN cards c ON c.type = uf.type AND c.id = uf.card_id
          WHERE uf.type = $1 AND uf.user_id = $2 AND c.user_id <> $2) AS given_forks,
         (SELECT COALESCE(SUM(
            CASE WHEN (c.repo_meta->>'stars') ~ '^[0-9]+$'
              THEN (c.repo_meta->>'stars')::bigint ELSE 0 END
          ), 0)::bigint
          FROM cards c
          WHERE c.type = $1 AND c.user_id = $2) AS platform_stars,
         (SELECT COALESCE(SUM(
            CASE WHEN (c.repo_meta->>'forks') ~ '^[0-9]+$'
              THEN (c.repo_meta->>'forks')::bigint ELSE 0 END
          ), 0)::bigint
          FROM cards c
          WHERE c.type = $1 AND c.user_id = $2) AS platform_forks`,
      [type, userId.toString()],
    )
    const row = result.rows[0] as Record<string, string | number | null>
    return {
      cardCount: Number(row.card_count ?? 0),
      receivedStars: Number(row.received_stars ?? 0),
      receivedForks: Number(row.received_forks ?? 0),
      givenStars: Number(row.given_stars ?? 0),
      givenForks: Number(row.given_forks ?? 0),
      platformStars: Number(row.platform_stars ?? 0),
      platformForks: Number(row.platform_forks ?? 0),
    }
  }

  /**
   * 我帮过的项目：按最近一次实际帮点 / Fork 时间倒序，只返回当前仍存在的仓库。
   */
  async getUserActivity(type: AuthType, userId: bigint): Promise<UserActivity> {
    const buildActivityQuery = (table: 'user_star' | 'user_fork') => `
      SELECT acted.card_id,
        c.title,
        c.context,
        COALESCE(owners.name, '') AS owner_name,
        COALESCE(owners.avatar, '') AS owner_avatar,
        acted.created_at,
        (SELECT COUNT(*)::int FROM user_star s2
         WHERE s2.type = c.type AND s2.card_id = c.id) AS star_count,
        (SELECT COUNT(*)::int FROM user_fork f2
         WHERE f2.type = c.type AND f2.card_id = c.id) AS fork_count
      FROM ${table} acted
      JOIN cards c ON c.type = acted.type AND c.id = acted.card_id
      LEFT JOIN users owners ON owners.type = c.type AND owners.id = c.user_id
      WHERE acted.type = $1 AND acted.user_id = $2
      ORDER BY acted.created_at DESC, acted.id DESC
      LIMIT 50
    `
    const [starResult, forkResult] = await Promise.all([
      this.pool.query(buildActivityQuery('user_star'), [type, userId.toString()]),
      this.pool.query(buildActivityQuery('user_fork'), [type, userId.toString()]),
    ])
    return {
      stars: (starResult.rows as ActivityRow[]).map((row) =>
        toActivityItem(row, type),
      ),
      forks: (forkResult.rows as ActivityRow[]).map((row) =>
        toActivityItem(row, type),
      ),
    }
  }

  async getUserStarred(type: AuthType, userId: bigint): Promise<UserStar[]> {
    const result = await this.pool.query(
      `SELECT * FROM user_star
       WHERE type = $1 AND user_id = $2
       ORDER BY created_at DESC`,
      [type, userId.toString()],
    )
    return (result.rows as UserStarRow[]).map(toUserStar)
  }

  /**
   * 回赞提醒：列出帮过我的 Star 的人，并附上对方当前还可以回赞的仓库。
   * - 对等规则：对方帮过我 claimCount 次，我至少要帮回去 returnedCount 次
   * - returned：returnedCount >= claimCount 时为 true
   * - card：对方当前发布、且我还没帮点过的仓库（没有则为 null）
   * - pending：还差回 Star 且对方有可回赞仓库的人数
   */
  async getReturnFavorites(
    type: AuthType,
    userId: bigint,
  ): Promise<ReturnFavoritesPage> {
    const params = [type, userId.toString()]
    const [listResult, countResult, pendingResult, seenResult, quotaState] = await Promise.all([
      this.pool.query(
        `WITH claims AS (
           SELECT us.user_id AS claimer_id,
                  COUNT(*)::int AS claim_count,
                  MAX(us.created_at) AS last_claimed_at
           FROM user_star us
           WHERE us.type = $1 AND us.author_id = $2
           GROUP BY us.user_id
         ),
         backs AS (
           SELECT us.author_id AS claimer_id,
                  COUNT(*)::int AS returned_count
           FROM user_star us
           WHERE us.type = $1 AND us.user_id = $2
           GROUP BY us.author_id
         ),
         enriched AS (
           SELECT c.claimer_id,
                  c.claim_count,
                  COALESCE(b.returned_count, 0)::int AS returned_count,
                  c.last_claimed_at,
                  u.name AS claimer_name,
                  u.avatar AS claimer_avatar,
                  (COALESCE(b.returned_count, 0) >= c.claim_count) AS returned,
                  card.id AS card_id,
                  card.title AS card_title,
                  card.context AS card_context,
                  card.updated_at AS card_updated_at
           FROM claims c
           JOIN users u ON u.type = $1 AND u.id = c.claimer_id
           LEFT JOIN backs b ON b.claimer_id = c.claimer_id
           LEFT JOIN LATERAL (
             SELECT c2.id,
                    c2.title,
                    c2.context,
                    c2.updated_at
             FROM cards c2
             WHERE c2.type = $1
               AND c2.user_id = c.claimer_id
               AND NOT EXISTS (
                 SELECT 1
                 FROM user_star mine
                 WHERE mine.type = $1
                   AND mine.user_id = $2
                   AND mine.card_id = c2.id
               )
             ORDER BY c2.updated_at DESC, c2.id DESC
             LIMIT 1
           ) card ON TRUE
         )
         SELECT *
         FROM enriched
         ORDER BY
           CASE WHEN NOT returned AND card_id IS NOT NULL THEN 0 ELSE 1 END,
           returned ASC,
           last_claimed_at DESC,
           claimer_id ASC
         LIMIT 50`,
        params,
      ),
      this.pool.query(
        `SELECT COUNT(DISTINCT us.user_id)::int AS count
         FROM user_star us
         WHERE us.type = $1 AND us.author_id = $2`,
        params,
      ),
      this.pool.query(
        `WITH claims AS (
           SELECT us.user_id AS claimer_id,
                  COUNT(*)::int AS claim_count
           FROM user_star us
           WHERE us.type = $1 AND us.author_id = $2
           GROUP BY us.user_id
         ),
         backs AS (
           SELECT us.author_id AS claimer_id,
                  COUNT(*)::int AS returned_count
           FROM user_star us
           WHERE us.type = $1 AND us.user_id = $2
           GROUP BY us.author_id
         )
         SELECT COUNT(*)::int AS count
         FROM claims c
         LEFT JOIN backs b ON b.claimer_id = c.claimer_id
         WHERE COALESCE(b.returned_count, 0) < c.claim_count
         AND EXISTS (
           SELECT 1
           FROM cards c2
           WHERE c2.type = $1
             AND c2.user_id = c.claimer_id
             AND NOT EXISTS (
               SELECT 1
               FROM user_star mine
               WHERE mine.type = $1
                 AND mine.user_id = $2
                 AND mine.card_id = c2.id
             )
         )`,
        params,
      ),
      this.pool.query(
        `SELECT return_reminder_seen_at
         FROM users
         WHERE type = $1 AND id = $2`,
        params,
      ),
      this.getStarQuota(type, userId),
    ])
    const seenAtRaw = seenResult.rows[0]?.return_reminder_seen_at as Date | string | null | undefined
    const seenAtMs = seenAtRaw ? new Date(seenAtRaw).getTime() : 0
    const data = (listResult.rows as ReturnFavoriteRow[]).map((row) =>
      toReturnFavorite(row, type),
    )
    const unseen = data.filter(
      (item) =>
        !item.returned &&
        item.card &&
        new Date(item.lastClaimedAt).getTime() > seenAtMs,
    )
    return {
      count: countResult.rows[0].count as number,
      pending: pendingResult.rows[0].count as number,
      unseen: unseen.length,
      unseenData: unseen.slice(0, 3),
      quota: quotaState.quota,
      data,
    }
  }

  /**
   * 每日 Star 配额（按北京时间自然日）与最近一次帮点时间；
   * 只统计通过星桥完成的 Star，用于站内风控护栏，不代表 GitHub / Gitee 的全局限额。
   */
  async getStarQuota(
    type: AuthType,
    userId: bigint,
  ): Promise<{ quota: StarQuota; lastStarAt: Date | null }> {
    const result = await this.pool.query(
      `WITH bounds AS (
         SELECT date_trunc('day', NOW() AT TIME ZONE 'Asia/Shanghai') AT TIME ZONE 'Asia/Shanghai' AS day_start,
                (date_trunc('day', NOW() AT TIME ZONE 'Asia/Shanghai') + interval '1 day') AT TIME ZONE 'Asia/Shanghai' AS reset_at
       )
       SELECT
         COUNT(*) FILTER (WHERE us.created_at >= bounds.day_start)::int AS used,
         MAX(us.created_at) AS last_star_at,
         MAX(bounds.reset_at) AS reset_at
       FROM bounds
       LEFT JOIN user_star us ON us.type = $1 AND us.user_id = $2`,
      [type, userId.toString()],
    )
    const row = result.rows[0] as {
      used: number | string
      last_star_at: Date | string | null
      reset_at: Date | string
    }
    const used = Number(row?.used) || 0
    const limit = serviceConfig.starDailyLimit
    return {
      quota: {
        limit,
        used,
        remaining: Math.max(0, limit - used),
        resetAt: new Date(row?.reset_at ?? Date.now()),
      },
      lastStarAt: row?.last_star_at ? new Date(row.last_star_at) : null,
    }
  }

  /** 记下回赞提醒已看到的时间；之后新收到的 Star 才会再次弹提醒。 */
  async markReturnReminderSeen(type: AuthType, userId: bigint): Promise<Date> {
    const result = await this.pool.query(
      `UPDATE users
       SET return_reminder_seen_at = NOW()
       WHERE type = $1 AND id = $2
       RETURNING return_reminder_seen_at`,
      [type, userId.toString()],
    )
    const seenAt = result.rows[0]?.return_reminder_seen_at as Date | string | undefined
    return seenAt ? new Date(seenAt) : new Date()
  }
}
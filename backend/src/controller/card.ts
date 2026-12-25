import axios from 'axios'
import type { Context } from 'koa'
import { getAccessToken, getAuth, requireAuth } from '../auth/session'
import {
  AppError,
  badRequest,
  conflict,
  forbidden,
  notFound,
  unauthorized,
} from '../errors'
import serviceConfig from '../config'
import { hydrateCardsMeta, refreshCardMeta } from '../services/repo_meta'
import { requestGithub } from '../services/platform_http'
import { repository } from '../stores'
import { isAuthType, type AuthType, type Card } from '../types'

const REPO_PATTERNS: Record<AuthType, RegExp> = {
  GitHub: /^https:\/\/github\.com\/([\w.-]+)\/([\w.-]+)\/?$/,
  Gitee: /^https:\/\/gitee\.com\/([\w.-]+)\/([\w.-]+)\/?$/,
}

const REPO_HOSTS: Record<AuthType, string> = {
  GitHub: 'https://github.com',
  Gitee: 'https://gitee.com',
}

function getBody(ctx: Context): Record<string, unknown> {
  return (ctx.request.body ?? {}) as Record<string, unknown>
}

function parseAuthType(value: unknown): AuthType {
  if (!isAuthType(value)) {
    throw badRequest('INVALID_TYPE', 'type 必须是 GitHub 或 Gitee')
  }
  return value
}

function parsePositiveBigInt(value: unknown, field: string, max: bigint): bigint {
  const text =
    typeof value === 'string' || typeof value === 'number'
      ? String(value).trim()
      : ''
  if (!/^\d+$/.test(text)) {
    throw badRequest('INVALID_PARAM', `${field} 不合法`)
  }
  const parsed = BigInt(text)
  if (parsed <= 0n || parsed > max) {
    throw badRequest('INVALID_PARAM', `${field} 超出允许范围`)
  }
  return parsed
}

function parseOffset(value: unknown): number {
  if (typeof value !== 'string' || !/^\d+$/.test(value)) return 0
  return Math.min(Number(value), 100_000)
}

function parsePage(value: unknown): number {
  if (typeof value !== 'string' || !/^\d+$/.test(value)) return 1
  return Math.min(Math.max(1, Number(value)), 10_000)
}

function parseRepoUrl(type: AuthType, raw: unknown): { url: string; fullName: string } {
  if (typeof raw !== 'string') {
    throw badRequest('INVALID_REPO_URL', '项目链接格式不正确')
  }
  const trimmed = raw.trim()
  if (trimmed.length > 200) {
    throw badRequest('INVALID_REPO_URL', '项目链接过长')
  }
  const matched = REPO_PATTERNS[type].exec(trimmed)
  if (!matched) {
    const example =
      type === 'GitHub'
        ? 'https://github.com/owner/repo'
        : 'https://gitee.com/owner/repo'
    throw badRequest(
      'INVALID_REPO_URL',
      `请输入正确的 ${type} 仓库地址，例如 ${example}`,
    )
  }
  const owner = matched[1]
  let repo = matched[2]
  if (repo.toLowerCase().endsWith('.git')) {
    repo = repo.slice(0, -4)
  }
  if (
    !repo ||
    owner === '.' ||
    owner === '..' ||
    repo === '.' ||
    repo === '..' ||
    owner.length > 100 ||
    repo.length > 100
  ) {
    throw badRequest('INVALID_REPO_URL', '项目链接格式不正确')
  }
  return {
    url: `${REPO_HOSTS[type]}/${owner}/${repo}`,
    fullName: `${owner}/${repo}`,
  }
}

function parseContext(raw: unknown): string {
  if (raw === undefined || raw === null) return ''
  if (typeof raw !== 'string') {
    throw badRequest('INVALID_CONTEXT', '卡片描述格式不正确')
  }
  const text = raw.trim()
  if (text.length > 500) {
    throw badRequest('INVALID_CONTEXT', '卡片描述不能超过 500 字')
  }
  return text
}

function toPublicCard(card: Card, starred: boolean, forked = false) {
  const { userId: _userId, repoMetaAt: _repoMetaAt, ...rest } = card
  return { ...rest, starred, forked }
}

function logPlatformError(
  action: string,
  platform: string,
  err: unknown,
): void {
  if (axios.isAxiosError(err)) {
    console.error(
      `[${action}/${platform}] request failed`,
      err.response?.status,
      err.response?.data,
    )
  } else {
    console.error(`[${action}/${platform}] request failed`, err)
  }
}

async function starOnGitHub(token: string, fullName: string): Promise<boolean> {
  try {
    await requestGithub((client) =>
      client.put(`https://api.github.com/user/starred/${fullName}`, null, {
        headers: {
          Authorization: `Bearer ${token}`,
          'Content-Length': '0',
        },
        timeout: 15_000,
      }),
    )
    return true
  } catch (err) {
    logPlatformError('star', 'GitHub', err)
    return false
  }
}

async function starOnGitee(token: string, fullName: string): Promise<boolean> {
  try {
    await axios.put(`https://gitee.com/api/v5/user/starred/${fullName}`, null, {
      // Gitee API v5 文档使用 access_token 查询参数认证
      params: { access_token: token },
      headers: {
        Accept: 'application/json',
        'Content-Length': '0',
      },
      timeout: 10_000,
    })
    return true
  } catch (err) {
    logPlatformError('star', 'Gitee', err)
    return false
  }
}

async function forkOnGitHub(token: string, fullName: string): Promise<boolean> {
  try {
    await requestGithub((client) =>
      client.post(
        `https://api.github.com/repos/${fullName}/forks`,
        {},
        {
          headers: {
            Authorization: `Bearer ${token}`,
          },
          timeout: 15_000,
        },
      ),
    )
    return true
  } catch (err) {
    logPlatformError('fork', 'GitHub', err)
    return false
  }
}

async function forkOnGitee(token: string, fullName: string): Promise<boolean> {
  try {
    await axios.post(`https://gitee.com/api/v5/repos/${fullName}/forks`, null, {
      params: { access_token: token },
      headers: {
        Accept: 'application/json',
        'Content-Length': '0',
      },
      timeout: 15_000,
    })
    return true
  } catch (err) {
    logPlatformError('fork', 'Gitee', err)
    return false
  }
}

interface ViewerState {
  userId?: bigint
  starredIds: Set<string>
  forkedIds: Set<string>
  token?: string
}

async function getViewerState(
  ctx: Context,
  type: AuthType,
): Promise<ViewerState> {
  const auth = getAuth(ctx)
  if (!auth || auth.type !== type) {
    return { starredIds: new Set(), forkedIds: new Set() }
  }
  const [starred, forkedCardIds] = await Promise.all([
    repository.getUserStarred(type, auth.user.id),
    repository.getUserForkedCardIds(type, auth.user.id),
  ])
  return {
    userId: auth.user.id,
    starredIds: new Set(starred.map((item) => item.cardId.toString())),
    forkedIds: new Set(forkedCardIds),
    token: getAccessToken(ctx) || undefined,
  }
}

export class CardController {
  async getCardsByTimeSort(ctx: Context) {
    const type = parseAuthType(ctx.query.type)
    const data = await repository.getCardsByTimeSort(type, parseOffset(ctx.query.start))

    const viewer = await getViewerState(ctx, type)
    await hydrateCardsMeta(data.data, viewer.token)

    ctx.body = {
      count: data.count,
      data: data.data.map((card) =>
        toPublicCard(
          card,
          viewer.starredIds.has(card.id.toString()),
          viewer.forkedIds.has(card.id.toString()),
        ),
      ),
    }
  }

  /**
   * 项目广场：按发布者分组返回仓库，便于看清同一作者的项目和帮点关系。
   * 不返回 userId；同一作者的全部仓库在同一组里，按作者组分页。
   */
  async getCardsGrouped(ctx: Context) {
    const type = parseAuthType(ctx.query.type)
    const page = parsePage(ctx.query.page)
    const rawQuery = typeof ctx.query.q === 'string' ? ctx.query.q : ''
    const query = rawQuery.trim().slice(0, 60)
    const rawSort = typeof ctx.query.sort === 'string' ? ctx.query.sort : 'active'
    const sort =
      rawSort === 'stars' || rawSort === 'forks' ? rawSort : 'active'
    const data = await repository.getGroupedCards(type, page, { query, sort })

    const viewer = await getViewerState(ctx, type)
    const allCards = data.groups.flatMap((group) => group.cards)
    await hydrateCardsMeta(allCards, viewer.token)

    ctx.body = {
      count: data.count,
      ownerCount: data.ownerCount,
      page,
      pageSize: data.pageSize,
      pageCount: Math.ceil(data.ownerCount / data.pageSize),
      data: data.groups.map((group) => ({
        owner: group.owner,
        isOwner: Boolean(
          viewer.userId !== undefined && viewer.userId === group.userId,
        ),
        cards: group.cards.map((card) =>
          toPublicCard(
            card,
            viewer.starredIds.has(card.id.toString()),
            viewer.forkedIds.has(card.id.toString()),
          ),
        ),
      })),
    }
  }

  async getCardDetail(ctx: Context) {
    const type = parseAuthType(ctx.query.type)
    const cardId = parsePositiveBigInt(ctx.query.cardId, 'cardId', 9_007_199_254_740_991n)
    const card = await repository.getCardById(type, cardId)
    if (!card) {
      throw notFound('CARD_NOT_FOUND', '分享的仓库不存在或已被删除')
    }

    const viewer = await getViewerState(ctx, type)
    const [helpers, ownerCards] = await Promise.all([
      repository.getCardHelpers(type, cardId, 8),
      repository.getOwnerOtherCards(type, card.userId, cardId, 12),
    ])
    await Promise.all([
      hydrateCardsMeta([card], viewer.token),
      hydrateCardsMeta(ownerCards, viewer.token),
    ])

    const isOwner = Boolean(
      viewer.userId !== undefined && viewer.userId === card.userId,
    )
    ctx.body = {
      ...toPublicCard(
        card,
        viewer.starredIds.has(card.id.toString()),
        viewer.forkedIds.has(card.id.toString()),
      ),
      isOwner,
      ownerCardCount: ownerCards.length,
      ownerCards: ownerCards.map((item) =>
        toPublicCard(
          item,
          viewer.starredIds.has(item.id.toString()),
          viewer.forkedIds.has(item.id.toString()),
        ),
      ),
      starHelpers: helpers.starHelpers,
      forkHelpers: helpers.forkHelpers,
    }
  }

  async getSelfCards(ctx: Context) {
    const auth = requireAuth(ctx)
    if (ctx.query.type !== undefined && ctx.query.type !== auth.type) {
      throw forbidden('TYPE_MISMATCH', '当前登录的账号类型与请求不一致')
    }
    const data = await repository.getCardsByUserId(
      auth.type,
      auth.user.id,
      parseOffset(ctx.query.start),
    )
    const summary = await repository.getUserSummary(auth.type, auth.user.id)
    await hydrateCardsMeta(data.data, getAccessToken(ctx) || undefined)
    ctx.body = {
      count: data.count,
      summary,
      data: data.data.map((card) => toPublicCard(card, false, false)),
    }
  }

  async getActivity(ctx: Context) {
    const auth = requireAuth(ctx)
    if (ctx.query.type !== undefined && ctx.query.type !== auth.type) {
      throw forbidden('TYPE_MISMATCH', '当前登录的账号类型与请求不一致')
    }
    ctx.body = await repository.getUserActivity(auth.type, auth.user.id)
  }

  async getReturnFavorites(ctx: Context) {
    const auth = requireAuth(ctx)
    if (ctx.query.type !== undefined && ctx.query.type !== auth.type) {
      throw forbidden('TYPE_MISMATCH', '当前登录的账号类型与请求不一致')
    }
    ctx.body = await repository.getReturnFavorites(auth.type, auth.user.id)
  }

  async markReturnFavoritesSeen(ctx: Context) {
    const auth = requireAuth(ctx)
    if (ctx.query.type !== undefined && ctx.query.type !== auth.type) {
      throw forbidden('TYPE_MISMATCH', '当前登录的账号类型与请求不一致')
    }
    const seenAt = await repository.markReturnReminderSeen(auth.type, auth.user.id)
    ctx.body = { ok: true, seenAt: seenAt.toISOString() }
  }

  async createOrUpdateCard(ctx: Context) {
    const auth = requireAuth(ctx)
    const body = getBody(ctx)

    if (body.type !== undefined && body.type !== auth.type) {
      throw badRequest('TYPE_MISMATCH', '请求的账号类型与当前登录不一致')
    }

    const type = auth.type
    const repo = parseRepoUrl(type, body.title)
    const context = parseContext(body.context)

    const rawCardId = body.cardId
    const isUpdate =
      rawCardId !== undefined && rawCardId !== null && rawCardId !== ''

    if (isUpdate) {
      const cardId = parsePositiveBigInt(rawCardId, 'cardId', 9_007_199_254_740_991n)
      const updatedCard = await repository.updateCard(
        cardId,
        type,
        auth.user.id,
        repo.url,
        context,
      )
      await refreshCardMeta(updatedCard, getAccessToken(ctx) || undefined)
      ctx.body = toPublicCard(updatedCard, false, false)
      return
    }

    const createdCard = await repository.createCard(
      auth.user.id,
      type,
      repo.url,
      context,
    )
    await refreshCardMeta(createdCard, getAccessToken(ctx) || undefined)
    ctx.status = 201
    ctx.body = toPublicCard(createdCard, false, false)
  }

  async deleteCard(ctx: Context) {
    const auth = requireAuth(ctx)
    const type = parseAuthType(ctx.query.type)
    if (type !== auth.type) {
      throw forbidden('TYPE_MISMATCH', '当前登录的账号类型与请求不一致')
    }
    const cardId = parsePositiveBigInt(ctx.query.cardId, 'cardId', 9_007_199_254_740_991n)
    await repository.deleteCard(type, auth.user.id, cardId)
    ctx.status = 204
  }

  async starCard(ctx: Context) {
    const auth = requireAuth(ctx)
    const body = getBody(ctx)
    if (body.type !== undefined && body.type !== auth.type) {
      throw forbidden('TYPE_MISMATCH', '请求的账号类型与当前登录不一致')
    }
    const cardId = parsePositiveBigInt(body.cardId, 'cardId', 9_007_199_254_740_991n)

    const card = await repository.getCardById(auth.type, cardId)
    if (!card) throw notFound('CARD_NOT_FOUND', '卡片不存在')
    if (card.userId === auth.user.id) {
      throw badRequest('CANNOT_STAR_OWN_CARD', '不能给自己发布的仓库点 Star')
    }
    if (await repository.findUserStar(auth.type, auth.user.id, cardId)) {
      throw conflict('ALREADY_STARRED', '你已经帮这个仓库点过 Star 了')
    }

    // Star 风控护栏：每日上限、最短间隔，避免连续快速帮点触发 GitHub / Gitee 风控
    const { quota, lastStarAt } = await repository.getStarQuota(
      auth.type,
      auth.user.id,
    )
    if (quota.remaining <= 0) {
      const retryAfter = Math.max(
        1,
        Math.ceil((quota.resetAt.getTime() - Date.now()) / 1000),
      )
      ctx.set('Retry-After', String(retryAfter))
      throw new AppError(
        429,
        'STAR_DAILY_LIMIT',
        `今天已经帮 ${quota.limit} 个项目点过 Star 了。慢一点，账号更安全，明天再来。`,
      )
    }
    if (lastStarAt && serviceConfig.starMinIntervalMs > 0) {
      const elapsed = Date.now() - lastStarAt.getTime()
      if (elapsed < serviceConfig.starMinIntervalMs) {
        const waitSec = Math.max(
          1,
          Math.ceil((serviceConfig.starMinIntervalMs - elapsed) / 1000),
        )
        ctx.set('Retry-After', String(waitSec))
        throw new AppError(
          429,
          'STAR_TOO_FAST',
          `点得太快了，先歇 ${waitSec} 秒再点下一个。`,
        )
      }
    }

    const token = getAccessToken(ctx)
    if (!token) {
      throw unauthorized('TOKEN_MISSING', '登录凭证已失效，请重新登录')
    }

    const repo = parseRepoUrl(auth.type, card.title)
    const ok =
      auth.type === 'GitHub'
        ? await starOnGitHub(token, repo.fullName)
        : await starOnGitee(token, repo.fullName)
    if (!ok) {
      throw new AppError(
        502,
        'STAR_FAILED',
        `在 ${auth.type} 上 Star 失败，请确认仓库可访问且授权仍然有效`,
      )
    }

    const updated = await repository.starCard(auth.type, auth.user.id, cardId)
    const forked = await repository.findUserFork(auth.type, auth.user.id, cardId)
    ctx.body = toPublicCard(updated, true, forked)
  }

  async forkCard(ctx: Context) {
    const auth = requireAuth(ctx)
    const body = getBody(ctx)
    if (body.type !== undefined && body.type !== auth.type) {
      throw forbidden('TYPE_MISMATCH', '请求的账号类型与当前登录不一致')
    }
    const cardId = parsePositiveBigInt(body.cardId, 'cardId', 9_007_199_254_740_991n)

    const card = await repository.getCardById(auth.type, cardId)
    if (!card) throw notFound('CARD_NOT_FOUND', '卡片不存在')
    if (card.userId === auth.user.id) {
      throw badRequest('CANNOT_FORK_OWN_CARD', '不能 Fork 自己发布的仓库')
    }
    if (await repository.findUserFork(auth.type, auth.user.id, cardId)) {
      throw conflict('ALREADY_FORKED', '你已经 Fork 过这个仓库了')
    }

    const token = getAccessToken(ctx)
    if (!token) {
      throw unauthorized('TOKEN_MISSING', '登录凭证已失效，请重新登录')
    }

    const repo = parseRepoUrl(auth.type, card.title)
    const ok =
      auth.type === 'GitHub'
        ? await forkOnGitHub(token, repo.fullName)
        : await forkOnGitee(token, repo.fullName)
    if (!ok) {
      throw new AppError(
        502,
        'FORK_FAILED',
        `在 ${auth.type} 上 Fork 失败，请确认仓库公开、授权仍然有效，或稍后重试`,
      )
    }

    const updated = await repository.forkCard(auth.type, auth.user.id, cardId)
    const starred = await repository.findUserStar(auth.type, auth.user.id, cardId)
    ctx.body = toPublicCard(updated, starred, true)
  }
}

export default CardController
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

const CARD_PAGE_SIZE = 10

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

function toPublicCard(card: Card, starred: boolean) {
  const { userId: _userId, ...rest } = card
  return { ...rest, starred }
}

function logStarError(platform: string, err: unknown): void {
  if (axios.isAxiosError(err)) {
    console.error(
      `[star/${platform}] request failed`,
      err.response?.status,
      err.response?.data,
    )
  } else {
    console.error(`[star/${platform}] request failed`, err)
  }
}

async function starOnGitHub(token: string, fullName: string): Promise<boolean> {
  try {
    await axios.put(`https://api.github.com/user/starred/${fullName}`, null, {
      headers: {
        Authorization: `Bearer ${token}`,
        Accept: 'application/vnd.github+json',
        'Content-Length': '0',
        'User-Agent': 'StarBridge',
      },
      timeout: 10_000,
    })
    return true
  } catch (err) {
    logStarError('GitHub', err)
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
    logStarError('Gitee', err)
    return false
  }
}

export class CardController {
  async getCardsByTimeSort(ctx: Context) {
    const type = parseAuthType(ctx.query.type)
    const data = await repository.getCardsByTimeSort(type, parseOffset(ctx.query.start))

    const auth = getAuth(ctx)
    let starredIds = new Set<string>()
    if (auth && auth.type === type) {
      const starred = await repository.getUserStarred(type, auth.user.id)
      starredIds = new Set(starred.map((item) => item.cardId.toString()))
    }

    ctx.body = {
      count: data.count,
      data: data.data.map((card) =>
        toPublicCard(card, starredIds.has(card.id.toString())),
      ),
    }
  }

  /**
   * 发现页：按发布者分组返回仓库，便于看清同一作者的项目和帮点关系。
   * 不返回 userId；同一作者的全部仓库在同一组里，按作者组分页。
   */
  async getCardsGrouped(ctx: Context) {
    const type = parseAuthType(ctx.query.type)
    const page = parsePage(ctx.query.page)
    const data = await repository.getGroupedCards(type, page)
    const auth = getAuth(ctx)

    let starredIds = new Set<string>()
    if (auth && auth.type === type) {
      const starred = await repository.getUserStarred(type, auth.user.id)
      starredIds = new Set(starred.map((item) => item.cardId.toString()))
    }

    ctx.body = {
      count: data.count,
      ownerCount: data.ownerCount,
      page,
      pageSize: data.pageSize,
      pageCount: Math.ceil(data.ownerCount / data.pageSize),
      data: data.groups.map((group) => ({
        owner: group.owner,
        isOwner: Boolean(
          auth && auth.type === type && auth.user.id === group.userId,
        ),
        cards: group.cards.map((card) =>
          toPublicCard(card, starredIds.has(card.id.toString())),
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

    const auth = getAuth(ctx)
    let starred = false
    if (auth && auth.type === type) {
      starred = Boolean(await repository.findUserStar(type, auth.user.id, cardId))
    }
    const isOwner = Boolean(
      auth && auth.type === type && auth.user.id === card.userId,
    )
    ctx.body = {
      ...toPublicCard(card, starred),
      isOwner,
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
    ctx.body = {
      count: data.count,
      data: data.data.map((card) => toPublicCard(card, false)),
    }
  }

  async getReturnFavorites(ctx: Context) {
    const auth = requireAuth(ctx)
    if (ctx.query.type !== undefined && ctx.query.type !== auth.type) {
      throw forbidden('TYPE_MISMATCH', '当前登录的账号类型与请求不一致')
    }
    ctx.body = await repository.getReturnFavorites(auth.type, auth.user.id)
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
      ctx.body = toPublicCard(updatedCard, false)
      return
    }

    const createdCard = await repository.createCard(
      auth.user.id,
      type,
      repo.url,
      context,
    )
    ctx.status = 201
    ctx.body = toPublicCard(createdCard, false)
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
      throw forbidden('TYPE_MISMATCH', '当前登录的账号类型与请求不一致')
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
    ctx.body = toPublicCard(updated, true)
  }
}

export default CardController
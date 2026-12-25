/**
 * StarBridge 后端冒烟测试（会清空数据库里的业务表，仅用于本地/测试库！）
 *
 * 用法：
 *   npm run build
 *   BASE_URL=http://127.0.0.1:3050 \
 *   POSTGRES_DATABASE_URL=postgresql://starbridge:starbridge@127.0.0.1:5432/starbridge \
 *   COOKIE_SECRET=test-secret-for-local-run \
 *   npm run test:smoke
 *
 * 测试覆盖：纯互 Star 语义、Cookie 签名鉴权、越权防护、卡片增删改、帮点人数、重复与并发约束、按作者分组搜索与排序、仓库元数据与 Fork、我的互助总览与记录、回 Star 次数对等、CORS。
 */
import assert from 'node:assert/strict'
import { createRequire } from 'node:module'
import pg from 'pg'

const require = createRequire(import.meta.url)
const Cookies = require('cookies')

const BASE_URL = process.env.BASE_URL || 'http://127.0.0.1:3050'
const DATABASE_URL = process.env.POSTGRES_DATABASE_URL
const SECRET = process.env.COOKIE_SECRET
if (!DATABASE_URL || !SECRET) {
  console.error('请设置 POSTGRES_DATABASE_URL 和 COOKIE_SECRET（与后端进程一致）')
  process.exit(1)
}

const pool = new pg.Pool({ connectionString: DATABASE_URL })
const repository = require('../dist/stores/index.js').repository

let passed = 0
function ok(name, extra = '') {
  passed += 1
  console.log(`  ✓ ${name}${extra ? ` (${extra})` : ''}`)
}

async function starCountOf(cardId) {
  const res = await pool.query(
    'SELECT COUNT(*)::int AS c FROM user_star WHERE card_id = $1',
    [String(cardId)],
  )
  return res.rows[0].c
}

async function tableColumns(table) {
  const res = await pool.query(
    `SELECT column_name FROM information_schema.columns
     WHERE table_schema = current_schema() AND table_name = $1`,
    [table],
  )
  return res.rows.map((row) => row.column_name)
}

function signedCookieHeader(cookiePairs) {
  let headers = []
  const res = {
    getHeader: () => headers,
    setHeader: (_name, value) => {
      headers = value
    },
  }
  const jar = new Cookies({ headers: {} }, res, {
    keys: [SECRET],
    secure: false,
  })
  for (const [name, value] of Object.entries(cookiePairs)) {
    jar.set(name, value, {
      signed: true,
      httpOnly: true,
      sameSite: 'lax',
      path: '/',
    })
  }
  return headers.map((item) => item.split(';')[0]).join('; ')
}

function sessionCookie(type, id, name, token) {
  const payload = JSON.stringify({
    t: type,
    id: String(id),
    n: name,
    a: `https://example.com/${name}.png`,
  })
  return signedCookieHeader({
    sb_session: encodeURIComponent(payload),
    sb_token: token ?? 'fake-token',
  })
}

async function api(method, path, options = {}) {
  const headers = { ...(options.headers || {}) }
  if (options.cookie) headers.Cookie = options.cookie
  let body
  if (options.body) {
    headers['Content-Type'] = 'application/x-www-form-urlencoded'
    body = new URLSearchParams(options.body).toString()
  }
  const res = await fetch(`${BASE_URL}${path}`, { method, headers, body })
  const text = await res.text()
  let json
  try {
    json = text ? JSON.parse(text) : undefined
  } catch {
    json = undefined
  }
  return { status: res.status, json, text, headers: res.headers }
}

async function main() {
  console.log(`StarBridge smoke test -> ${BASE_URL}`)

  await pool.query('TRUNCATE user_fork, user_star, cards, users RESTART IDENTITY')

  // ---------- 数据库结构 ----------
  const userColumns = await tableColumns('users')
  const cardColumns = await tableColumns('cards')
  assert.equal(userColumns.includes('price'), false)
  for (const field of ['star_price', 'star_num', 'expire_time']) {
    assert.equal(cardColumns.includes(field), false)
  }
  ok('数据库已移除星币、悬赏价格/次数与过期时间字段')
  assert.equal(cardColumns.includes('repo_meta'), true)
  const forkColumns = await tableColumns('user_fork')
  for (const field of ['type', 'user_id', 'card_id', 'author_id']) {
    assert.equal(forkColumns.includes(field), true)
  }
  ok('数据库具备仓库元数据列与 user_fork 互助表')

  await pool.query(
    `INSERT INTO users (id, type, name, avatar, created_at, updated_at) VALUES
      (1001, 'GitHub', 'alice', 'https://example.com/alice.png', NOW(), NOW()),
      (1002, 'GitHub', 'bob', 'https://example.com/bob.png', NOW(), NOW()),
      (1003, 'GitHub', 'carol', 'https://example.com/carol.png', NOW(), NOW()),
      (1006, 'GitHub', 'eve', 'https://example.com/eve.png', NOW(), NOW()),
      (2001, 'Gitee', 'dave', 'https://example.com/dave.png', NOW(), NOW())`,
  )

  const alice = sessionCookie('GitHub', 1001, 'alice', 'alice-fake-token')
  const bob = sessionCookie('GitHub', 1002, 'bob', 'bob-fake-token')
  const carol = sessionCookie('GitHub', 1003, 'carol', 'carol-fake-token')
  const dave = sessionCookie('Gitee', 2001, 'dave', 'dave-fake-token')

  // ---------- 基础接口 ----------
  let res = await api('GET', '/api/health')
  assert.equal(res.status, 200)
  assert.equal(res.json.status, 'ok')
  ok('健康检查')

  res = await api('GET', '/api/card?type=GitHub&start=0')
  assert.equal(res.status, 200)
  assert.deepEqual(res.json, { count: 0, data: [] })
  ok('空列表')

  res = await api('GET', '/api/card/grouped?type=GitHub')
  assert.equal(res.status, 200)
  assert.deepEqual(res.json, {
    count: 0,
    ownerCount: 0,
    page: 1,
    pageSize: 4,
    pageCount: 0,
    data: [],
  })
  ok('按作者分组的空列表')

  res = await api('GET', '/api/card?type=Invalid')
  assert.equal(res.status, 400)
  assert.equal(res.json.code, 'INVALID_TYPE')
  ok('type 参数校验')

  res = await api('GET', '/api/not-exist')
  assert.equal(res.status, 404)
  assert.equal(res.json.code, 'NOT_FOUND')
  ok('统一 JSON 404')

  // ---------- 鉴权与防伪造 ----------
  res = await api('GET', '/api/user/@me')
  assert.equal(res.status, 401)
  assert.equal(res.json.code, 'UNAUTHENTICATED')
  ok('未登录访问 @me 返回 401')

  res = await api('GET', '/api/user/@me', {
    cookie: 'githubId=1001; githubName=alice; githubAvatar=x',
  })
  assert.equal(res.status, 401)
  ok('明文 githubId Cookie 无法冒充登录')

  const rawSession = JSON.stringify({ t: 'GitHub', id: '1001', n: 'alice', a: '' })
  res = await api('GET', '/api/user/@me', {
    cookie: `sb_session=${encodeURIComponent(rawSession)}`,
  })
  assert.equal(res.status, 401)
  ok('缺少签名的 sb_session 被拒绝')

  const forgedSession = encodeURIComponent(
    JSON.stringify({ t: 'GitHub', id: '1002', n: 'bob', a: '' }),
  )
  const tamperedCookie = alice.replace(
    /sb_session=[^;]+/,
    `sb_session=${forgedSession}`,
  )
  assert.notEqual(tamperedCookie, alice)
  res = await api('GET', '/api/user/@me', {
    cookie: tamperedCookie,
  })
  assert.equal(res.status, 401)
  ok('用 alice 的合法签名搭配 bob 的会话内容会被拒绝')

  res = await api('GET', '/api/user/@me', { cookie: alice })
  assert.equal(res.status, 200)
  assert.equal(res.json.name, 'alice')
  assert.equal(res.json.id, '1001')
  assert.equal('price' in res.json, false)
  ok('签名 Cookie 登录态有效，响应中不再有 price 字段')

  res = await api('GET', '/api/user/@me?type=Gitee', { cookie: alice })
  assert.equal(res.status, 403)
  assert.equal(res.json.code, 'TYPE_MISMATCH')
  ok('账号类型不一致被拒绝')

  res = await api('GET', '/api/user/@me?type=Gitee', { cookie: dave })
  assert.equal(res.status, 200)
  assert.equal(res.json.name, 'dave')
  ok('Gitee 账号会话正常')

  // ---------- 免费发布卡片 ----------
  res = await api('POST', '/api/card', {
    cookie: alice,
    body: {
      type: 'GitHub',
      title: 'https://gitlab.com/foo/bar',
      context: 'x',
    },
  })
  assert.equal(res.status, 400)
  assert.equal(res.json.code, 'INVALID_REPO_URL')
  ok('拒绝非 GitHub 仓库链接')

  res = await api('POST', '/api/card', {
    cookie: alice,
    body: {
      type: 'GitHub',
      title: 'https://github.com/octocat/Hello-World',
      context: '一起点亮这个项目',
    },
  })
  assert.equal(res.status, 201)
  const cardId = res.json.id
  assert.equal(res.json.starCount, 0)
  assert.equal(res.json.starred, false)
  assert.equal('userId' in res.json, false)
  for (const field of ['starPrice', 'starNum', 'expireTime']) {
    assert.equal(field in res.json, false)
  }
  ok('发布仓库成功：免费发布、无悬赏字段、响应不泄漏 userId', `cardId=${cardId}`)

  res = await api('POST', '/api/card', {
    cookie: alice,
    body: {
      type: 'GitHub',
      title: 'https://github.com/octocat/Hello-World/',
      context: '重复发布同一个仓库',
    },
  })
  assert.equal(res.status, 409)
  assert.equal(res.json.code, 'REPO_ALREADY_PUBLISHED')
  ok('同一用户不能重复发布同一个仓库')

  res = await api('POST', '/api/card', {
    cookie: bob,
    body: {
      type: 'GitHub',
      title: 'https://github.com/bob/demo',
      context: '',
    },
  })
  assert.equal(res.status, 201)
  const bobCardId = res.json.id
  ok('任何登录用户都可免费发布第二个仓库', `cardId=${bobCardId}`)

  res = await api('GET', '/api/card?type=GitHub&start=0', { cookie: bob })
  assert.equal(res.status, 200)
  assert.equal(res.json.count, 2)
  const aliceCardForBob = res.json.data.find((item) => item.id === cardId)
  assert.equal(aliceCardForBob.starred, false)
  assert.equal(aliceCardForBob.starCount, 0)
  assert.equal('userId' in aliceCardForBob, false)
  ok('列表返回全部仓库，bob 未帮点时 starred=false、starCount=0')

  res = await api('GET', '/api/card/grouped?type=GitHub&page=1', { cookie: bob })
  assert.equal(res.status, 200)
  assert.equal(res.json.count, 2)
  assert.equal(res.json.ownerCount, 2)
  assert.equal(res.json.page, 1)
  assert.equal(res.json.pageSize, 4)
  assert.equal(res.json.pageCount, 1)
  assert.equal(res.json.data.length, 2)
  const aliceGroupForBob = res.json.data.find((group) => group.owner.name === 'alice')
  const bobGroupForBob = res.json.data.find((group) => group.owner.name === 'bob')
  assert.ok(aliceGroupForBob && bobGroupForBob)
  assert.equal(aliceGroupForBob.owner.avatar, 'https://example.com/alice.png')
  assert.equal('userId' in aliceGroupForBob, false)
  assert.equal('userId' in aliceGroupForBob.owner, false)
  assert.equal('userId' in aliceGroupForBob.cards[0], false)
  assert.equal(aliceGroupForBob.isOwner, false)
  assert.equal(aliceGroupForBob.cards.length, 1)
  assert.equal(aliceGroupForBob.cards[0].starred, false)
  assert.equal(bobGroupForBob.isOwner, true)
  ok('按作者分组列表：不泄漏 userId，组内卡片带作者信息与 isOwner 标记')

  res = await api('GET', '/api/card/grouped?type=GitHub&page=1&q=ALICE', { cookie: bob })
  assert.equal(res.status, 200)
  assert.equal(res.json.count, 1)
  assert.equal(res.json.ownerCount, 1)
  assert.equal(res.json.data.length, 1)
  assert.equal(res.json.data[0].owner.name, 'alice')
  assert.equal(res.json.data[0].cards.length, 1)
  ok('按作者分组搜索：大小写不敏感匹配作者名，结果保持分组')

  res = await api('GET', '/api/card/grouped?type=GitHub&page=1&q=not-exists-keyword', { cookie: bob })
  assert.equal(res.status, 200)
  assert.equal(res.json.count, 0)
  assert.equal(res.json.ownerCount, 0)
  assert.equal(res.json.pageCount, 0)
  assert.deepEqual(res.json.data, [])
  ok('按作者分组搜索：无匹配时返回空分组列表')

  res = await api('GET', '/api/card/grouped?type=GitHub&page=1&sort=stars', { cookie: bob })
  assert.equal(res.status, 200)
  assert.equal(res.json.count, 2)
  assert.equal(res.json.ownerCount, 2)
  ok('按作者分组排序：sort=stars 正常返回')

  res = await api('GET', '/api/card/grouped?type=GitHub&page=1', { cookie: alice })
  assert.equal(res.status, 200)
  assert.equal(
    res.json.data.find((group) => group.owner.name === 'alice').isOwner,
    true,
  )
  assert.equal(
    res.json.data.find((group) => group.owner.name === 'bob').isOwner,
    false,
  )
  ok('按作者分组列表：作者本人看到 isOwner=true')

  res = await api('GET', '/api/card/grouped?type=GitHub&page=1')
  assert.equal(res.status, 200)
  assert.equal(res.json.data.every((group) => group.isOwner === false), true)
  assert.equal(res.json.data.every((group) => group.cards.every((card) => card.starred === false)), true)
  ok('按作者分组列表：未登录访客可浏览且无帮点状态')

  res = await api('GET', '/api/card/@me?type=GitHub&start=0', { cookie: alice })
  assert.equal(res.status, 200)
  assert.equal(res.json.count, 1)
  assert.equal(res.json.data[0].id, cardId)
  ok('我的仓库只返回自己的卡片')

  // ---------- 越权与校验 ----------
  res = await api('POST', '/api/card', {
    cookie: bob,
    body: {
      cardId,
      type: 'GitHub',
      title: 'https://github.com/octocat/Hello-World',
      context: 'hacked',
    },
  })
  assert.equal(res.status, 403)
  assert.equal(res.json.code, 'NOT_CARD_OWNER')
  const hackedRow = (
    await pool.query('SELECT context FROM cards WHERE id = $1', [cardId])
  ).rows[0]
  assert.equal(hackedRow.context, '一起点亮这个项目')
  ok('bob 不能修改 alice 的卡片')

  res = await api('DELETE', `/api/card?type=GitHub&cardId=${cardId}`, {
    cookie: bob,
  })
  assert.equal(res.status, 403)
  assert.equal(res.json.code, 'NOT_CARD_OWNER')
  ok('bob 不能删除 alice 的卡片')

  res = await api('POST', '/api/card/quickstar', {
    cookie: alice,
    body: { type: 'GitHub', cardId },
  })
  assert.equal(res.status, 400)
  assert.equal(res.json.code, 'CANNOT_STAR_OWN_CARD')
  ok('不能给自己发布的仓库点 Star')

  res = await api('POST', '/api/card/fork', {
    cookie: alice,
    body: { type: 'GitHub', cardId },
  })
  assert.equal(res.status, 400)
  assert.equal(res.json.code, 'CANNOT_FORK_OWN_CARD')
  ok('不能 Fork 自己发布的仓库')

  // 假 token 请求 GitHub 失败，且失败前不能改动数据库
  res = await api('POST', '/api/card/quickstar', {
    cookie: bob,
    body: { type: 'GitHub', cardId },
  })
  assert.equal(res.status, 502)
  assert.equal(res.json.code, 'STAR_FAILED')
  assert.equal(await starCountOf(cardId), 0)
  ok('外部 Star 失败时返回 502 且不记录帮点')

  // ---------- 帮点 Star 记录与人数（绕过外部 API，直接验证数据库层） ----------
  const updated = await repository.starCard('GitHub', 1002n, BigInt(cardId))
  assert.equal(updated.starCount, 1)
  assert.equal(await starCountOf(cardId), 1)
  ok('帮点成功：starCount 0 -> 1')

  await assert.rejects(
    () => repository.starCard('GitHub', 1002n, BigInt(cardId)),
    (err) => err.code === 'ALREADY_STARRED',
  )
  ok('同一用户重复帮点被拦截')

  await assert.rejects(
    () => repository.starCard('GitHub', 1001n, BigInt(cardId)),
    (err) => err.code === 'CANNOT_STAR_OWN_CARD',
  )
  ok('仓库层同样拒绝给自己点 Star')

  res = await api('GET', '/api/card?type=GitHub&start=0', { cookie: bob })
  const bobView = res.json.data.find((item) => item.id === cardId)
  assert.equal(bobView.starred, true)
  assert.equal(bobView.starCount, 1)
  ok('bob 的列表显示 starred=true、starCount=1')

  res = await api('GET', '/api/card?type=GitHub&start=0', { cookie: carol })
  const carolView = res.json.data.find((item) => item.id === cardId)
  assert.equal(carolView.starred, false)
  assert.equal(carolView.starCount, 1)
  ok('其他用户看到同一个 starCount，但 starred=false')

  const carolUpdated = await repository.starCard('GitHub', 1003n, BigInt(cardId))
  assert.equal(carolUpdated.starCount, 2)
  ok('多人可以帮点同一个仓库，不设悬赏次数上限')

  const race = await Promise.allSettled([
    repository.starCard('GitHub', 1006n, BigInt(cardId)),
    repository.starCard('GitHub', 1006n, BigInt(cardId)),
  ])
  assert.equal(race.filter((r) => r.status === 'fulfilled').length, 1)
  assert.equal(race.filter((r) => r.status === 'rejected').length, 1)
  assert.equal(await starCountOf(cardId), 3)
  ok('同一用户并发帮点同一仓库：只记录 1 次')

  res = await api('GET', '/api/card/grouped?type=GitHub&page=1', { cookie: bob })
  const aliceGroupAfterStar = res.json.data.find((group) => group.owner.name === 'alice')
  assert.equal(aliceGroupAfterStar.cards[0].starred, true)
  assert.equal(aliceGroupAfterStar.cards[0].starCount, 3)
  ok('按作者分组列表：组内卡片同步 starred 与 starCount')

  res = await api('GET', '/api/card/@me?type=GitHub&start=0', { cookie: alice })
  assert.equal(res.json.data[0].starCount, 3)
  ok('作者在「我的仓库」看到已收到 3 次帮点')

  // ---------- 仓库简介元数据与 Fork 状态 ----------
  await repository.saveRepoMeta(BigInt(cardId), 'GitHub', {
    description: '自动获取的仓库简介',
    language: 'TypeScript',
    stars: 21,
    forks: 1,
    topics: ['vue', 'koa'],
    homepage: 'https://example.com/demo',
    pushedAt: '2026-12-24T00:00:00.000Z',
    archived: false,
  })
  await pool.query(
    `INSERT INTO user_fork (type, user_id, card_id, card_title, author_id, created_at)
     VALUES ('GitHub', 1002, $1, 'octocat/Hello-World', 1001, NOW())`,
    [String(cardId)],
  )
  res = await api('GET', '/api/card/grouped?type=GitHub&page=1', { cookie: bob })
  assert.equal(res.status, 200)
  const metaCard = res.json.data
    .find((group) => group.owner.name === 'alice')
    .cards.find((item) => item.id === cardId)
  assert.equal(metaCard.repo.description, '自动获取的仓库简介')
  assert.equal(metaCard.repo.language, 'TypeScript')
  assert.equal(metaCard.repo.stars, 21)
  assert.equal(metaCard.repo.forks, 1)
  assert.equal(metaCard.forkCount, 1)
  assert.equal(metaCard.forked, true)
  assert.equal('repoMetaAt' in metaCard, false)
  assert.equal('userId' in metaCard, false)
  ok('列表返回自动获取的仓库简介、语言、Star/Fork 数据与个人 Fork 状态')

  res = await api('GET', '/api/card/grouped?type=GitHub&page=1', { cookie: carol })
  const carolMetaCard = res.json.data
    .find((group) => group.owner.name === 'alice')
    .cards.find((item) => item.id === cardId)
  assert.equal(carolMetaCard.forkCount, 1)
  assert.equal(carolMetaCard.forked, false)
  ok('其他用户看到相同的 Fork 计数，但 forked=false')

  res = await api('POST', '/api/card/fork', {
    cookie: bob,
    body: { type: 'GitHub', cardId },
  })
  assert.equal(res.status, 409)
  assert.equal(res.json.code, 'ALREADY_FORKED')
  ok('已经 Fork 过的仓库不能重复记录')

  // ---------- 我的互助总览与记录 ----------
  res = await api('GET', '/api/card/@me?type=GitHub&start=0', { cookie: alice })
  assert.equal(res.status, 200)
  assert.deepEqual(res.json.summary, {
    cardCount: 1,
    receivedStars: 3,
    receivedForks: 1,
    givenStars: 0,
    givenForks: 0,
    platformStars: 21,
    platformForks: 1,
  })
  ok('我的仓库返回互助总览：发布数、收到帮点/Fork、平台星/Fork 与已帮记录')

  res = await api('GET', '/api/card/@me?type=GitHub&start=0', { cookie: bob })
  assert.equal(res.status, 200)
  assert.equal(res.json.summary.cardCount, 1)
  assert.equal(res.json.summary.givenStars, 1)
  assert.equal(res.json.summary.givenForks, 1)
  ok('已发布仓库的用户也能同时看到自己的仓库数与帮过的数量')

  res = await api('GET', '/api/card/activity?type=GitHub')
  assert.equal(res.status, 401)
  ok('未登录无法读取我的互助记录')

  res = await api('GET', '/api/card/activity?type=GitHub', { cookie: dave })
  assert.equal(res.status, 403)
  assert.equal(res.json.code, 'TYPE_MISMATCH')
  ok('互助记录拒绝跨账号类型读取')

  res = await api('GET', '/api/card/activity?type=GitHub', { cookie: bob })
  assert.equal(res.status, 200)
  assert.equal(res.json.stars.length, 1)
  assert.equal(res.json.forks.length, 1)
  assert.equal(res.json.stars[0].cardId, cardId)
  assert.equal(res.json.stars[0].owner.name, 'alice')
  assert.equal(res.json.stars[0].starCount, 3)
  assert.equal(res.json.forks[0].cardId, cardId)
  assert.ok(res.json.stars[0].createdAt)
  assert.equal('userId' in res.json.stars[0], false)
  ok('我的互助记录返回帮过的 Star 与 Fork 的项目、作者、时间与当前计数')

  res = await api('GET', '/api/card/activity?type=GitHub', { cookie: alice })
  assert.equal(res.status, 200)
  assert.deepEqual(res.json, { stars: [], forks: [] })
  ok('还没帮过任何人时互助记录返回空列表')

  res = await api('GET', '/api/card/@me?type=GitHub&start=0', { cookie: dave })
  assert.equal(res.status, 403)
  ok('Gitee 会话访问 GitHub 我的仓库被拒绝')

  // ---------- 修改仓库简介 ----------
  res = await api('POST', '/api/card', {
    cookie: alice,
    body: {
      cardId,
      type: 'GitHub',
      title: 'https://github.com/octocat/Another-Repo',
      context: '试图更换仓库地址',
    },
  })
  assert.equal(res.status, 400)
  assert.equal(res.json.code, 'REPO_URL_IMMUTABLE')
  const unchangedRow = (
    await pool.query('SELECT title, context FROM cards WHERE id = $1', [cardId])
  ).rows[0]
  assert.equal(unchangedRow.title, 'https://github.com/octocat/Hello-World')
  assert.equal(unchangedRow.context, '一起点亮这个项目')
  ok('仓库地址发布后不可修改，已有帮点记录不受影响')

  res = await api('POST', '/api/card', {
    cookie: alice,
    body: {
      cardId,
      type: 'GitHub',
      title: 'https://github.com/octocat/Hello-World',
      context: '更新后的描述',
    },
  })
  assert.equal(res.status, 200)
  assert.equal(res.json.context, '更新后的描述')
  assert.equal(res.json.starCount, 3)
  assert.equal('starPrice' in res.json, false)
  ok('修改仓库简介成功，已有帮点人数保留')

  // ---------- 删除仓库 ----------
  res = await api('DELETE', `/api/card?type=GitHub&cardId=${cardId}`, {
    cookie: alice,
  })
  assert.equal(res.status, 204)
  assert.equal(
    (await pool.query('SELECT COUNT(*)::int AS c FROM cards WHERE id = $1', [cardId]))
      .rows[0].c,
    0,
  )
  assert.equal(await starCountOf(cardId), 3)
  ok('删除卡片成功；历史互助记录保留，不因删除卡片丢失')

  res = await api('DELETE', `/api/card?type=GitHub&cardId=${cardId}`, {
    cookie: alice,
  })
  assert.equal(res.status, 404)
  assert.equal(res.json.code, 'CARD_NOT_FOUND')
  ok('删除不存在的卡片返回 404')

  // ---------- CORS ----------
  res = await api('GET', '/api/card?type=GitHub&start=0', {
    headers: { Origin: 'http://localhost:5173' },
  })
  assert.equal(res.headers.get('access-control-allow-origin'), 'http://localhost:5173')
  assert.equal(res.headers.get('access-control-allow-credentials'), 'true')
  ok('允许配置的前端地址跨域并携带凭证')

  res = await api('GET', '/api/card?type=GitHub&start=0', {
    headers: { Origin: 'https://evil.example' },
  })
  assert.equal(res.headers.get('access-control-allow-origin'), null)
  ok('未配置的来源不返回 CORS 允许头')

  // ---------- 用户同步不再赠送货币 ----------
  const newcomer = await repository.upsertUser(
    'GitHub',
    1005n,
    'newbie',
    'https://example.com/newbie.png',
  )
  assert.equal(newcomer.name, 'newbie')
  assert.equal('price' in newcomer, false)
  const returningUser = await repository.upsertUser(
    'GitHub',
    1005n,
    'newbie-renamed',
    'https://example.com/newbie.png',
  )
  assert.equal(returningUser.name, 'newbie-renamed')
  ok('新用户首次同步与再次登录都正常，且不涉及启动货币')

  // ---------- 回 Star 提醒与次数对等 ----------
  await pool.query('TRUNCATE user_fork, user_star, cards, users RESTART IDENTITY')
  await pool.query(
    `INSERT INTO users (id, type, name, avatar, created_at, updated_at) VALUES
      (1001, 'GitHub', 'alice', 'https://example.com/alice.png', NOW(), NOW()),
      (1002, 'GitHub', 'bob', 'https://example.com/bob.png', NOW(), NOW()),
      (1003, 'GitHub', 'carol', 'https://example.com/carol.png', NOW(), NOW())`,
  )
  await pool.query(
    `INSERT INTO cards
       (id, type, user_id, title, context, created_at, updated_at)
     VALUES
       (1, 'GitHub', 1001, 'https://github.com/octocat/alice-demo', '', NOW(), NOW()),
       (2, 'GitHub', 1002, 'https://github.com/octocat/bob-demo', '', NOW(), NOW()),
       (3, 'GitHub', 1003, 'https://github.com/octocat/carol-demo', '', NOW(), NOW()),
       (4, 'GitHub', 1001, 'https://github.com/octocat/alice-second', '', NOW(), NOW()),
       (5, 'GitHub', 1002, 'https://github.com/octocat/bob-second', '', NOW(), NOW())`,
  )
  await pool.query(
    `INSERT INTO user_star (type, user_id, card_id, card_title, author_id, created_at) VALUES
      ('GitHub', 1002, 1, 'alice-demo', 1001, NOW() - INTERVAL '2 minutes'),
      ('GitHub', 1003, 1, 'alice-demo', 1001, NOW() - INTERVAL '1 minute'),
      ('GitHub', 1002, 4, 'bob-second', 1001, NOW())`,
  )

  res = await api('GET', '/api/card/return-favorites?type=GitHub')
  assert.equal(res.status, 401)
  ok('未登录无法读取回 Star 提醒')

  res = await api('GET', '/api/card/return-favorites?type=Gitee', {
    cookie: alice,
  })
  assert.equal(res.status, 403)
  assert.equal(res.json.code, 'TYPE_MISMATCH')
  ok('回 Star 提醒拒绝跨平台读取')

  res = await api('GET', '/api/card/return-favorites?type=GitHub', {
    cookie: alice,
  })
  assert.equal(res.status, 200)
  assert.equal(res.json.count, 2)
  assert.equal(res.json.pending, 2)
  assert.equal(res.json.data.length, 2)
  const bobReminder = res.json.data.find((item) => item.claimer.id === '1002')
  const carolReminder = res.json.data.find((item) => item.claimer.id === '1003')
  assert.equal(bobReminder.returned, false)
  assert.equal(bobReminder.claimCount, 2)
  assert.equal(bobReminder.returnedCount, 0)
  assert.equal(bobReminder.card.id, '5')
  assert.equal('starPrice' in bobReminder.card, false)
  assert.equal(carolReminder.returned, false)
  assert.equal(carolReminder.claimCount, 1)
  assert.equal(carolReminder.returnedCount, 0)
  assert.equal(carolReminder.card.id, '3')
  ok('回 Star 提醒返回帮过我的人、对方待帮点仓库与各自次数')

  await repository.starCard('GitHub', 1001n, 5n)
  res = await api('GET', '/api/card/return-favorites?type=GitHub', {
    cookie: alice,
  })
  assert.equal(res.json.pending, 2)
  const bobAfterOne = res.json.data.find((item) => item.claimer.id === '1002')
  assert.equal(bobAfterOne.returned, false)
  assert.equal(bobAfterOne.returnedCount, 1)
  assert.equal(bobAfterOne.card.id, '2')
  assert.equal(
    res.json.data.find((item) => item.claimer.id === '1003').returned,
    false,
  )
  ok('bob 帮过 2 次，alice 回 1 次后仍待回且指向 bob 的另一个仓库')

  await repository.starCard('GitHub', 1001n, 2n)
  res = await api('GET', '/api/card/return-favorites?type=GitHub', {
    cookie: alice,
  })
  assert.equal(res.json.pending, 1)
  const bobDone = res.json.data.find((item) => item.claimer.id === '1002')
  assert.equal(bobDone.returned, true)
  assert.equal(bobDone.returnedCount, 2)
  assert.equal(bobDone.card, null)
  ok('帮 2 次回 2 次后标记已回，不再展示可回按钮')

  await pool.query(
    `INSERT INTO users (id, type, name, avatar, created_at, updated_at)
     VALUES (1004, 'GitHub', 'dave', '', NOW(), NOW())`,
  )
  await pool.query(
    `INSERT INTO user_star (type, user_id, card_id, card_title, author_id, created_at)
     VALUES ('GitHub', 1004, 1, 'alice-demo', 1001, NOW())`,
  )
  res = await api('GET', '/api/card/return-favorites?type=GitHub', {
    cookie: alice,
  })
  assert.equal(res.json.count, 3)
  assert.equal(res.json.pending, 1)
  assert.equal(
    res.json.data.find((item) => item.claimer.id === '1004').card,
    null,
  )
  ok('对方还没发布仓库时只计入总数，不算可回 Star')

  await pool.query(
    `INSERT INTO cards (id, type, user_id, title, context, created_at, updated_at)
     VALUES (6, 'GitHub', 1004, 'https://github.com/octocat/dave-demo', '', NOW(), NOW())`,
  )
  res = await api('GET', '/api/card/return-favorites?type=GitHub', {
    cookie: alice,
  })
  assert.equal(res.json.pending, 2)
  const daveReminder = res.json.data.find((item) => item.claimer.id === '1004')
  assert.equal(daveReminder.card.id, '6')
  assert.equal(daveReminder.returned, false)
  ok('对方发布仓库后立刻变成可回 Star')

  await repository.starCard('GitHub', 1001n, 6n)
  res = await api('GET', '/api/card/return-favorites?type=GitHub', {
    cookie: alice,
  })
  assert.equal(res.json.pending, 1)
  assert.equal(
    res.json.data.find((item) => item.claimer.id === '1004').returned,
    true,
  )
  ok('回 Star 给新发布仓库的用户后，待回人数正确减少')

  await repository.starCard('GitHub', 1001n, 3n)
  res = await api('GET', '/api/card/return-favorites?type=GitHub', {
    cookie: alice,
  })
  assert.equal(res.json.pending, 0)
  assert.equal(
    res.json.data.every((item) => item.returned === true),
    true,
  )
  ok('alice 回完所有人后 pending=0，全部标记已回')

  res = await api('GET', '/api/card/detail?type=GitHub&cardId=2')
  assert.equal(res.status, 200)
  assert.equal(res.json.id, '2')
  assert.equal(res.json.title, 'https://github.com/octocat/bob-demo')
  assert.equal(res.json.starred, false)
  assert.equal(res.json.isOwner, false)
  assert.equal(typeof res.json.starCount, 'number')
  assert.equal('userId' in res.json, false)
  assert.equal(res.json.ownerCardCount, 1)
  assert.equal(res.json.ownerCards.length, 1)
  assert.equal(res.json.ownerCards[0].id, '5')
  assert.equal('userId' in res.json.ownerCards[0], false)
  assert.equal(res.json.starHelpers.length, 1)
  assert.equal(res.json.starHelpers[0].name, 'alice')
  assert.equal('userId' in res.json.starHelpers[0], false)
  assert.deepEqual(res.json.forkHelpers, [])
  ok('未登录也能读取分享的单卡详情，含帮点伙伴与同作者其他项目且不暴露 userId')

  res = await api('GET', '/api/card/detail?type=GitHub&cardId=1', {
    cookie: alice,
  })
  assert.equal(res.status, 200)
  assert.equal(res.json.isOwner, true)
  assert.equal(res.json.starred, false)
  assert.equal(res.json.starHelpers.length, 3)
  assert.deepEqual(
    new Set(res.json.starHelpers.map((item) => item.name)),
    new Set(['bob', 'carol', 'dave']),
  )
  assert.equal(res.json.ownerCards.length, 1)
  assert.equal(res.json.ownerCards[0].id, '4')
  assert.equal(res.json.ownerCards[0].starCount, 1)
  ok('项目详情返回最近帮点伙伴和同作者其他项目')

  res = await api('GET', '/api/card/detail?type=GitHub&cardId=2', {
    cookie: alice,
  })
  assert.equal(res.status, 200)
  assert.equal(res.json.isOwner, false)
  assert.equal(res.json.starred, true)
  assert.equal(res.json.starHelpers[0].name, 'alice')
  ok('分享详情正确返回登录者的帮点状态、作者身份与伙伴')

  res = await api('GET', '/api/card/detail?type=GitHub&cardId=abc')
  assert.equal(res.status, 400)
  assert.equal(res.json.code, 'INVALID_PARAM')
  res = await api('GET', '/api/card/detail?type=GitHub&cardId=99999')
  assert.equal(res.status, 404)
  assert.equal(res.json.code, 'CARD_NOT_FOUND')
  ok('分享详情拒绝非法 cardId 并为失效分享返回明确 404')

  // ---------- 分享预览页 / 头像代理 / 限流 ----------
  res = await api('GET', '/s/2')
  assert.equal(res.status, 200)
  assert.match(res.headers.get('content-type') || '', /text\/html/)
  assert.match(res.text, /<meta property="og:title" content="octocat\/bob-demo · StarBridge 星桥">/)
  assert.match(res.text, /<meta name="description" content="[^"]+">/)
  assert.match(res.text, /<link rel="canonical" href="[^"]+\/s\/2">/)
  assert.match(res.text, /<meta property="og:image" content="[^"]+\/og-cover\.png">/)
  assert.match(res.text, /location\.replace\("\/#\/\?card=2"\)/)
  ok('分享页 /s/:id 输出项目级标题、简介、封面与 OG 元信息，并跳回站内项目页')

  res = await api('GET', '/s/99999')
  assert.equal(res.status, 404)
  assert.match(res.text, /这个项目不在这里了/)
  res = await api('GET', '/s/abc')
  assert.equal(res.status, 404)
  ok('失效或非法分享地址返回 404 预览页而不跳转')

  // ---------- 公开抓取入口：robots / sitemap / 项目页 / 徽章 ----------
  res = await api('GET', '/robots.txt')
  assert.equal(res.status, 200)
  assert.match(res.headers.get('content-type') || '', /text\/plain/)
  assert.match(res.text, /User-agent: \*/)
  assert.match(res.text, /Allow: \//)
  assert.match(res.text, /Disallow: \/api\//)
  assert.match(res.text, /Sitemap: http:\/\/127\.0\.0\.1:3050\/sitemap\.xml/)
  ok('robots.txt 明确允许抓取公开页、屏蔽接口并指向 sitemap')

  res = await api('GET', '/sitemap.xml')
  assert.equal(res.status, 200)
  assert.match(res.headers.get('content-type') || '', /application\/xml/)
  assert.match(res.text, /<urlset xmlns="http:\/\/www\.sitemaps\.org\/schemas\/sitemap\/0\.9">/)
  assert.match(res.text, /<loc>http:\/\/127\.0\.0\.1:3050\/<\/loc>/)
  assert.match(res.text, /<loc>http:\/\/127\.0\.0\.1:3050\/p\/octocat\/bob-demo<\/loc>/)
  assert.match(res.text, /<lastmod>\d{4}-\d{2}-\d{2}<\/lastmod>/)
  ok('sitemap.xml 动态列出首页与所有项目公开页')

  res = await api('GET', '/p/octocat/bob-demo')
  assert.equal(res.status, 200)
  assert.match(res.headers.get('content-type') || '', /text\/html/)
  assert.match(res.headers.get('x-robots-tag') || '', /index, follow/)
  assert.match(res.text, /<title>octocat\/bob-demo · StarBridge 星桥<\/title>/)
  assert.match(res.text, /<meta property="og:title" content="octocat\/bob-demo · StarBridge 星桥">/)
  assert.match(res.text, /<link rel="canonical" href="http:\/\/127\.0\.0\.1:3050\/p\/octocat\/bob-demo">/)
  assert.match(res.text, /<script type="application\/ld\+json">[^<]*"@type":"SoftwareSourceCode"[^<]*"name":"octocat\/bob-demo"/)
  assert.match(res.text, /href="\/#\/\?card=2"/)
  assert.match(res.text, /bob 的其他项目/)
  assert.match(res.text, /href="\/p\/octocat\/bob-second"/)
  assert.match(res.text, /src="http:\/\/127\.0\.0\.1:3050\/badge\/2\.svg"/)
  ok('/p/:owner/:repo 服务端直出项目标题、简介、OG、JSON-LD、同作者项目与帮点入口')

  res = await api('GET', '/p/octocat/not-in-plaza')
  assert.equal(res.status, 404)
  assert.match(res.headers.get('x-robots-tag') || '', /noindex, follow/)
  assert.match(res.text, /这个项目不在星桥广场/)
  res = await api('GET', '/p/octocat/bad_repo!')
  assert.equal(res.status, 404)
  ok('未收录或非法的项目公开页返回 404 品牌页而不是首页 HTML')

  res = await api('GET', '/badge/2.svg')
  assert.equal(res.status, 200)
  assert.match(res.headers.get('content-type') || '', /image\/svg\+xml/)
  assert.match(res.headers.get('cache-control') || '', /max-age=120/)
  assert.match(res.headers.get('x-robots-tag') || '', /noindex/)
  assert.match(res.text, /<svg xmlns="http:\/\/www\.w3\.org\/2000\/svg"/)
  assert.match(res.text, /本站帮点 1 · 来递项目/)
  assert.match(res.text, /octocat\/bob-demo · 本站帮点 1/)
  ok('动态徽章 /badge/:id.svg 输出带本站帮点数的 SVG 且可短时缓存')

  res = await api('GET', '/badge/99999.svg')
  assert.equal(res.status, 404)
  assert.match(res.headers.get('content-type') || '', /image\/svg\+xml/)
  assert.match(res.text, /项目不在广场/)
  ok('不存在的徽章返回 404 占位 SVG')

  res = await api('GET', '/api/avatar?src=' + encodeURIComponent('https://evil.example/a.png'))
  assert.equal(res.status, 400)
  assert.equal(res.json.code, 'INVALID_AVATAR_URL')
  res = await api('GET', '/api/avatar?src=' + encodeURIComponent('http://avatars.githubusercontent.com/u/1'))
  assert.equal(res.status, 400)
  ok('头像代理只接受官方域名的 HTTPS 地址')

  for (let i = 0; i < 30; i += 1) {
    res = await api('POST', '/api/card/quickstar', {
      headers: { 'X-Forwarded-For': '203.0.113.77' },
      body: { type: 'GitHub', cardId: '2' },
    })
    assert.equal(res.status, 401)
  }
  res = await api('POST', '/api/card/quickstar', {
    headers: { 'X-Forwarded-For': '203.0.113.77' },
    body: { type: 'GitHub', cardId: '2' },
  })
  assert.equal(res.status, 429)
  assert.equal(res.json.code, 'RATE_LIMITED')
  assert.equal(res.headers.get('retry-after') !== null, true)
  ok('写接口超过频率阈值后返回 429 与 Retry-After')

  console.log(`\n全部通过：${passed} 项检查 ✅`)
}

main()
  .catch((err) => {
    console.error('\n冒烟测试失败 ❌')
    console.error(err)
    process.exitCode = 1
  })
  .finally(async () => {
    await Promise.allSettled([pool.end(), repository.close()])
  })
import axios from 'axios'
import api_server from '@/config.js'
import { setCookie } from '@/lib/cookie.js'
import { setUserType, isLogin } from '@/api/login.js'

function apiErrorMessage(error, fallback) {
  return error?.response?.data?.message || fallback
}

function apiErrorCode(error) {
  return error?.response?.data?.code || ''
}

/**
 * 帮对方 Star / 回 Star
 */
export async function starCard(type, id) {
  const data = new URLSearchParams()
  data.append('type', type)
  data.append('cardId', id)

  try {
    const res = await axios({
      method: 'post',
      url: api_server + '/api/card/quickstar',
      data: data,
    })
    return { ok: true, card: res.data }
  } catch (error) {
    console.log(error)
    return {
      ok: false,
      code: apiErrorCode(error),
      message: apiErrorMessage(error, 'Star 失败，请稍后再试。'),
    }
  }
}

/**
 * 帮对方 Fork 仓库
 */
export async function forkCard(type, id) {
  const data = new URLSearchParams()
  data.append('type', type)
  data.append('cardId', id)

  try {
    const res = await axios({
      method: 'post',
      url: api_server + '/api/card/fork',
      data,
    })
    return { ok: true, card: res.data }
  } catch (error) {
    console.log(error)
    return {
      ok: false,
      code: apiErrorCode(error),
      message: apiErrorMessage(error, 'Fork 失败，请稍后再试。'),
    }
  }
}

/**
 * 回赞提醒：谁帮过我、我还可以回谁
 */
export async function getReturnFavorites(type) {
  const empty = {
    count: 0,
    pending: 0,
    unseen: 0,
    unseenData: [],
    quota: { limit: 15, used: 0, remaining: 15, resetAt: '' },
    data: [],
    error: '',
  }
  try {
    const res = await axios({
      method: 'get',
      url: api_server + '/api/card/return-favorites?type=' + type,
    })
    return { ...res.data, error: '' }
  } catch (error) {
    console.log('getReturnFavorites failed', error)
    return {
      ...empty,
      error: apiErrorMessage(error, '回赞提醒加载失败，请稍后重试。'),
    }
  }
}

/**
 * 标记回赞提醒已看到；之后有人新帮点，再触发提醒
 */
export async function markReturnFavoritesSeen(type) {
  try {
    const res = await axios({
      method: 'post',
      url: api_server + '/api/card/return-favorites/seen?type=' + type,
    })
    return { ok: true, seenAt: res.data?.seenAt || '' }
  } catch (error) {
    console.log('markReturnFavoritesSeen failed', error)
    return { ok: false }
  }
}

/**
 * 删除自己发布的卡片
 */
export async function deleteCard(type, id) {
  try {
    await axios({
      method: 'delete',
      url: api_server + '/api/card?type=' + type + '&cardId=' + id,
    })
    return { ok: true }
  } catch (error) {
    console.log(error)
    return {
      ok: false,
      message: apiErrorMessage(error, '删除失败，请稍后再试。'),
    }
  }
}

/**
 * 发布仓库：完全免费，只需要仓库地址与简介
 */
export async function publicCard(type, title, context) {
  const data = new URLSearchParams()
  data.append('type', type)
  data.append('title', title)
  data.append('context', context)

  try {
    await axios({
      method: 'post',
      url: api_server + '/api/card',
      data: data,
    })
    return { ok: true }
  } catch (error) {
    return {
      ok: false,
      message: apiErrorMessage(error, '发布失败，请稍后再试。'),
    }
  }
}

/**
 * 修改仓库简介
 */
export async function editCard(type, cardId, title, context) {
  const data = new URLSearchParams()
  data.append('cardId', cardId)
  data.append('type', type)
  data.append('title', title)
  data.append('context', context)

  try {
    await axios({
      method: 'post',
      url: api_server + '/api/card',
      data: data,
    })
    return { ok: true }
  } catch (error) {
    return {
      ok: false,
      message: apiErrorMessage(error, '保存失败，请稍后再试。'),
    }
  }
}

/**
 * 发现页按作者分组的卡片列表（同一作者的仓库始终在同一组）
 */
export async function getGroupedCard(type, page = 1, filters = {}) {
  const empty = {
    count: 0,
    ownerCount: 0,
    page: 1,
    pageSize: 4,
    pageCount: 0,
    data: [],
    error: '',
  }
  try {
    const params = new URLSearchParams()
    params.set('type', type)
    params.set('page', String(page))
    const query = String(filters.q || '').trim()
    const sort = filters.sort || 'active'
    if (query) params.set('q', query)
    if (sort && sort !== 'active') params.set('sort', sort)
    const res = await axios({
      method: 'get',
      url: api_server + '/api/card/grouped?' + params.toString(),
    })
    return { ...res.data, error: '' }
  } catch (error) {
    console.log('getGroupedCard failed', error)
    return {
      ...empty,
      error: apiErrorMessage(error, '仓库列表加载失败，请稍后重试。'),
    }
  }
}

/**
 * 获取卡片列表（「我的仓库」平铺列表）
 */
export async function getCard(type, start, myrepo) {
  const config = {
    method: 'get',
    url: api_server + '/api/card?type=' + type + '&start=' + start,
  }
  if (myrepo) {
    config.url = api_server + '/api/card/@me?type=' + type + '&start=' + start
  }

  let cardData = { count: 0, data: [], summary: null, error: '' }
  try {
    const res = await axios(config)
    cardData = { ...res.data, error: '' }
  } catch (error) {
    console.log(error)
    cardData.error = apiErrorMessage(
      error,
      '仓库列表加载失败，请稍后重试。'
    )
  }
  return cardData
}

/**
 * 我的互助记录：我帮点过的 Star 与我 Fork 过的仓库
 */
export async function getMyActivity(type) {
  const empty = { stars: [], forks: [], error: '' }
  try {
    const res = await axios({
      method: 'get',
      url: api_server + '/api/card/activity?type=' + encodeURIComponent(type),
    })
    return {
      stars: Array.isArray(res.data?.stars) ? res.data.stars : [],
      forks: Array.isArray(res.data?.forks) ? res.data.forks : [],
      error: '',
    }
  } catch (error) {
    console.log('getMyActivity failed', error)
    return {
      ...empty,
      error: apiErrorMessage(error, '互助记录加载失败，请稍后重试。'),
    }
  }
}

/**
 * 分享链接落地：读取单个仓库与当前用户的帮点状态
 */
export async function getSharedCard(type, cardId) {
  try {
    const res = await axios({
      method: 'get',
      url:
        api_server +
        '/api/card/detail?type=' +
        encodeURIComponent(type) +
        '&cardId=' +
        encodeURIComponent(cardId),
    })
    return { card: res.data, error: '' }
  } catch (error) {
    console.log('getSharedCard failed', error)
    return {
      card: null,
      error: apiErrorMessage(
        error,
        '这个分享链接暂时打不开，请稍后再试。'
      ),
    }
  }
}

/**
 * 切换当前浏览的账号类型，并清掉旧版本遗留的余额 cookie
 */
export async function fetchUserInfo(type) {
  setUserType(type)
  setCookie(type.toLowerCase() + 'Price', '')
  if (isLogin(type)) {
    try {
      await axios({
        method: 'get',
        url: api_server + '/api/user/@me?type=' + type,
      })
    } catch (error) {
      console.log('fetchUserInfo failed', error)
    }
  }
}

/**
 * 退出登录
 */
export async function userLogout(type) {
  if (isLogin(type)) {
    await axios({
      method: 'get',
      url: api_server + '/oauth/' + type.toLowerCase() + '/logout',
    })
    setCookie('githubPrice', '')
    setCookie('giteePrice', '')
    location.reload()
  }
}
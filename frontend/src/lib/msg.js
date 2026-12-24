import { ElMessage } from 'element-plus'

function show(message, type = 'success') {
  ElMessage({
    showClose: true,
    message,
    type,
  })
}

/**
 * 通用报错
 */
export function errorMessage(message = '出了点问题，请稍后再试。') {
  show(message, 'error')
}

/**
 * 未登录提示
 */
export function nologinMessage() {
  show('请先登录后再继续。', 'warning')
}

/**
 * 发布链接有误
 */
export function urlErrorMessage() {
  show('仓库链接格式不正确，请检查后再试。', 'error')
}

/**
 * 帮对方 Star 成功
 */
export function starMessage() {
  show('Star 成功。对方帮你点过，你的回赞也会出现在对方的提醒里。')
}

/**
 * 重复帮点 Star：不是错误，只同步状态
 */
export function alreadyStarredMessage() {
  show('这个仓库你已经帮点过 Star 了，已为你更新为已帮点。', 'info')
}

/**
 * Fork 对方仓库成功
 */
export function forkMessage() {
  show('Fork 成功，仓库副本已创建在你的账号下，作者也会看到这次支持。')
}

/**
 * 重复 Fork：不是错误，只同步状态
 */
export function alreadyForkedMessage() {
  show('这个仓库你已经 Fork 过了，已为你更新为已 Fork。', 'info')
}

/**
 * 一键回 Star 成功
 */
export function returnStarMessage() {
  show('回 Star 成功，你已帮对方点亮仓库。')
}

/**
 * 删除卡片成功
 */
export function deleteMessage() {
  show('仓库已删除。')
}

/**
 * 修改卡片成功
 */
export function editMessage() {
  show('修改已保存。')
}

/**
 * 发布卡片成功
 */
export function publicMessage() {
  show('仓库已发布，等大家来帮你点 Star。')
}
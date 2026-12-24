import { ElMessageBox } from 'element-plus'

/**
 * 确认退出登录
 */
export async function logoutConfirm() {
  var confirm = false
  await ElMessageBox.confirm('退出后需要重新登录，才能发布仓库或回赞。', '退出登录', {
    confirmButtonText: '退出登录',
    cancelButtonText: '取消',
  })
    .then(() => {
      confirm = true
    })
    .catch(() => {
      confirm = false
    })
  return confirm
}

/**
 * 确认删除卡片
 */
export async function deleteConfirm() {
  var confirm = false
  await ElMessageBox.confirm(
    '删除后仓库卡片将不再展示在 StarBridge，别人已经帮你点过的 Star 不会在 GitHub 上撤回。',
    '删除仓库',
    {
      confirmButtonText: '确认删除',
      cancelButtonText: '再想想',
    }
  )
    .then(() => {
      confirm = true
    })
    .catch(() => {
      confirm = false
    })
  return confirm
}

/**
 * 确认发布卡片
 */
export async function publicConfirm(type = 'GitHub') {
  var confirm = false
  await ElMessageBox.confirm(
    `请确认 ${type} 仓库链接有效，并且仓库处于公开（public）状态。`,
    '发布仓库',
    {
      confirmButtonText: '确认发布',
      cancelButtonText: '再检查一下',
    }
  )
    .then(() => {
      confirm = true
    })
    .catch(() => {
      confirm = false
    })
  return confirm
}

/**
 * 确认修改卡片
 */
export async function editConfirm() {
  var confirm = false
  await ElMessageBox.confirm('保存后将立即更新仓库简介。', '保存修改', {
    confirmButtonText: '保存',
    cancelButtonText: '取消',
  })
    .then(() => {
      confirm = true
    })
    .catch(() => {
      confirm = false
    })
  return confirm
}
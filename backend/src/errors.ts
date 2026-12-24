export class AppError extends Error {
  readonly status: number
  readonly code: string

  constructor(status: number, code: string, message: string) {
    super(message)
    this.name = 'AppError'
    this.status = status
    this.code = code
  }
}

export const badRequest = (code: string, message: string) =>
  new AppError(400, code, message)
export const unauthorized = (code = 'UNAUTHENTICATED', message = '请先登录') =>
  new AppError(401, code, message)
export const forbidden = (code = 'FORBIDDEN', message = '没有权限执行此操作') =>
  new AppError(403, code, message)
export const notFound = (code = 'NOT_FOUND', message = '资源不存在') =>
  new AppError(404, code, message)
export const conflict = (code: string, message: string) =>
  new AppError(409, code, message)
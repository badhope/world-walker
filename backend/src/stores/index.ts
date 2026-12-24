import { RepositoryPostgres } from './repository'

// 整个进程共用一个连接池
export const repository = new RepositoryPostgres()

export * from './repository'
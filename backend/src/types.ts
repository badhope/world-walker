export type AuthType = 'GitHub' | 'Gitee'

export const AUTH_TYPES: AuthType[] = ['GitHub', 'Gitee']

export function isAuthType(value: unknown): value is AuthType {
  return value === 'GitHub' || value === 'Gitee'
}

export interface User {
  id: bigint
  type: AuthType
  name: string
  avatar: string
  createdAt: Date
  updatedAt: Date
}

export interface CardOwner {
  name: string
  avatar: string
}

export interface CardHelper {
  name: string
  avatar: string
  createdAt: Date
}

export interface CardHelpers {
  starHelpers: CardHelper[]
  forkHelpers: CardHelper[]
}

export interface RepoMeta {
  description: string
  language: string
  stars: number
  forks: number
  topics: string[]
  homepage: string
  pushedAt: string | null
  archived: boolean
}

export interface Card {
  id: bigint
  type: AuthType
  userId: bigint
  title: string
  context: string
  starCount: number
  forkCount: number
  repo: RepoMeta | null
  /** 仅内部用来判断元数据是否需要刷新，不对外输出 */
  repoMetaAt?: Date | null
  owner?: CardOwner
  createdAt: Date
  updatedAt: Date
}

export interface CardGroupInternal {
  userId: bigint
  owner: CardOwner
  cards: Card[]
}

export interface GroupedCardsPage {
  count: number
  ownerCount: number
  pageSize: number
  groups: CardGroupInternal[]
}

export interface UserStar {
  id: bigint
  type: AuthType
  userId: bigint
  cardId: bigint
  cardTitle: string
  authorId: bigint
  createdAt: Date
}

export interface ReturnFavoriteCard {
  id: bigint
  title: string
  context: string
  updatedAt: Date
}

export interface ReturnFavoriteItem {
  claimer: {
    id: bigint
    type: AuthType
    name: string
    avatar: string
  }
  claimCount: number
  returnedCount: number
  lastClaimedAt: Date
  returned: boolean
  card: ReturnFavoriteCard | null
}

export interface StarQuota {
  limit: number
  used: number
  remaining: number
  resetAt: Date
}

export interface ReturnFavoritesPage {
  count: number
  pending: number
  unseen: number
  unseenData: ReturnFavoriteItem[]
  quota: StarQuota
  data: ReturnFavoriteItem[]
}

export interface UserSummary {
  cardCount: number
  receivedStars: number
  receivedForks: number
  givenStars: number
  givenForks: number
  platformStars: number
  platformForks: number
}

export interface ActivityItem {
  cardId: bigint
  type: AuthType
  title: string
  context: string
  owner: CardOwner
  starCount: number
  forkCount: number
  createdAt: Date
}

export interface UserActivity {
  stars: ActivityItem[]
  forks: ActivityItem[]
}
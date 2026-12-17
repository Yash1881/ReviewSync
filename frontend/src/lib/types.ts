export type User = { login: string; avatar_url: string }

export type ReviewComment = {
  /** Database id, or a temporary local id until the server confirms. */
  id: string | number
  pr_id?: string
  filename: string
  line_index: number
  text: string
  author: string
  /** Only set on local drafts that the server has not confirmed yet. */
  status?: 'syncing' | 'failed'
}

export type PRFile = {
  filename: string
  patch?: string
  additions: number
  deletions: number
}

export type PRData = {
  title: string
  author: string
  state: string
  additions: number
  deletions: number
  changed_files?: number
  files: PRFile[]
}

export type HistoryItem = { pr_id: string; created_at: string }

export type CommentActions = {
  postComment: (filename: string, lineIndex: number, text: string, author: string) => void
  retryComment: (comment: ReviewComment) => void
  discardComment: (comment: ReviewComment) => void
  deleteComment: (comment: ReviewComment) => void
}

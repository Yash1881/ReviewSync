import { io } from 'socket.io-client'
import type { HistoryItem, PRData } from './types'

export const BACKEND_URL = import.meta.env.VITE_BACKEND_URL || 'http://localhost:3001'
export const socket = io(BACKEND_URL)

const TOKEN_KEY = 'github_token'
const RETURN_KEY = 'login_return_path'

export const getToken = () => localStorage.getItem(TOKEN_KEY)
export const clearToken = () => localStorage.removeItem(TOKEN_KEY)

export function startLogin() {
  sessionStorage.setItem(RETURN_KEY, window.location.pathname)
  window.location.href = `${BACKEND_URL}/api/auth/github`
}

/** Stores the OAuth token and returns to the page where login started. Runs before the router reads the URL. */
export function finishLogin() {
  const token = new URLSearchParams(window.location.search).get('token')
  if (!token) return
  if (token !== 'undefined') localStorage.setItem(TOKEN_KEY, token)
  const path = sessionStorage.getItem(RETURN_KEY) || '/'
  sessionStorage.removeItem(RETURN_KEY)
  window.history.replaceState({}, document.title, path)
}

/** Accepts a GitHub PR URL, owner/repo/12, owner/repo/pull/12 or owner/repo#12. Returns owner/repo/12. */
export function parsePrId(input: string): string | null {
  const m = input
    .trim()
    .match(/^(?:(?:https?:\/\/)?(?:www\.)?github\.com\/)?([\w.-]+)\/([\w.-]+?)(?:\/pull\/|\/|#)(\d+)(?:[/?#].*)?$/i)
  return m ? `${m[1]}/${m[2]}/${m[3]}` : null
}

export const githubUrl = (prId: string) => {
  const [owner, repo, number] = prId.split('/')
  return `https://github.com/${owner}/${repo}/pull/${number}`
}

export const reviewPath = (prId: string) => `/review/${encodeURIComponent(githubUrl(prId))}`

export async function fetchPr(prId: string, signal: AbortSignal): Promise<PRData> {
  const [owner, repo, pull_number] = prId.split('/')
  const token = getToken()
  const res = await fetch(`${BACKEND_URL}/api/pr?${new URLSearchParams({ owner, repo, pull_number })}`, {
    headers: token ? { Authorization: `Bearer ${token}` } : {},
    signal,
  })
  const data = await res.json()
  if (!res.ok) throw new Error(data.error || 'Could not load this pull request.')
  return data
}

export async function fetchHistory(signal: AbortSignal): Promise<HistoryItem[]> {
  const res = await fetch(`${BACKEND_URL}/api/history`, { signal })
  if (!res.ok) throw new Error('Could not load your review history.')
  return res.json()
}

export async function explainPatch(filename: string, patch: string): Promise<string> {
  const res = await fetch(`${BACKEND_URL}/api/explain`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ filename, patch }),
  })
  const data = await res.json()
  if (!res.ok || !data.explanation) throw new Error(data.error || 'No explanation returned')
  return data.explanation
}

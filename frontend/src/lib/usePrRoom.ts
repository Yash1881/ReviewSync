import { useCallback, useEffect, useState } from 'react'
import { socket } from './api'
import type { ReviewComment } from './types'

type ByFile = Record<string, ReviewComment[]>

const SYNC_TIMEOUT_MS = 10_000
let draftCount = 0

const sameContent = (a: ReviewComment, b: ReviewComment) =>
  a.filename === b.filename && a.line_index === b.line_index && a.text === b.text && a.author === b.author

/** Replaces the matching draft if there is one, so the comment stays in place when it is confirmed. */
function addConfirmed(list: ReviewComment[], comment: ReviewComment) {
  if (list.some(c => c.id === comment.id)) return list
  const draft = list.findIndex(c => c.status && sameContent(c, comment))
  return draft === -1 ? [...list, comment] : list.with(draft, comment)
}

/** Only files that really change get a new array, so the other diffs do not re-render. */
function updateFile(state: ByFile, filename: string, fn: (list: ReviewComment[]) => ReviewComment[]): ByFile {
  const current = state[filename] ?? []
  const next = fn(current)
  return next === current ? state : { ...state, [filename]: next }
}

export function usePrRoom(prId: string) {
  const [comments, setComments] = useState<ByFile>({})
  const [viewers, setViewers] = useState(1)
  const [connected, setConnected] = useState(socket.connected)

  useEffect(() => {
    const join = () => { setConnected(true); socket.emit('join-pr', prId) }
    const onDisconnect = () => setConnected(false)
    const onViewers = (count: number) => setViewers(Math.max(1, count))

    const onLoad = (loaded: ReviewComment[]) => setComments(prev => {
      const next: ByFile = {}
      for (const c of loaded) (next[c.filename] ??= []).push(c)
      for (const c of Object.values(prev).flat()) {
        if (c.status && !next[c.filename]?.some(saved => sameContent(saved, c))) (next[c.filename] ??= []).push(c)
      }
      return next
    })

    const onReceive = (comment: ReviewComment) => {
      if (comment.pr_id && comment.pr_id !== prId) return
      setComments(prev => updateFile(prev, comment.filename, list => addConfirmed(list, comment)))
    }

    const onRemoved = (id: ReviewComment['id']) => setComments(prev => {
      const file = Object.keys(prev).find(f => prev[f].some(c => c.id === id))
      return file ? updateFile(prev, file, list => list.filter(c => c.id !== id)) : prev
    })

    socket.on('connect', join)
    socket.on('disconnect', onDisconnect)
    socket.on('update-viewer-count', onViewers)
    socket.on('load-comments', onLoad)
    socket.on('receive-comment', onReceive)
    socket.on('comment-removed', onRemoved)
    if (socket.connected) socket.emit('join-pr', prId)

    return () => {
      socket.off('connect', join)
      socket.off('disconnect', onDisconnect)
      socket.off('update-viewer-count', onViewers)
      socket.off('load-comments', onLoad)
      socket.off('receive-comment', onReceive)
      socket.off('comment-removed', onRemoved)
      if (socket.connected) socket.emit('leave-pr', prId)
    }
  }, [prId])

  const discardComment = useCallback((c: ReviewComment) => {
    setComments(prev => updateFile(prev, c.filename, list => list.filter(x => x.id !== c.id)))
  }, [])

  const postComment = useCallback((filename: string, line_index: number, text: string, author: string) => {
    const id = `draft-${++draftCount}`
    const setFailed = () => setComments(prev => updateFile(prev, filename, list =>
      list.some(c => c.id === id) ? list.map(c => (c.id === id ? { ...c, status: 'failed' } : c)) : list))

    // Sending while offline would queue silently, so show it as unsent and let the user retry.
    const online = socket.connected
    const draft: ReviewComment = { id, filename, line_index, text, author, status: online ? 'syncing' : 'failed' }
    setComments(prev => updateFile(prev, filename, list => [...list, draft]))
    if (!online) return
    socket.emit('send-comment', { prId, filename, line_index, text, author })
    setTimeout(setFailed, SYNC_TIMEOUT_MS)
  }, [prId])

  const retryComment = useCallback((c: ReviewComment) => {
    discardComment(c)
    postComment(c.filename, c.line_index, c.text, c.author)
  }, [discardComment, postComment])

  const deleteComment = useCallback((c: ReviewComment) => {
    socket.emit('delete-comment', { commentId: c.id, prId })
  }, [prId])

  return { comments, viewers, connected, postComment, retryComment, discardComment, deleteComment }
}

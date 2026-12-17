import { useState } from 'react'
import type { CommentActions, ReviewComment } from '../lib/types'

export function Comment({ comment, actions }: { comment: ReviewComment; actions: CommentActions }) {
  const { status } = comment
  return (
    <article className={`comment ${status ?? ''}`}>
      <header>
        <b>{comment.author}</b>
        {status === 'syncing' && <span className="status">Sending…</span>}
        {status === 'failed' && (
          <>
            <span className="status">Not sent</span>
            <button className="text-btn" onClick={() => actions.retryComment(comment)}>Retry</button>
            <button className="text-btn danger" onClick={() => actions.discardComment(comment)}>Discard</button>
          </>
        )}
        {!status && <button className="text-btn danger" onClick={() => actions.deleteComment(comment)}>Delete</button>}
      </header>
      <p>{comment.text}</p>
    </article>
  )
}

export function Composer({ onPost, onClose }: { onPost: (text: string) => void; onClose: () => void }) {
  const [text, setText] = useState('')
  const post = () => { if (text.trim()) onPost(text.trim()) }

  return (
    <form
      className="composer"
      onSubmit={e => { e.preventDefault(); post() }}
      onKeyDown={e => {
        if (e.key === 'Enter' && (e.ctrlKey || e.metaKey)) { e.preventDefault(); post() }
        if (e.key === 'Escape' && !text.trim()) onClose()
      }}
    >
      <textarea autoFocus value={text} onChange={e => setText(e.target.value)} placeholder="Leave a comment" aria-label="Comment" />
      <footer>
        <span className="hint">Ctrl + Enter to post</span>
        <button type="button" className="btn" onClick={onClose}>Cancel</button>
        <button className="btn primary" disabled={!text.trim()}>Comment</button>
      </footer>
    </form>
  )
}

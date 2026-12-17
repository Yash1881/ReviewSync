import { useEffect, useRef, useState } from 'react'
import { githubUrl } from '../lib/api'
import { scrollToFile } from '../lib/scrollToFile'
import type { PRData, ReviewComment } from '../lib/types'
import Icon from './Icons'

type Props = {
  pr: PRData
  prId: string
  viewers: number
  connected: boolean
  comments: Record<string, ReviewComment[]>
  allOpen: boolean
  onToggleAll: () => void
}

function Sidebar({ pr, prId, viewers, connected, comments, allOpen, onToggleAll }: Props) {
  const [current, setCurrent] = useState(0)
  const listRef = useRef<HTMLElement>(null)

  // Highlights the file that sits in the band just under the top of the diff area
  useEffect(() => {
    const visible = new Set<number>()
    const observer = new IntersectionObserver(entries => {
      for (const e of entries) {
        const index = Number((e.target as HTMLElement).dataset.index)
        if (e.isIntersecting) visible.add(index)
        else visible.delete(index)
      }
      if (visible.size) setCurrent(Math.min(...visible))
    }, { rootMargin: '-80px 0px -75% 0px' })
    document.querySelectorAll('.file[data-index]').forEach(el => observer.observe(el))
    return () => observer.disconnect()
  }, [pr])

  // Moves only the list. scrollIntoView would also interrupt the diff area's own scrolling.
  useEffect(() => {
    const list = listRef.current
    const link = list?.children[current] as HTMLElement | undefined
    if (!list || !link) return
    const bottom = link.offsetTop + link.offsetHeight
    if (link.offsetTop < list.scrollTop) list.scrollTop = link.offsetTop - 8
    else if (bottom > list.scrollTop + list.clientHeight) list.scrollTop = bottom - list.clientHeight + 8
  }, [current])

  return (
    <aside className="sidebar">
      <div className="summary">
        <h1><a href={githubUrl(prId)} target="_blank" rel="noreferrer" title="Open on GitHub">{pr.title}</a></h1>
        <p className="byline">{prId.replace(/\/(\d+)$/, ' #$1')} by {pr.author}</p>
        <div className="facts">
          <span className={`state ${pr.state}`}>{pr.state}</span>
          <span className="add">+{pr.additions}</span>
          <span className="del">−{pr.deletions}</span>
        </div>
        <p className={`live${connected ? '' : ' offline'}`} role="status">
          {connected ? (viewers > 1 ? `${viewers} people reviewing` : 'Only you are here') : 'Reconnecting…'}
        </p>
      </div>

      <div className="files-head">
        <span>
          {/* GitHub returns at most 100 files per page */}
          {(pr.changed_files ?? 0) > pr.files.length
            ? `First ${pr.files.length} of ${pr.changed_files} files`
            : `${pr.files.length} ${pr.files.length === 1 ? 'file' : 'files'}`}
        </span>
        <button className="text-btn" onClick={onToggleAll}>{allOpen ? 'Collapse all' : 'Expand all'}</button>
      </div>
      <nav className="file-list" ref={listRef} aria-label="Changed files">
        {pr.files.map((f, i) => {
          const count = comments[f.filename]?.length
          return (
            <button key={f.filename} className="file-link" title={f.filename} aria-current={current === i || undefined} onClick={() => scrollToFile(i)}>
              <span className="label">{f.filename.split('/').slice(-2).join('/')}</span>
              {!!count && <span className="count"><Icon name="comment" size={14} />{count}</span>}
            </button>
          )
        })}
      </nav>
    </aside>
  )
}

export default Sidebar

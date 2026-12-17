import { useCallback, useEffect, useMemo, useState } from 'react'
import { Link, useParams } from 'react-router-dom'
import FileBlock from '../components/FileBlock'
import Sidebar from '../components/Sidebar'
import PRSkeleton from '../components/Skeleton'
import { fetchPr, getToken, parsePrId, startLogin } from '../lib/api'
import type { PRData, User } from '../lib/types'
import { usePrRoom } from '../lib/usePrRoom'

function ReviewPage({ user }: { user: User | null }) {
  const { prUrlEncoded = '' } = useParams()
  const prId = parsePrId(prUrlEncoded)

  if (!prId) return (
    <div className="notice">
      <h1>That isn’t a pull request link</h1>
      <p>Links look like github.com/owner/repo/pull/12.</p>
      <div className="actions"><Link className="btn primary" to="/">Enter a link</Link></div>
    </div>
  )
  // The key gives every pull request fresh state
  return <ReviewLoader key={prId} prId={prId} user={user} />
}

function ReviewLoader({ prId, user }: { prId: string; user: User | null }) {
  const [pr, setPr] = useState<PRData | null>(null)
  const [error, setError] = useState<string | null>(null)
  const [attempt, setAttempt] = useState(0)

  useEffect(() => {
    const ctrl = new AbortController()
    fetchPr(prId, ctrl.signal)
      .then(setPr)
      .catch((e: Error) => {
        if (ctrl.signal.aborted) return
        setError(e instanceof TypeError ? 'The ReviewSync server didn’t respond.' : e.message)
      })
    return () => ctrl.abort()
  }, [prId, attempt])

  if (error) return (
    <div className="notice">
      <h1>This pull request didn’t load</h1>
      <p>{error}</p>
      <div className="actions">
        <button className="btn primary" onClick={() => { setError(null); setAttempt(a => a + 1) }}>Try again</button>
        {!getToken() && <button className="btn" onClick={startLogin}>Sign in with GitHub</button>}
        <Link className="btn" to="/">Enter another link</Link>
      </div>
    </div>
  )
  return pr ? <ReviewRoom pr={pr} prId={prId} user={user} /> : <PRSkeleton />
}

function ReviewRoom({ pr, prId, user }: { pr: PRData; prId: string; user: User | null }) {
  const { comments, viewers, connected, postComment, retryComment, discardComment, deleteComment } = usePrRoom(prId)
  const [collapsed, setCollapsed] = useState<ReadonlySet<string>>(new Set())

  const actions = useMemo(
    () => ({ postComment, retryComment, discardComment, deleteComment }),
    [postComment, retryComment, discardComment, deleteComment],
  )

  const toggleFile = useCallback((filename: string) => setCollapsed(prev => {
    const next = new Set(prev)
    if (!next.delete(filename)) next.add(filename)
    return next
  }), [])

  const allOpen = collapsed.size < pr.files.length
  const toggleAll = () => setCollapsed(new Set(allOpen ? pr.files.map(f => f.filename) : []))

  return (
    <div className="review page">
      <Sidebar pr={pr} prId={prId} viewers={viewers} connected={connected} comments={comments} allOpen={allOpen} onToggleAll={toggleAll} />
      <section className="diffs" aria-label="Diffs">
        {pr.files.map((file, index) => (
          <FileBlock
            key={file.filename}
            file={file}
            index={index}
            prId={prId}
            username={user?.login || 'Anonymous'}
            comments={comments[file.filename]}
            actions={actions}
            isOpen={!collapsed.has(file.filename)}
            onToggle={toggleFile}
          />
        ))}
      </section>
    </div>
  )
}

export default ReviewPage

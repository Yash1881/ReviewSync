import { useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import Bar from '../components/Bar'
import Icon from '../components/Icons'
import { fetchHistory, parsePrId, reviewPath } from '../lib/api'

type Entry = { prId: string; date: Date }

const formatDate = (d: Date) =>
  d.toLocaleDateString(undefined, {
    month: 'short',
    day: 'numeric',
    year: d.getFullYear() === new Date().getFullYear() ? undefined : 'numeric',
  })

function HistoryPage() {
  const [entries, setEntries] = useState<Entry[] | null>(null)
  const [failed, setFailed] = useState(false)

  useEffect(() => {
    const ctrl = new AbortController()
    fetchHistory(ctrl.signal)
      .then(items => setEntries(items.flatMap(item => {
        const prId = parsePrId(item.pr_id ?? '')
        return prId ? [{ prId, date: new Date(item.created_at) }] : []
      })))
      .catch(() => { if (!ctrl.signal.aborted) setFailed(true) })
    return () => ctrl.abort()
  }, [])

  if (failed) return (
    <div className="notice">
      <h1>History didn’t load</h1>
      <p>The ReviewSync server didn’t respond. Reload the page to try again.</p>
    </div>
  )

  if (entries?.length === 0) return (
    <div className="notice">
      <h1>No reviews yet</h1>
      <p>Pull requests show up here once someone comments on them.</p>
      <div className="actions"><Link className="btn primary" to="/">Review a pull request</Link></div>
    </div>
  )

  return (
    <div className="history page">
      <h1>Review history</h1>
      {entries ? (
        <ul>
          {entries.map(({ prId, date }) => {
            const [owner, repo, number] = prId.split('/')
            return (
              <li key={prId}>
                <Link to={reviewPath(prId)}>
                  <span className="name">{owner}/{repo} <span className="num">#{number}</span></span>
                  <time>{formatDate(date)}</time>
                  <Icon name="arrow" />
                </Link>
              </li>
            )
          })}
        </ul>
      ) : (
        <div className="skeleton" role="status">
          <span className="sr-only">Loading history</span>
          {[0, 1, 2, 3].map(i => <Bar key={i} height={48} />)}
        </div>
      )}
    </div>
  )
}

export default HistoryPage

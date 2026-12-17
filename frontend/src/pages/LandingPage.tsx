import { useState } from 'react'
import { useNavigate } from 'react-router-dom'
import DiffLine from '../components/DiffLine'
import { parsePrId, reviewPath } from '../lib/api'
import { parsePatch } from '../lib/diff'

const SAMPLE = parsePatch(`@@ -12,3 +12,7 @@ export async function getUser(id)
   const key = \`user:\${id}\`
-  return db.users.find(id)
+  const cached = await cache.get(key)
+  if (cached) return cached
+  const user = await db.users.find(id)
+  await cache.set(key, user)
+  return user
 }`)
const COMMENT_AFTER = 7

function LandingPage() {
  const [url, setUrl] = useState('')
  const [invalid, setInvalid] = useState(false)
  const navigate = useNavigate()

  const submit = () => {
    const prId = parsePrId(url)
    if (prId) navigate(reviewPath(prId))
    else setInvalid(true)
  }

  return (
    <div className="landing page">
      <div>
        <h1>Review pull requests together, live</h1>
        <p className="lede">
          Open any GitHub pull request, comment on a line and your team sees it right away. Ask AI to explain a file when the diff isn’t clear.
        </p>
        <form className="pr-form" onSubmit={e => { e.preventDefault(); submit() }}>
          <input
            id="pr-url"
            inputMode="url"
            autoFocus
            autoComplete="off"
            spellCheck={false}
            value={url}
            onChange={e => { setUrl(e.target.value); setInvalid(false) }}
            placeholder="Paste a pull request link"
            aria-label="GitHub pull request link"
            aria-invalid={invalid}
            aria-describedby="pr-note"
          />
          <button className="btn primary">Review</button>
        </form>
        <p id="pr-note" className={`form-note${invalid ? ' error' : ''}`} role="status">
          {invalid
            ? 'That isn’t a pull request link. It should look like github.com/owner/repo/pull/12.'
            : 'For private repositories, sign in with GitHub first.'}
        </p>
      </div>

      <figure className="sample">
        <figcaption>Example: src/users.js</figcaption>
        <div className="diff">
          {SAMPLE.slice(0, COMMENT_AFTER).map((line, i) => <DiffLine key={i} line={line} index={i} />)}
          <div className="comment">
            <header><b>maya</b></header>
            <p>Should this expire? A changed email would stay stale.</p>
          </div>
          {SAMPLE.slice(COMMENT_AFTER).map((line, i) => <DiffLine key={i} line={line} index={i} />)}
        </div>
      </figure>
    </div>
  )
}

export default LandingPage

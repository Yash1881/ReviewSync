import { lazy, memo, Suspense, useEffect, useState } from 'react'
import { explainPatch, socket } from '../lib/api'
import type { CommentActions, PRFile, ReviewComment } from '../lib/types'
import Bar from './Bar'
import DiffViewer from './DiffViewer'
import Icon from './Icons'

const ReactMarkdown = lazy(() => import('react-markdown'))

type Props = {
  file: PRFile
  index: number
  prId: string
  username: string
  comments?: ReviewComment[]
  actions: CommentActions
  isOpen: boolean
  onToggle: (filename: string) => void
}

const insightSkeleton = (
  <div className="insight-body"><Bar width="90%" /><Bar width="96%" /><Bar width="62%" /></div>
)

function FileBlock({ file, index, prId, username, comments, actions, isOpen, onToggle }: Props) {
  const [explanation, setExplanation] = useState('')
  const [status, setStatus] = useState<'idle' | 'loading' | 'error'>('idle')
  const [showInsight, setShowInsight] = useState(false)

  // Explanations requested by other reviewers in this room
  useEffect(() => {
    const onShared = (data: { filename: string; explanation: string }) => {
      if (data.filename !== file.filename) return
      setExplanation(data.explanation)
      setStatus('idle')
      setShowInsight(true)
    }
    socket.on('receive-shared-explanation', onShared)
    return () => { socket.off('receive-shared-explanation', onShared) }
  }, [file.filename])

  async function explain() {
    if (explanation) return setShowInsight(!showInsight)
    setStatus('loading')
    setShowInsight(true)
    try {
      const text = await explainPatch(file.filename, file.patch ?? '')
      setExplanation(text)
      setStatus('idle')
      socket.emit('share-explanation', { prId, filename: file.filename, explanation: text })
    } catch {
      setStatus('error')
    }
  }

  const loading = status === 'loading'
  const bodyId = `file-${index}-body`

  return (
    <section className="file" id={`file-${index}`} data-index={index}>
      <button className="file-head" aria-expanded={isOpen} aria-controls={bodyId} onClick={() => onToggle(file.filename)}>
        <Icon name="chevron" />
        <span className="path">{file.filename}</span>
        <span className="stats">
          <span className="add">+{file.additions}</span>
          <span className="del">−{file.deletions}</span>
        </span>
      </button>

      <div className={`collapse${isOpen ? ' open' : ''}`} id={bodyId} inert={!isOpen}>
        <div>
          {file.patch ? (
            <>
              <DiffViewer patch={file.patch} filename={file.filename} username={username} comments={comments} actions={actions} />
              <div className="ai">
                <button className="btn" onClick={explain} disabled={loading}>
                  <Icon name="spark" />
                  {loading ? 'Reading the diff…' : explanation && showInsight ? 'Hide explanation' : 'Explain with AI'}
                </button>
                <div className={`collapse${showInsight ? ' open' : ''}`} inert={!showInsight} aria-live="polite">
                  <div>
                    <div className="insight">
                      {loading && insightSkeleton}
                      {status === 'error' && <p className="insight-error">The explanation didn’t load. Try again in a moment.</p>}
                      {!loading && explanation && (
                        <Suspense fallback={insightSkeleton}>
                          <div className="insight-body"><ReactMarkdown>{explanation}</ReactMarkdown></div>
                        </Suspense>
                      )}
                    </div>
                  </div>
                </div>
              </div>
            </>
          ) : (
            <p className="no-diff">GitHub doesn’t provide a text diff for this file. It may be binary, very large, or only renamed.</p>
          )}
        </div>
      </div>
    </section>
  )
}

export default memo(FileBlock)

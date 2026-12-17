import { memo, useCallback, useMemo, useState } from 'react'
import { parsePatch } from '../lib/diff'
import type { CommentActions, ReviewComment } from '../lib/types'
import { Comment, Composer } from './Comment'
import DiffLine from './DiffLine'

type Props = {
  patch: string
  filename: string
  username: string
  comments?: ReviewComment[]
  actions: CommentActions
}

function DiffViewer({ patch, filename, username, comments, actions }: Props) {
  const [activeLine, setActiveLine] = useState<number | null>(null)
  const lines = useMemo(() => parsePatch(patch), [patch])
  const toggle = useCallback((index: number) => setActiveLine(prev => (prev === index ? null : index)), [])

  const byLine = useMemo(() => {
    const map = new Map<number, ReviewComment[]>()
    for (const c of comments ?? []) map.set(c.line_index, [...(map.get(c.line_index) ?? []), c])
    return map
  }, [comments])

  return (
    <div className="diff" style={{ containIntrinsicHeight: `auto ${lines.length * 20}px` }}>
      {lines.map((line, index) => (
        <div key={index}>
          <DiffLine line={line} index={index} active={activeLine === index} onToggle={toggle} />
          {byLine.get(index)?.map(c => <Comment key={c.id} comment={c} actions={actions} />)}
          {activeLine === index && (
            <Composer
              onClose={() => setActiveLine(null)}
              onPost={text => { actions.postComment(filename, index, text, username); setActiveLine(null) }}
            />
          )}
        </div>
      ))}
    </div>
  )
}

export default memo(DiffViewer)

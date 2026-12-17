import { memo } from 'react'
import type { DiffLine as Line } from '../lib/diff'
import Icon from './Icons'

type Props = { line: Line; index: number; active?: boolean; onToggle?: (index: number) => void }

const SIGN = { added: '+', removed: '-', context: '', hunk: '', note: '' }

function DiffLine({ line, index, active, onToggle }: Props) {
  const toggle = onToggle && line.type !== 'hunk' && line.type !== 'note' ? () => onToggle(index) : undefined

  return (
    <div
      className={`row ${line.type}${active ? ' active' : ''}`}
      // Selecting code to copy also ends in a click, and that should not open the comment box.
      onClick={toggle && (() => { if (window.getSelection()?.isCollapsed !== false) toggle() })}
    >
      <div className="gutter">
        <span>{line.oldLineNumber}</span>
        <span>{line.newLineNumber}</span>
      </div>
      <span className="sign">{SIGN[line.type]}</span>
      <span className="code">{line.content || ' '}</span>
      {toggle && (
        <button
          className="row-add"
          aria-label={`Comment on line ${line.newLineNumber ?? line.oldLineNumber}`}
          aria-expanded={!!active}
          onClick={e => { e.stopPropagation(); toggle() }}
        >
          <Icon name="plus" size={14} />
        </button>
      )}
    </div>
  )
}

export default memo(DiffLine)

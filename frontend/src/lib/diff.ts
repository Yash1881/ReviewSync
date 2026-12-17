export type DiffLine = {
  content: string
  type: 'added' | 'removed' | 'context' | 'hunk' | 'note'
  oldLineNumber: number | null
  newLineNumber: number | null
}

/** Comments are stored by index into this array, so every patch line must yield exactly one entry. */
export function parsePatch(patch: string): DiffLine[] {
  let oldL = 0
  let newL = 0
  return patch.split('\n').map((line): DiffLine => {
    if (line.startsWith('@@')) {
      const m = line.match(/^@@ -(\d+)(?:,\d+)? \+(\d+)/)
      if (m) { oldL = Number(m[1]); newL = Number(m[2]) }
      return { content: line, type: 'hunk', oldLineNumber: null, newLineNumber: null }
    }
    const content = line.slice(1)
    if (line.startsWith('+')) return { content, type: 'added', oldLineNumber: null, newLineNumber: newL++ }
    if (line.startsWith('-')) return { content, type: 'removed', oldLineNumber: oldL++, newLineNumber: null }
    if (line.startsWith('\\')) return { content, type: 'note', oldLineNumber: null, newLineNumber: null }
    return { content, type: 'context', oldLineNumber: oldL++, newLineNumber: newL++ }
  })
}

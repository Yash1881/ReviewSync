let cancelPrevious = () => {}

/**
 * Smooth-scrolls a file to the top. Diffs get their real height only once they render, so the
 * target can move on the way. Each time scrolling ends, this checks the position and goes again.
 * Any input from the user stops it.
 */
export function scrollToFile(index: number) {
  cancelPrevious()
  const el = document.getElementById(`file-${index}`)
  if (!el) return
  const behavior = window.matchMedia('(prefers-reduced-motion: reduce)').matches ? 'instant' : 'smooth'
  const ctrl = new AbortController()
  const options = { capture: true, passive: true, signal: ctrl.signal }
  cancelPrevious = () => ctrl.abort()

  let lastTop = Infinity
  const go = () => {
    const top = el.getBoundingClientRect().top
    // Unchanged since the last pass means it is in place
    if (Math.abs(top - lastTop) < 1) return ctrl.abort()
    lastTop = top
    el.scrollIntoView({ behavior, block: 'start' })
  }
  // The sidebar list scrolls too, so ignore its events
  document.addEventListener('scrollend', e => { if (e.target instanceof Node && e.target.contains(el)) go() }, options)
  for (const type of ['wheel', 'touchstart', 'pointerdown', 'keydown']) document.addEventListener(type, cancelPrevious, options)
  go()
}

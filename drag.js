// Use the range's existing input/change handlers so dragging and keyboard
// navigation follow the same constraints and undo boundaries.
export function draggable(label, range) {
  label.classList.add('scrub')
  label.title = 'Drag horizontally to adjust. Hold Shift for finer steps.'
  label.onpointerdown = event => {
    if (event.button !== 0 || !event.isPrimary) return
    event.preventDefault()
    document.activeElement?.blur()
    const origin = +range.value
    let changed = false
    label.setPointerCapture(event.pointerId)
    label.onpointermove = move => {
      const delta = Math.round((move.clientX - event.clientX) / (move.shiftKey ? 8 : 2))
      const previous = range.value
      range.value = String(origin + delta * +range.step)
      if (range.value !== previous) {
        changed = true
        range.dispatchEvent(new Event('input',{bubbles:true}))
      }
    }
    label.onlostpointercapture = () => {
      label.onpointermove = null
      if (changed) range.dispatchEvent(new Event('change',{bubbles:true}))
    }
  }
}

export const gsapURL = 'https://cdn.jsdelivr.net/npm/gsap@3.15.1/dist/gsap.min.js'
export const eases = ['sine.inOut', 'power1.inOut', 'power2.out', 'power3.inOut', 'back.out(1.7)', 'bounce.out', 'none']

export function timing(p) {
  const pulse = p.mode === 'Pulse'
  return {
    duration: pulse ? p.duration / 2 : p.duration,
    ease: p.ease || eases[0],
    repeat: pulse ? -1 : 0,
    yoyo: pulse
  }
}

// A preset supplies high/low attribute values. Use the same tween spec in
// the playground and pasted code, with one timeline per effect.
export function attributes(tracks, p) {
  return tracks.map(({selector, attr, high, low}) => {
    const grow = p.mode === 'Grow'
    return {selector, from: {attr:{[attr]:grow ? low : high}},
      to: {attr:{[attr]:grow ? high : low}, ...timing(p)}}
  })
}

export function animateSVG(root, tracks, p) {
  if (!tracks.length) return null
  const tl = gsap.timeline()
  for (const {selector, from, to} of attributes(tracks, p)) {
    tl.fromTo(root.querySelector(selector), from, to, 0)
  }
  return tl
}

export function animationCode(id, tracks, p, libraries) {
  if (!tracks.length) return ''
  const steps = attributes(tracks, p).map(({selector, from, to}) =>
    `    tl.fromTo(filter.querySelector('${selector}'),\n      ${JSON.stringify(from)},\n      ${JSON.stringify(to)}, 0);`).join('\n')
  return `
${libraries ? '<script src="' + gsapURL + '"></script>\n' : ''}<script>
  if (!matchMedia('(prefers-reduced-motion: reduce)').matches) {
    const filter = document.getElementById('${id}');
    const tl = gsap.timeline();
${steps}
  }
</script>`
}

// Advanced keeps <animate> as editable source. Numeric filter keyframes
// become GSAP tweens. Leave unsupported SVG timing (e.g. event triggers)
// to the browser. This function is also included in advanced exports.
export function animateDraft(root, gsap, reduced) {
  // Solve the time coordinate of saved SVG keySplines for GSAP's ease(t).
  function spline([x1,y1,x2,y2]) {
    const cubic = (t,a,b) => 3*t*(1-t)*((1-t)*a+t*b) + t*t*t
    return x => {
      if (x === 0 || x === 1) return x
      let a = 0, b = 1
      for (let i=0; i<16; i++) {
        const mid = (a+b)/2
        if (cubic(mid,x1,x2) < x) a = mid
        else b = mid
      }
      return cubic((a+b)/2,y1,y2)
    }
  }
  const tl = gsap.timeline()
  for (const tag of root.querySelectorAll('filter animate')) {
    const target = tag.parentElement
    const attr = tag.getAttribute('attributeName')
    const values = tag.getAttribute('values')?.split(';').map(Number)
    const keys = tag.getAttribute('keyTimes')?.split(';').map(Number)
    const curves = tag.getAttribute('keySplines')?.split(';').map(row => row.trim().split(/[ ,]+/).map(Number))
    const duration = tag.getAttribute('dur') || ''
    const count = tag.getAttribute('repeatCount') || '1'
    const ease = tag.getAttribute('data-ease') || 'none'
    const mode = tag.getAttribute('calcMode') || 'linear'
    if (!/^[a-z][\w-]*$/i.test(attr || '') || !values || values.length < 2 ||
        !values.every(Number.isFinite) || !/^(?:\d+\.?\d*|\.\d+)m?s$/.test(duration) ||
        !['linear', 'discrete', 'spline'].includes(mode) || tag.hasAttribute('begin') ||
        (keys && (keys.length !== values.length || !keys.every(Number.isFinite))) ||
        (mode === 'spline' && (curves?.length !== values.length-1 ||
          curves.some(c => c.length !== 4 || !c.every(Number.isFinite)))) ||
        !/^[\w.()]+$/.test(ease)) continue
    tag.remove()
    if (reduced) continue
    const seconds = parseFloat(duration) / (duration.endsWith('ms') ? 1000 : 1)
    const track = gsap.timeline({repeat: count === 'indefinite' ? -1 : Math.max(0, +count - 1)})
    const initial = target.getAttribute(attr)
    track.set(target, {attr:{[attr]:values[0]}})
    for (let i = 1; i < values.length; i++) {
      const span = keys ? keys[i] - keys[i-1] : 1 / (values.length-1)
      const easing = mode === 'spline' ? spline(curves[i-1]) :
        mode === 'discrete' ? t => t < 1 ? 0 : 1 : ease
      track.to(target, {attr:{[attr]:values[i]}, duration:seconds * span, ease:easing})
    }
    if (count !== 'indefinite' && tag.getAttribute('fill') !== 'freeze') {
      track.call(() => initial == null ? target.removeAttribute(attr) : target.setAttribute(attr, initial))
    }
    tl.add(track, 0)
  }
  return tl
}

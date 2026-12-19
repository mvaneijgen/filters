import {animationCode, eases} from './motion.js'
// All dimensions are CSS pixels. Preview, thumbnails and export share the same renderer.
const slider = (key, label, min, max, unit = 'px', step = 1) => ({ key, label, min, max, unit, step })
const color = (key = 'color', label = 'Color') => ({ key, label, type: 'color' })
const opacity = slider('opacity', 'Opacity', 0, 100, '%')
const offsets = [slider('x', 'Offset X', -60, 60), slider('y', 'Offset Y', -60, 60)]
const ink = '#7045f5'

export const presets = {
  Halftone: {
    background: '#e9e3ff',
    values: { size: 5, gap: 8, angle: 45, color: ink, opacity: 100, x: 16, y: 22, layer: 'Shadow', animate: true },
    groups: {
      Pattern: [slider('size', 'Dot size', 1, 16, 'px', .5), slider('gap', 'Spacing', 2, 24), slider('angle', 'Angle', 0, 180, '°')],
      Shadow: [color(), opacity, ...offsets]
    }
  },
  'RGB Split': {
    background: '#fce4e0',
    values: { left: '#ff274f', right: '#00d6ee', x: 9, y: 2, opacity: 100 },
    groups: { Channels: [color('left', 'Left color'), color('right', 'Right color'), opacity], Separation: offsets }
  },
  Grain: {
    background: '#fbebc9',
    values: { size: 1.2, opacity: 75, color: '#897cb7', seed: 3 },
    groups: { Texture: [slider('size', 'Grain size', .5, 6, 'px', .1), slider('seed', 'Seed', 1, 100, ''), color(), opacity] }
  },
  Ripple: {
    background: '#d8f3e7',
    values: { amount: 25, frequency: 14, seed: 8 },
    groups: { Distortion: [slider('amount', 'Strength', 0, 80), slider('frequency', 'Frequency', 1, 50, ''), slider('seed', 'Seed', 1, 100, '')] }
  },
  Outline: {
    background: '#ffe1ef',
    values: { width: 4, padding: 3, color: '#ed4299', opacity: 100 },
    groups: { Stroke: [slider('width', 'Thickness', 1, 18), slider('padding', 'Gap', 0, 15), color(), opacity] }
  },
  Glow: {
    background: '#242039',
    values: { blur: 12, spread: 3, color: '#aa69ff', opacity: 100, x: 0, y: 0 },
    groups: { Light: [slider('blur', 'Blur', 1, 36), slider('spread', 'Spread', 0, 12), color(), opacity], Position: offsets }
  }
}

export const motionControls = [
  { key: 'mode', label: 'Motion', options: ['Pulse', 'Grow', 'Shrink'] },
  { key: 'ease', label: 'Ease', options: eases },
  slider('duration', 'Duration', .4, 10, 's', .1),
  slider('depth', 'Intensity', 1, 100, '%')
]
export const initial = name => ({ animate: false, mode: 'Pulse', ease: eases[0], duration: 3, depth: 55, ...presets[name].values })
const round = value => +value.toFixed(3)
const merge = (...inputs) => '<feMerge>' + inputs.map(input => `<feMergeNode in="${input}"/>`).join('') + '</feMerge>'

// A tiled alpha ramp lets a single animated threshold resize every dot together.
function dots(p, tween) {
  // Match whole pattern cycles at the edges so feTile repeats seamlessly.
  // WebKit stretches the SVG's default 300×150 viewport with percentage sizes.
  const radians = p.angle * Math.PI / 180
  const cycles = 512 / p.gap
  const u = Math.round(cycles * Math.cos(radians))
  const v = Math.round(cycles * Math.sin(radians))
  const gap = 512 / Math.hypot(u, v)
  const angle = Math.atan2(v, u) * 180 / Math.PI
  const tile = `<svg xmlns="http://www.w3.org/2000/svg" width="512" height="512">
    <radialGradient id="r"><stop stop-color="white"/><stop offset="1" stop-color="white" stop-opacity="0"/></radialGradient>
    <pattern id="dots" width="${gap}" height="${gap}" patternUnits="userSpaceOnUse" patternTransform="rotate(${angle})">
      <rect width="${gap}" height="${gap}" fill="url(#r)"/>
    </pattern>
    <rect width="100%" height="100%" fill="url(#dots)"/>
  </svg>`
  const diameter = Math.min(p.size, p.gap)
  const intercept = (diameter - p.gap + 1) / 2
  const pattern = `<feImage x="-50%" y="-50%" width="512" height="512" preserveAspectRatio="none" href="data:image/svg+xml,${encodeURIComponent(tile.replace(/>\s+</g, '><'))}"/>
    <feTile/>
    <feComponentTransfer>
      <feFuncA type="linear" slope="${p.gap / 2}" intercept="${intercept}">${tween('intercept', intercept, (1 - p.gap) / 2)}</feFuncA>
    </feComponentTransfer>
    <feComposite in2="SourceAlpha" operator="in" result="dots"/>
    <feFlood flood-color="${p.color}" flood-opacity="${p.opacity / 100}"/>
    <feComposite in2="dots" operator="in" result="print"/>`
  return p.layer === 'Element' ? pattern : `${pattern}
    <feOffset dx="${p.x}" dy="${p.y}" result="shadow"/>
    ${merge('shadow', 'SourceGraphic')}`
}

function primitives(name, p, tracks) {
  function tween(attr, high, floor = 0, target) {
    if (!p.animate) return ''
    const low = round(high + (floor - high) * p.depth / 100)
    if (tracks) {
      const selector = target || {
        Halftone:'feFuncA', Grain:'feFlood', Ripple:'feDisplacementMap',
        Outline:'feMorphology:nth-of-type(2)', Glow:'feGaussianBlur'
      }[name]
      tracks.push({selector, attr, high, low})
      return ''
    }
    // Keep editable keyframes in the advanced SVG draft.
    const pulse = p.mode === 'Pulse'
    const values = pulse ? [high, low, high] : p.mode === 'Grow' ? [low, high] : [high, low]
    return `<animate attributeName="${attr}" values="${values.join(';')}" dur="${p.duration}s" data-ease="${p.ease}" calcMode="linear" ${pulse ? 'repeatCount="indefinite"' : 'fill="freeze"'}/>`
  }
  const opacity = p.opacity / 100
  switch (name) {
    case 'Halftone': return dots(p, tween)
    case 'RGB Split': return ['left', 'right'].map((key, index) => {
      const dx = index ? p.x : -p.x
      const dy = index ? p.y : -p.y
      return `<feFlood flood-color="${p[key]}" flood-opacity="${opacity}"/>
    <feComposite in2="SourceAlpha" operator="in"/>
    <feOffset dx="${dx}" dy="${dy}" result="${key}">${tween('dx', dx, 0, '[result="' + key + '"]')}${tween('dy', dy, 0, '[result="' + key + '"]')}</feOffset>`
    }).join('\n    ') + '\n    ' + merge('left', 'right', 'SourceGraphic')
    case 'Grain': return `<feTurbulence type="fractalNoise" baseFrequency="${round(.65 / p.size)}" numOctaves="3" seed="${p.seed}"/>
    <feColorMatrix values="0 0 0 0 0  0 0 0 0 0  0 0 0 0 0  4 0 0 0 -1.6" result="noise"/>
    <feFlood flood-color="${p.color}" flood-opacity="${opacity}">${tween('flood-opacity', opacity)}</feFlood>
    <feComposite in2="noise" operator="in"/>
    <feComposite in2="SourceGraphic" operator="atop"/>`
    case 'Ripple': return `<feTurbulence type="fractalNoise" baseFrequency="${round(p.frequency / 2000)} ${round(p.frequency / 600)}" numOctaves="2" seed="${p.seed}" result="wave"/>
    <feDisplacementMap in="SourceGraphic" in2="wave" scale="${p.amount}" xChannelSelector="R" yChannelSelector="G">${tween('scale', p.amount)}</feDisplacementMap>`
    case 'Outline': return `<feMorphology in="SourceAlpha" operator="dilate" radius="${p.padding}" result="gap"/>
    <feMorphology in="SourceAlpha" operator="dilate" radius="${p.width + p.padding}">${tween('radius', p.width + p.padding, p.padding)}</feMorphology>
    <feComposite in2="gap" operator="out" result="stroke"/>
    <feFlood flood-color="${p.color}" flood-opacity="${opacity}"/>
    <feComposite in2="stroke" operator="in" result="line"/>
    ${merge('line', 'SourceGraphic')}`
    case 'Glow': return `<feMorphology in="SourceAlpha" operator="dilate" radius="${p.spread}"/>
    <feGaussianBlur stdDeviation="${p.blur}">${tween('stdDeviation', p.blur)}</feGaussianBlur>
    <feOffset dx="${p.x}" dy="${p.y}" result="blur"/>
    <feFlood flood-color="${p.color}" flood-opacity="${opacity}"/>
    <feComposite in2="blur" operator="in" result="light"/>
    ${merge('light', 'light', 'SourceGraphic')}`
  }
}

export function definition(name, p, id, tracks) {
  return `<svg xmlns="http://www.w3.org/2000/svg" width="0" height="0" style="position:absolute" aria-hidden="true">
  <filter id="${id}" x="-50%" y="-50%" width="200%" height="200%" color-interpolation-filters="sRGB">
    ${primitives(name, p, tracks)}
  </filter>
</svg>`
}

export function snippet(name, p, selector, target, libraries = true) {
  const rule = selector + target
  const id = 'fl-' + name.toLowerCase().replaceAll(' ', '-') + '-' + rule.replace(/[^\w-]+/g, '-').replace(/^-/, '')
  const tracks = []
  const svg = definition(name, p, id, tracks)
  return `<style>
  ${rule} {
    filter: url("#${id}");
  }
</style>
${svg}${animationCode(id, tracks, p, libraries)}`
}

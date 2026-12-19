import {definition} from './effects.js?v=1.3'
import {animateDraft, gsapURL} from './motion.js'

// Each starter can be appended to a chain. Omitted inputs default to the preceding result.
export const primitives = {
  feGaussianBlur: '<feGaussianBlur stdDeviation="3"/>',
  feDropShadow: '<feDropShadow dx="8" dy="10" stdDeviation="3" flood-color="#9067ff"/>',
  feOffset: '<feOffset dx="12" dy="8"/>',
  feMorphology: '<feMorphology operator="dilate" radius="2"/>',
  feColorMatrix: '<feColorMatrix type="hueRotate" values="90"/>',
  feComponentTransfer: `<feComponentTransfer>
      <feFuncR type="linear" slope="0.5"/>
      <feFuncG type="linear" slope="0.75"/>
      <feFuncB type="linear" slope="1"/>
    </feComponentTransfer>`,
  feComposite: '<feComposite in2="SourceAlpha" operator="in"/>',
  feBlend: '<feBlend in2="SourceGraphic" mode="multiply"/>',
  feFlood: '<feFlood flood-color="#926aff" flood-opacity="0.5"/>',
  feMerge: `<feMerge>
      <feMergeNode/>
      <feMergeNode in="SourceGraphic"/>
    </feMerge>`,
  feTurbulence: '<feTurbulence type="fractalNoise" baseFrequency=".04" numOctaves="3" result="noise"/>',
  feDisplacementMap: '<feDisplacementMap in="SourceGraphic" scale="25" xChannelSelector="R" yChannelSelector="G"/>',
  feImage: '<feImage width="24" height="24" href="data:image/svg+xml,%3Csvg xmlns=\'http://www.w3.org/2000/svg\' viewBox=\'0 0 24 24\'%3E%3Ccircle cx=\'12\' cy=\'12\' r=\'9\' fill=\'violet\'/%3E%3C/svg%3E"/>',
  feTile: '<feTile/>',
  feConvolveMatrix: '<feConvolveMatrix order="3" kernelMatrix="0 -1 0 -1 5 -1 0 -1 0" preserveAlpha="true"/>',
  feDiffuseLighting: `<feDiffuseLighting surfaceScale="4" lighting-color="#c1a8ff">
      <feDistantLight azimuth="45" elevation="55"/>
    </feDiffuseLighting>`,
  feSpecularLighting: `<feSpecularLighting surfaceScale="6" specularExponent="12" lighting-color="white">
      <fePointLight x="120" y="80" z="200"/>
    </feSpecularLighting>`,
  'Animated blur': `<feGaussianBlur stdDeviation="0">
      <animate attributeName="stdDeviation" values="0;6;0" dur="3s" repeatCount="indefinite"/>
    </feGaussianBlur>`
}

// Only format the generated markup. Leave handwritten code and whitespace intact.
function formatGenerated(xml) {
  let depth = 0
  const lines = []
  for (const tag of xml.match(/<[^>]+>/g)) {
    const closing = tag.startsWith('</')
    if (closing) depth--
    const indent = '  '.repeat(depth)
    let line = indent
    for (const part of tag.match(/(?:[^\s"]|"[^"]*")+/g)) {
      if (line.trim() && line.length + part.length >= 57) {
        lines.push(line)
        line = indent + '  '
      }
      line += (line.trim() ? ' ' : '') + part
    }
    lines.push(line)
    if (!closing && !tag.endsWith('/>')) depth++
  }
  return lines.join('\n')
}

export function start(name, params, blank = false) {
  const id = 'fl-' + (blank ? 'custom' : name.toLowerCase().replaceAll(' ', '-'))
  let svg = blank ? `<svg xmlns="http://www.w3.org/2000/svg" width="0" height="0" style="position:absolute">
  <filter id="${id}" x="-50%" y="-50%" width="200%" height="200%">
    <feOffset dx="0" dy="0"/>
  </filter>
</svg>` : definition(name, params, id)
  let tile = ''
  svg = svg.replace(/href="data:image\/svg\+xml,([^"]+)"/, (_, uri) => {
    tile = formatGenerated(decodeURIComponent(uri))
    return 'href="tile.svg"'
  })
  const css = `.filtered {
  filter: url("#${id}");
}`
  const html = `<div class="filtered" style="font: bold 12vw/1.2 sans-serif">
  Hello!
</div>`
  return {svg: formatGenerated(svg), css, html, tile}
}

export function resolveTile({svg, tile}) {
  return svg.replace(/href\s*=\s*(["'])tile\.svg\1/g, () =>
    'href="data:image/svg+xml,' + encodeURIComponent(tile) + '"')
}
export function exportSource(source, includeMarkup, libraries = true) {
  const animated = /<animate\s/.test(source.svg)
  const lib = animated && libraries ? `<script src="${gsapURL}"></script>\n` : ''
  const motion = animated ? `\n<script>\n(${animateDraft})(document.currentScript.previousElementSibling, gsap, matchMedia('(prefers-reduced-motion: reduce)').matches);\n</script>` : ''
  return lib + `<style>\n${source.css}\n</style>\n${resolveTile(source)}` + motion +
    (includeMarkup ? '\n' + source.html : '')
}

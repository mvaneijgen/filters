import {parse} from './assets/editor.min.js?v=1.2'
import {eases} from './motion.js'

const enums = {
  'data-ease': eases.join(' '),
  'color-interpolation-filters': 'sRGB linearRGB auto',
  filterUnits: 'objectBoundingBox userSpaceOnUse',
  primitiveUnits: 'userSpaceOnUse objectBoundingBox',
  patternUnits: 'objectBoundingBox userSpaceOnUse',
  patternContentUnits: 'userSpaceOnUse objectBoundingBox',
  gradientUnits: 'objectBoundingBox userSpaceOnUse',
  spreadMethod: 'pad reflect repeat',
  mode: 'normal multiply screen darken lighten overlay color-dodge color-burn hard-light soft-light difference exclusion hue saturation color luminosity',
  edgeMode: 'duplicate wrap none',
  stitchTiles: 'noStitch stitch',
  xChannelSelector: 'R G B A',
  yChannelSelector: 'R G B A',
  preserveAlpha: 'true false',
  'fill-rule': 'nonzero evenodd',
  'stroke-linecap': 'butt round square',
  'stroke-linejoin': 'miter round bevel',
  'aria-hidden': 'true false',
  calcMode: 'discrete linear paced spline',
  additive: 'replace sum',
  accumulate: 'none sum',
  restart: 'always whenNotActive never',
  'animation-direction': 'normal reverse alternate alternate-reverse',
  'animation-play-state': 'running paused',
  'animation-timing-function': 'ease linear ease-in ease-out ease-in-out step-start step-end',
  'animation-fill-mode': 'none forwards backwards both',
  'mix-blend-mode': 'normal multiply screen overlay darken lighten difference exclusion',
  display: 'block inline inline-block flex inline-flex grid inline-grid none contents',
  position: 'static relative absolute fixed sticky',
  'text-align': 'start center end left right justify',
  overflow: 'visible hidden auto clip scroll',
  'object-fit': 'contain cover fill none scale-down'
}
const specific = {
  'feColorMatrix.type': 'matrix saturate hueRotate luminanceToAlpha',
  'feTurbulence.type': 'turbulence fractalNoise',
  'feMorphology.operator': 'erode dilate',
  'feComposite.operator': 'over in out atop xor arithmetic lighter',
  'animate.fill': 'remove freeze',
  'animateTransform.type': 'translate scale rotate skewX skewY'
}
export function choices(tag, key, inputs) {
  if (key === 'in' || key === 'in2') return inputs
  if (/^feFunc[RGBA]$/.test(tag) && key === 'type') return ['identity','table','discrete','linear','gamma']
  if (key === 'preserveAspectRatio') {
    const alignments = ['xMin','xMid','xMax'].flatMap(x => ['YMin','YMid','YMax'].map(y => x + y))
    return ['none', ...alignments.flatMap(a => [a + ' meet', a + ' slice'])]
  }
  const options = specific[tag + '.' + key] || (Object.hasOwn(enums, key) && enums[key])
  return options ? options.split(' ') : []
}

// Values for adding optional attributes, including those omitted by SVG defaults.
const optional = {
  filter: {filterUnits:'objectBoundingBox', primitiveUnits:'userSpaceOnUse', 'color-interpolation-filters':'linearRGB'},
  feGaussianBlur: {stdDeviation:'2', edgeMode:'duplicate'},
  feDropShadow: {dx:'2', dy:'2', stdDeviation:'2', 'flood-color':'#000000', 'flood-opacity':'1'},
  feBlend: {in2:'SourceGraphic', mode:'normal'},
  feColorMatrix: {type:'matrix', values:'1 0 0 0 0  0 1 0 0 0  0 0 1 0 0  0 0 0 1 0'},
  feComposite: {in2:'SourceGraphic', operator:'over', k1:'0', k2:'0', k3:'0', k4:'0'},
  feConvolveMatrix: {order:'3', kernelMatrix:'0 0 0 0 1 0 0 0 0', divisor:'1', bias:'0', targetX:'1', targetY:'1', edgeMode:'duplicate', kernelUnitLength:'1', preserveAlpha:'false'},
  feDiffuseLighting: {surfaceScale:'1', diffuseConstant:'1', kernelUnitLength:'1', 'lighting-color':'#ffffff'},
  feDisplacementMap: {in2:'SourceGraphic', scale:'0', xChannelSelector:'A', yChannelSelector:'A'},
  feFlood: {'flood-color':'#000000', 'flood-opacity':'1'},
  feMergeNode: {in:'SourceGraphic'},
  feMorphology: {operator:'erode', radius:'1'},
  feOffset: {dx:'0', dy:'0'},
  feSpecularLighting: {surfaceScale:'1', specularConstant:'1', specularExponent:'1', kernelUnitLength:'1', 'lighting-color':'#ffffff'},
  feTurbulence: {type:'turbulence', baseFrequency:'0.03', numOctaves:'1', seed:'0', stitchTiles:'noStitch'},
  animate: {begin:'0s', dur:'2s', repeatCount:'indefinite', from:'0', to:'1', values:'0;1', fill:'freeze', calcMode:'linear'}
}
export function additions(tag) {
  if (/^feFunc[RGBA]$/.test(tag)) return {type:'linear', slope:'1', intercept:'0', amplitude:'1', exponent:'1', offset:'0', tableValues:'0 1'}
  const attrs = Object.hasOwn(optional, tag) ? {...optional[tag]} : {}
  if (/^fe/.test(tag) && !/(Light|Node)$/.test(tag)) {
    if (!['feFlood','feImage','feMerge','feTurbulence'].includes(tag)) attrs.in = 'SourceGraphic'
    Object.assign(attrs, {result:'step', x:'0%', y:'0%', width:'100%', height:'100%', 'color-interpolation-filters':'sRGB'})
  }
  return attrs
}

// Use the editor's syntax tree for exact source offsets. A change replaces only
// the selected value, preserving comments, other tags, quote style and layout.
export function groups(file, source) {
  const tree = parse(file, source)
  const list = []
  let inputs = ['SourceGraphic','SourceAlpha','BackgroundImage','BackgroundAlpha','FillPaint','StrokePaint']
  const read = node => source.slice(node.from, node.to)
  tree.iterate({enter(ref) {
    if (ref.type.isError) return
    const node = ref.node
    if (file === 'css' && ref.name === 'Block') {
      const tag = source.slice(node.parent.from, node.from).trim()
      const fields = []
      for (const prop of node.getChildren('Declaration')) {
        const colon = prop.getChild(':')
        if (!colon) continue
        let from = colon.to
        while (from < prop.to && /\s/.test(source[from])) from++
        fields.push({key: read(prop.firstChild), from, to: prop.to, value: source.slice(from, prop.to)})
      }
      if (fields.length) list.push({tag, fields})
    }
    if (!['OpenTag','SelfClosingTag'].includes(ref.name)) return
    const tagName = node.getChild('TagName')
    if (!tagName) return
    const tag = read(tagName)
    if (tag === 'filter') inputs = inputs.slice(0, 6)
    const fields = []
    for (const attr of node.getChildren('Attribute')) {
      const name = attr.getChild('AttributeName')
      const val = attr.getChild('AttributeValue') || attr.getChild('UnquotedAttributeValue')
      if (!name || !val) continue
      const quote = /^['"]/.test(read(val)) ? source[val.from] : ''
      const from = val.from + quote.length, to = val.to - quote.length
      if (to < from) continue
      fields.push({key:read(name), from, to, value:source.slice(from, to), quote, start:attr.from, end:attr.to})
    }
    const add = file === 'svg' || file === 'tile' ? additions(tag) : {}
    for (const field of fields) delete add[field.key]
    const insertAt = node.lastChild.from
    if (fields.length || Object.keys(add).length) list.push({tag, fields, inputs, add, insertAt})
    const result = fields.find(f => f.key === 'result')?.value
    if (result) inputs = [...inputs, result]
  }})
  return list
}

const number = /(?<![\w#.-])[-+]?(?:\d*\.\d+|\d+\.?\d*)(?:[eE][+-]?\d+)?(rem|em|px|%|vw|vh|vmin|vmax|deg|rad|turn|ms|s|cm|mm|in|pt|pc|ex|ch)?(?![\w.-])/g
export function numbers(key, value) {
  if (/^(id|class|in2?|result|href|xlink:href|src|xmlns.*|attributeName|d|name|aria-.*)$/.test(key) ||
    /url\(|data:|^#|^var\(/.test(value)) return []
  return [...value.matchAll(number)].map(match => {
    const unit = match[1] || ''
    const numeric = match[0].slice(0, match[0].length - unit.length)
    return {start:match.index, end:match.index + numeric.length, value:numeric, unit}
  })
}

export function limits(key, {value, unit}, tag) {
  let min = -100, max = 100, step = 1
  if (/opacity$|^key(Times|Splines)$/.test(key) && unit !== '%') [min,max,step] = [0,1,.01]
  else if (key === 'baseFrequency') [min,max,step] = [0,1,.001]
  else if (/^(numOctaves|order)$/.test(key)) [min,max] = [1,10]
  else if (/^(width|height|r|rx|ry|radius|stdDeviation|font-size)$/.test(key)) [min,max,step] = [0,unit === '%' ? 300 : 100,.1]
  else if (unit === 's') [min,max,step] = [0,12,.05]
  else if (unit === 'ms') [min,max,step] = [0,5000,10]
  else if (unit === 'deg' || /rotate|azimuth|elevation/i.test(key)) [min,max] = [-360,360]
  else if (/^k\d$|slope|intercept|exponent|amplitude|bias|divisor|kernelMatrix|tableValues|offset/i.test(key) ||
      (key === 'values' && tag === 'feColorMatrix')) [min,max,step] = [-5,5,.01]
  else if (unit === '%') [min,max] = [-200,200]
  else if (Math.abs(+value) < 10) [min,max,step] = [-10,10,.05]
  const decimals = value.split('.')[1]?.length || 0
  if (decimals) step = Math.min(step, 10 ** -Math.min(decimals, 4))
  return {min: Math.min(min, Math.floor(+value)), max: Math.max(max, Math.ceil(+value)), step}
}

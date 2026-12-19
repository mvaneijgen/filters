import { presets, initial, motionControls, definition, snippet } from './effects.js'
import { icon } from './icons.js'

const $ = selector => document.querySelector(selector)
const all = selector => [...document.querySelectorAll(selector)]
const names = Object.keys(presets)
const backgrounds = ['#EFECFA', '#FFFFFF', '#FBE6CD', '#22212C']
const prefersStill = matchMedia('(prefers-reduced-motion: reduce)').matches
const effects = Object.fromEntries(names.map(name => [name, initial(name)]))
if (prefersStill) effects.Halftone.animate = false
let state = {
  name: names[0], effects, sample: 'text', words: 'Groovy', typeface: 'display',
  stars: true, image: 'assets/peak.jpg', shape: 0, background: backgrounds[0]
}
const settings = () => state.effects[state.name]
const past = [], future = []
let zoom = 100
let bypass = false
let revision = 0
let toastTimeout
let fields = []

function toast(message) {
  $('#toast').textContent = message
  clearTimeout(toastTimeout)
  toastTimeout = setTimeout(() => { $('#toast').textContent = '' }, 2000)
}
function remember() {
  past.push(structuredClone(state))
  if (past.length > 80) past.shift()
  future.length = 0
  historyButtons()
}
function restore(from, to) {
  if (!from.length) return
  to.push(state)
  state = from.pop()
  render()
}
function historyButtons() {
  $('#undo').disabled = !past.length
  $('#redo').disabled = !future.length
}
function pressed(element, active) {
  element.setAttribute('aria-pressed', active)
}
function tool(button, glyph, label) {
  button.innerHTML = icon(glyph)
  button.title = label
  button.setAttribute('aria-label', label)
}

all('[data-icon]').forEach(button => button.insertAdjacentHTML('afterbegin', icon(button.dataset.icon)))
$('#presets').innerHTML = names.map((name, i) => {
  const params = { ...initial(name), animate: false, ...[
    {size: 2.7, gap: 4, x: 4, y: 7}, {x: 4, y: 1}, {size: .8, opacity: 85},
    {amount: 17, frequency: 29}, {width: 2, padding: 2}, {blur: 5, spread: 1}
  ][i] }
  $('#thumb-defs').insertAdjacentHTML('beforeend', definition(name, params, 'preview-' + i))
  return `<button class="preset" data-name="${name}">
    <span class="thumb" aria-hidden="true" style="background:${presets[name].background};color:${name === 'Glow' ? 'white' : '#1a1822'}"><span style="filter:url(#preview-${i})">Aa</span>${icon('check')}</span>
    ${name}</button>`
}).join('')
$('#swatches').innerHTML = backgrounds.map((c, i) =>
  `<button style="background:${c}" data-bg="${c}" aria-label="${['Lavender', 'White', 'Peach', 'Charcoal'][i]} background"></button>`
).join('')

function paintBackground() {
  const color = state.background
  const [r, g, b] = color.slice(1).match(/../g).map(c => parseInt(c, 16))
  const dark = .299 * r + .587 * g + .114 * b < 140
  $('#canvas').style.setProperty('--bg', color)
  $('#canvas').style.setProperty('--grid', dark ? '#ffffff21' : '#42346c1d')
  $('#canvas').style.setProperty('--foreground', dark ? 'white' : '#191820')
  all('[data-bg]').forEach(button => pressed(button, button.dataset.bg === color))
  $('#custom').value = color
  $('.rainbow').classList.toggle('selected', !backgrounds.includes(color))
}

function burst(points, radius) {
  const coords = Array.from({length: points * 2}, (_, i) => {
    const angle = i * Math.PI / points
    const r = i % 2 ? radius : 49
    return `${50 + r * Math.cos(angle)},${50 + r * Math.sin(angle)}`
  })
  return `<svg viewBox="0 0 100 100" class="shape" fill="currentColor"><polygon points="${coords.join(' ')}"/></svg>`
}
const shapes = [burst(14, 33), burst(5, 23), '<svg class="shape" viewBox="0 0 100 100"><circle cx="50" cy="50" r="48" fill="currentColor"/></svg>']
const star = place => `<svg class="star ${place}" viewBox="0 0 60 72" fill="currentColor" aria-hidden="true">
  <path d="M29 2Q30-2 31 2C34 24 40 31 58 35Q62 36 58 37C40 41 34 48 31 70Q30 74 29 70C26 48 20 41 2 37Q-2 36 2 35C20 31 26 24 29 2"/></svg>`
function fit() {
  const word = $('.word')
  if (!word) return
  word.style.removeProperty('font-size')
  const ratio = $('#viewport').clientWidth * .72 / word.offsetWidth
  if (ratio < 1) word.style.fontSize = parseFloat(getComputedStyle(word).fontSize) * ratio + 'px'
}
function subject() {
  const element = $('#subject')
  const edit = $('#edit')
  edit.hidden = false
  element.innerHTML = ''
  if (state.sample === 'text') {
    const word = document.createElement('div')
    word.className = 'word ' + state.typeface
    word.textContent = state.words
    if (state.stars) word.insertAdjacentHTML('beforeend', star('first') + star('second'))
    element.append(word)
    fit()
    edit.innerHTML = icon('edit') + 'Edit text'
  } else if (state.sample === 'image') {
    const photo = new Image()
    photo.alt = 'Filter sample'
    photo.className = 'photo'
    photo.src = state.image
    element.append(photo)
    edit.innerHTML = icon('upload') + 'Upload'
  } else if (state.sample === 'shape') {
    element.innerHTML = shapes[state.shape]
    edit.innerHTML = icon('shapes') + 'Change'
  } else {
    element.innerHTML = `<section class="demo"><div><small>STUDIO NOTES / 01</small><h3>Good<br>vibrations</h3></div>${shapes[0]}</section>`
    edit.hidden = true
  }
  all('[data-sample]').forEach(button => pressed(button, button.dataset.sample === state.sample))
}
new ResizeObserver(fit).observe($('#viewport'))
document.fonts.ready.then(fit)

function preview() {
  // WebKit can keep an old filter alive if its replacement reuses the same ID.
  const id = 'live-' + ++revision
  $('#definitions').innerHTML = definition(state.name, settings(), id)
  const svg = $('#definitions svg')
  svg.setCurrentTime(0)
  $('#subject').style.filter = bypass ? 'none' : 'url(#' + id + ')'
  tool($('#compare'), bypass ? 'hidden' : 'eye', bypass ? 'Show effect' : 'Hide effect')
  pressed($('#compare'), bypass)
  if ($('#replay')) tool($('#replay'), 'reset', 'Replay animation')
}

function field(config) {
  const {key, label, min, max, step, unit, options, type} = config
  const val = settings()[key]
  let control
  if (options) {
    control = `<select id="${key}">${options.map(o => `<option ${o === val ? 'selected' : ''}>${o}</option>`).join('')}</select>`
  } else if (type === 'color') {
    control = `<div class="color-field"><label class="chip" style="background:${val}"><input type="color" id="${key}" value="${val}" aria-label="${label}"></label>
      <input id="${key}-hex" value="${val}" aria-label="${label} hex" maxlength="7" spellcheck="false"></div>`
  } else {
    const limits = `min="${min}" max="${max}" step="${step}"`
    control = `<input type="range" id="${key}" ${limits} value="${val}">
      <label class="value"><input type="number" id="${key}-number" aria-label="${label} value" ${limits} value="${val}"><span>${unit}</span></label>`
  }
  return `<div class="field"><label for="${key}">${label}</label>${control}</div>`
}

function controls() {
  const p = settings()
  const layer = {key: 'layer', label: 'Apply to', options: ['Shadow', 'Element']}
  const groups = Object.entries(presets[state.name].groups).map(([name, list]) => {
    if (name === 'Shadow' && p.layer === 'Element') return ['Ink', list.slice(0, 2)]
    return [name, list]
  })
  fields = [...(p.layer ? [layer] : []), ...groups.flatMap(([,list]) => list), ...(p.animate ? motionControls : [])]
  $('#effect-name').textContent = state.name
  $('#controls').innerHTML = (p.layer ? field(layer) : '') +
    groups.map(([name, list]) => `<section class="group">
      <div class="group-title"><h3>${name}</h3></div>${list.map(field).join('')}</section>`).join('') +
    `<section class="group"><div class="group-title"><h3><label for="animate">Animation</label></h3>
      <div class="motion">${p.animate ? '<button id="replay" aria-label="Replay animation"></button>' : ''}
      <input type="checkbox" role="switch" id="animate" ${p.animate ? 'checked' : ''}></div></div>
      ${p.animate ? motionControls.map(field).join('') : ''}</section>`

  $('#animate').onchange = e => {
    remember()
    p.animate = e.target.checked
    controls()
    preview()
    $('#animate').focus({preventScroll: true})
  }
  if ($('#replay')) $('#replay').onclick = preview
  const syncFields = {}
  fields.forEach(({ key, options, type }) => {
    const input = $('#' + key)
    if (options) {
      input.onchange = () => {
        remember()
        p[key] = input.value
        if (key === 'layer') controls()
        preview()
      }
      return
    }
    const color = type === 'color'
    const text = $('#' + key + (color ? '-hex' : '-number'))
    function sync() {
      input.value = p[key]
      if (color) input.parentElement.style.background = input.value
      else input.style.setProperty('--progress', (input.value - input.min) / (input.max - input.min) * 100 + '%')
      text.value = input.value
    }
    syncFields[key] = sync
    let editing = false
    input.oninput = () => {
      if (!editing) remember()
      editing = true
      p[key] = color ? input.value : input.valueAsNumber
      if (p.layer && p.size > p.gap) {
        if (key === 'gap') {
          p.size = p.gap
          syncFields.size()
        } else {
          p.gap = Math.ceil(p.size)
          syncFields.gap()
        }
      }
      sync()
      preview()
    }
    input.onchange = () => { editing = false }
    text.onchange = () => {
      if (color && !/^#?[\da-f]{6}$/i.test(text.value)) return sync()
      if (!text.value) return sync()
      input.value = color ? '#' + text.value.replace('#', '') : text.value
      input.oninput()
      input.onchange()
    }
    text.onkeydown = e => { if (e.key === 'Enter') text.blur() }
    sync()
  })
}

function render() {
  bypass = false
  historyButtons()
  paintBackground()
  subject()
  all('.preset').forEach(button => pressed(button, button.dataset.name === state.name))
  controls()
  preview()
}
all('[data-sample]').forEach(button => button.onclick = () => {
  if (state.sample === button.dataset.sample) return
  remember()
  state.sample = button.dataset.sample
  subject()
})
all('.preset').forEach(button => button.onclick = () => {
  if (state.name !== button.dataset.name) remember()
  state.name = button.dataset.name
  render()
})
all('[data-bg]').forEach(button => button.onclick = () => {
  remember()
  state.background = button.dataset.bg
  paintBackground()
})
$('#custom').onclick = remember
$('#custom').oninput = e => {
  state.background = e.target.value.toUpperCase()
  paintBackground()
}
$('#compare').onclick = () => { bypass = !bypass; preview() }
$('#expand').onclick = () => {
  const full = $('#canvas').classList.toggle('expanded')
  tool($('#expand'), full ? 'shrink' : 'expand', full ? 'Exit expanded view' : 'Expand preview')
  document.body.style.overflow = full ? 'hidden' : ''
  $('aside').inert = $('#library').inert = $('header').inert = full
}
const zoomButtons = all('#zoom button')
zoomButtons.forEach((button, i) => button.onclick = () => {
  zoom = i === 1 ? 100 : zoom + (i - 1) * 25
  zoomButtons[0].disabled = zoom === 25
  zoomButtons[2].disabled = zoom === 300
  $('#percent').textContent = zoom + '%'
  $('#scale').style.setProperty('--zoom', zoom / 100)
})
$('#undo').onclick = () => restore(past, future)
$('#redo').onclick = () => restore(future, past)
document.addEventListener('keydown', e => {
  if ($('dialog[open]') || e.target.matches('input,select')) return
  if (e.key === 'Escape' && $('.expanded')) $('#expand').click()
  if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'z') {
    e.preventDefault()
    $(e.shiftKey ? '#redo' : '#undo').click()
  }
})
$('#reset').onclick = () => {
  remember()
  state.effects[state.name] = initial(state.name)
  if (prefersStill) settings().animate = false
  render()
}
$('#shuffle').onclick = () => {
  remember()
  const pick = arr => arr[Math.floor(Math.random() * arr.length)]
  state.name = pick(names.filter(n => n !== state.name))
  const p = settings()
  for (const {key, type} of Object.values(presets[state.name].groups).flat()) {
    if (type === 'color') p[key] = pick(['#ee3666','#008d82','#fc8720','#6540e9','#2e77ff','#d341bc'])
    else if (key === 'x' || key === 'y') p[key] = Math.floor(Math.random() * 46) - 18
    else if (key !== 'opacity') p[key] = Math.max(1, Math.round(presets[state.name].values[key] * (.6 + Math.random())))
  }
  if (p.layer) p.gap = Math.max(p.gap, p.size + 2)
  render()
}
$('#edit').onclick = () => {
  if (state.sample === 'image') return $('#upload').click()
  if (state.sample === 'shape') {
    remember()
    state.shape = (state.shape + 1) % shapes.length
    return subject()
  }
  $('#words').value = state.words
  $('#typeface').value = state.typeface
  $('#sparkles').checked = state.stars
  $('#editor').showModal()
  $('#words').select()
}
$('#subject').ondblclick = () => { if (!$('#edit').hidden) $('#edit').click() }
$('#text-form').onsubmit = e => {
  if (!$('#words').value.trim()) return e.preventDefault()
  remember()
  state.words = $('#words').value.trim()
  state.typeface = $('#typeface').value
  state.stars = $('#sparkles').checked
  subject()
}
async function loadImage(file) {
  if (!file) return
  const image = new Image()
  image.src = URL.createObjectURL(file)
  try {
    await image.decode()
  } catch {
    URL.revokeObjectURL(image.src)
    return toast('Choose a supported image file.')
  }
  remember()
  state.image = image.src
  state.sample = 'image'
  subject()
}
$('#upload').onchange = e => {
  loadImage(e.target.files[0])
  e.target.value = ''
}
$('#canvas').ondragover = e => e.preventDefault()
$('#canvas').ondrop = e => {
  e.preventDefault()
  loadImage(e.dataTransfer.files[0])
}

function code() {
  const selector = $('#selector').value.trim()
  const target = $('#target').value
  const valid = selector && !/[{}<>;,]/.test(selector) && CSS.supports('selector(' + selector + target + ')')
  $('#copy').disabled = !valid
  $('#instructions').textContent = valid
    ? 'Paste once in your HTML, outside the filtered element. ' + (target
      ? 'The pseudo-element needs existing CSS content and dimensions. Use a wrapper for images.'
      : 'The filter follows the visible pixels of the selected element.')
    : 'Enter a single valid CSS selector.'
  $('code').textContent = valid ? snippet(state.name, settings(), selector, target) : ''
  $('#copy').innerHTML = icon('copy') + 'Copy code'
}
$('#export').onclick = () => { code(); $('#code-dialog').showModal() }
$('#selector').oninput = $('#target').onchange = code
$('#copy').onclick = async () => {
  try {
    await navigator.clipboard.writeText($('code').textContent)
    $('#copy').innerHTML = icon('check') + 'Copied!'
  } catch {
    getSelection().selectAllChildren($('code'))
    $('#copy').textContent = 'Code selected. Press Ctrl/Cmd+C'
  }
}
all('.close').forEach(button => button.onclick = () => button.closest('dialog').close())
all('dialog').forEach(dialog => dialog.onclick = e => {
  if (e.target === dialog) {
    const rect = dialog.getBoundingClientRect()
    if (e.clientX < rect.left || e.clientX > rect.right || e.clientY < rect.top || e.clientY > rect.bottom) dialog.close()
  }
})
render()

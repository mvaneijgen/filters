import {editor} from './assets/editor.min.js?v=1.2'
import {inspector} from './values.js?v=1.3'
import {start, primitives, resolveTile, exportSource} from './source.js?v=1.3'
import {animateDraft} from './motion.js'

const $ = selector => document.querySelector(selector)
const help = {
  svg: 'Add a primitive to the end of the filter. Use in and result to connect steps.',
  tile: 'This SVG supplies the dot pattern. The editor embeds tile.svg automatically on export.',
  css: 'Style .filtered or target your own HTML. Use :hover, pseudo-elements and keyframes here.',
  html: 'Write custom preview markup. Apply class="filtered" to any element. Scripts and network access are disabled.'
}
const parser = new DOMParser()
function validateXML(source, name) {
  if (/<!DOCTYPE/i.test(source)) return name + ' · Remove the document type.'
  const doc = parser.parseFromString(source, 'image/svg+xml')
  const error = doc.querySelector('parsererror')
  if (error) {
    const line = error.textContent.match(/line\s*\d+/i)?.[0]
    return name + (line ? ' · ' + line : '') + ' · Check tags and attribute quotes.'
  }
  if (doc.documentElement.localName !== 'svg') return name + ' · Wrap the code in <svg>…</svg>.'
}
const dataURL = async url => {
  const blob = await (await fetch(url)).blob()
  return new Promise((resolve, reject) => {
    const reader = new FileReader()
    reader.onload = () => resolve(reader.result)
    reader.onerror = reject
    reader.readAsDataURL(blob)
  })
}
async function baseStyles() {
  const [css, display, sans] = await Promise.all([
    fetch('samples.css').then(r => r.text()), dataURL('assets/shrikhand.woff2'), dataURL('assets/sans.woff2')
  ])
  return `@font-face{font-family:Shrikhand;src:url(${display})}
    @font-face{font-family:Manrope;src:url(${sans});font-weight:200 800}
    *{box-sizing:border-box}body,h3{margin:0}
    body{height:100vh;display:grid;place-items:center;overflow:hidden;font:500 14px/1.5 Manrope,sans-serif}
    ${css}`
}

export async function makeStudio({historyButtons, toast}) {
  const base = await baseStyles()
  const drafts = new Map()
  const stage = $('#stage')
  const feedback = $('#feedback')
  let name, params, draft, file = 'svg', custom = false
  let timer, revision = 0, imageURL, imageData, trial, revealLast = false
  let visual = true, animation
  const cm = editor($('#source'), value => {
    trial = null
    draft[file] = value
    if (visual) values.show(name + file, file, value, revealLast)
    save()
    historyButtons()
    clearTimeout(timer)
    feedback.textContent = 'Updating…'
    timer = setTimeout(draw, visual ? 0 : 180)
  })
  const values = inspector($('#values'), cm, content => {
    trial = content == null ? null : {...draft, [file]:content}
    if (!timer) timer = setTimeout(draw, 40)
  })

  function view(showValues) {
    visual = showValues
    trial = null
    $('#values').hidden = !visual
    $('#source').hidden = visual
    $('#values-view').setAttribute('aria-pressed', visual)
    $('#code-view').setAttribute('aria-pressed', !visual)
    $('#file-help').textContent = visual
      ? 'Drag a dotted label or use its slider. Type a number for an exact value. Switch to Code for the full source.'
      : help[file]
    if (visual) values.show(name + file, file, draft[file])
    else cm.refresh()
  }
  $('#values-view').onclick = () => view(true)
  $('#code-view').onclick = () => view(false)

  function save() {
    drafts.set(name, draft)
    try { localStorage.setItem('fl-source-' + name, JSON.stringify(draft)) }
    catch { toast('Draft kept for this session only.') }
  }
  function load() {
    if (drafts.has(name)) return drafts.get(name)
    try {
      const saved = JSON.parse(localStorage.getItem('fl-source-' + name))
      if (saved && Object.keys(help).every(key => typeof saved[key] === 'string')) return saved
    } catch { /* Storage is optional. */ }
    return start(name, params)
  }
  function open(next) {
    file = next
    if (next === 'html') custom = true
    cm.open(name + '-' + next, next, draft[next])
    for (const button of document.querySelectorAll('[data-file]')) {
      button.setAttribute('aria-pressed', button.dataset.file === next)
    }
    view(visual)
    historyButtons()
  }
  function show(effect, values) {
    params = values
    if (effect === name) return
    name = effect
    draft = load()
    $('#draft-name').textContent = name
    $('[data-file="tile"]').hidden = !draft.tile && !draft.svg.includes('tile.svg')
    open('svg')
  }
  function replace(blank) {
    if (drafts.has(name) || JSON.stringify(draft) !== JSON.stringify(start(name, params))) {
      if (!confirm('Replace the saved ' + name + ' code with ' + (blank ? 'an empty filter?' : 'the current slider settings?'))) return
    }
    draft = start(name, params, blank)
    save()
    $('[data-file="tile"]').hidden = !draft.tile
    open('svg')
    draw()
  }
  function validate(draft) {
    if (/<\s*\/\s*style/i.test(draft.css)) return 'CSS · Enter CSS rules without style tags.'
    const cssError = cm.cssError(draft.css)
    if (cssError) return 'CSS · Check line ' + cssError
    const xmlError = (draft.svg.trim() && validateXML(draft.svg, 'SVG')) ||
      (draft.svg.includes('tile.svg') && validateXML(draft.tile, 'Tile'))
    if (xmlError) return xmlError
    const ids = [...draft.css.matchAll(/url\(\s*["']?#([^"')\s]+)/g)].map(m => m[1])
    const svg = parser.parseFromString(draft.svg || '<svg/>', 'image/svg+xml')
    const missing = ids.find(id => !svg.getElementById(id) && !(custom && draft.html.includes(id)))
    if (missing) return 'CSS · Missing SVG id “' + missing + '”'
  }
  function status(message, error = false) {
    feedback.textContent = message
    feedback.classList.toggle('error', error)
  }
  async function draw() {
    clearTimeout(timer)
    timer = null
    const current = ++revision
    if (stage.hidden || !name) return
    syncSample()
    const active = trial || draft
    const issue = validate(active)
    if (issue) {
      status(issue + (stage.childElementCount ? ' · Showing last preview' : ''), true)
      return
    }
    let html = active.html
    if (!custom) {
      const sample = $('#subject').cloneNode(true)
      sample.className = 'filtered'
      sample.removeAttribute('style')
      sample.querySelector('.word')?.removeAttribute('style')
      const img = sample.querySelector('img')
      if (img) {
        if (imageURL !== img.src) {
          imageURL = img.src
          imageData = dataURL(img.src)
        }
        try { img.src = await imageData }
        catch { status('Could not load preview image.', true); return }
        if (current !== revision) return
      }
      html = sample.outerHTML
    }
    const ink = getComputedStyle($('#canvas')).color
    const bypass = $('#compare').getAttribute('aria-pressed') === 'true'
    const frame = document.createElement('iframe')
    frame.title = 'Advanced preview'
    // The parent needs DOM access to tween SVG attributes. Frame scripts
    // remain forbidden by both sandbox and CSP.
    frame.setAttribute('sandbox', 'allow-same-origin')
    frame.referrerPolicy = 'no-referrer'
    // Keep user code out of the editor document. Only inline styles and embedded
    // images/fonts can load. No scripts or network requests.
    const policy = "default-src 'none'; img-src data:; font-src data:; style-src 'unsafe-inline'; base-uri 'none'; form-action 'none'"
    frame.srcdoc = `<!doctype html><meta charset="utf-8"><meta name="color-scheme" content="light dark"><meta http-equiv="Content-Security-Policy" content="${policy}">
      <style>${base}body{color:${ink}}\n${active.css}
      ${bypass ? '*,*::before,*::after{filter:none!important}' : ''}</style>
      <body>${resolveTile(active)}${html}</body>`
    frame.style.visibility = 'hidden'
    frame.onload = () => {
      if (current !== revision) { frame.remove(); return }
      animation?.kill()
      if (frame.contentDocument) animation = animateDraft(frame.contentDocument, gsap, matchMedia('(prefers-reduced-motion: reduce)').matches)
      for (const old of stage.querySelectorAll('iframe')) if (old !== frame) old.remove()
      frame.style.visibility = ''
      status(bypass ? 'Effect hidden' : 'Live preview' + (custom ? ' · Custom HTML' : ''))
    }
    stage.append(frame)
  }

  $('#primitive').add(new Option('+ Add SVG primitive', ''))
  for (const label of Object.keys(primitives)) $('#primitive').add(new Option(label, label))
  $('#primitive').onchange = e => {
    const addition = primitives[e.target.value]
    e.target.selectedIndex = 0
    if (!addition) return
    const end = draft.svg.lastIndexOf('</filter>')
    if (end < 0) return status('SVG · Add a closing </filter> tag first.', true)
    open('svg')
    revealLast = true
    try { cm.insert(end, '  ' + addition + '\n  ') }
    finally { revealLast = false }
  }
  $('#new').onclick = () => replace(true)
  $('#reload').onclick = () => replace(false)
  $('#restart').onclick = draw
  document.querySelectorAll('[data-file]').forEach(button => button.onclick = () => {
    open(button.dataset.file)
    draw()
  })
  $('#html-sample').onclick = () => { custom = true; draw() }
  function syncSample() {
    $('#html-sample').setAttribute('aria-pressed', custom)
    for (const button of document.querySelectorAll('[data-sample]')) {
      button.setAttribute('aria-pressed', !custom && button.dataset.sample === $('#subject').dataset.sample)
    }
    $('#edit').hidden = custom || $('#subject').dataset.sample === 'section'
  }
  function code() {
    const issue = validate(draft)
    $('#include-libs').hidden = !/<animate\s/.test(draft.svg)
    $('#instructions').textContent = issue || 'Paste once in your HTML. Use the selector from the CSS tab.' +
      (draft.svg.includes('tile.svg') ? ' The tile is embedded automatically.' : '') +
      ($('#include-libs').hidden ? '' : ' Load GSAP once per page.')
    $('#copy').disabled = !!issue
    $('code').textContent = issue ? '' : exportSource(draft, $('#markup').checked, $('#libs').checked)
  }
  return {
    show, code, draw, usingHTML: () => custom,
    sample() { custom = false; draw() },
    close() { ++revision; animation?.kill(); clearTimeout(timer); stage.replaceChildren(); name = null; custom = false },
    cm
  }
}

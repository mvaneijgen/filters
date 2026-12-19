import {groups, choices, numbers, limits} from './attributes.js?v=1.3'
import {draggable} from './drag.js'

function el(tag, cls, text) {
  const node = document.createElement(tag)
  if (cls) node.className = cls
  if (text !== undefined) node.textContent = text
  return node
}
function control(type, label) {
  const input = el('input')
  input.type = type
  input.setAttribute('aria-label', label)
  return input
}
function dropdown(label, values) {
  const select = el('select')
  select.setAttribute('aria-label', label)
  for (const value of new Set(values)) select.add(new Option(value, value))
  return select
}

// Preview a gesture while the pointer moves. Only its final value goes into
// CodeMirror history, so a long drag still takes exactly one undo.
function numeric(row, key, tag, token, label, update) {
  const range = control('range', label)
  const input = control('number', label + ' value')
  const box = el('div', 'numeric-box')
  const bounds = limits(key, token, tag)
  Object.assign(range, bounds)
  input.step = 'any'
  const grip = el('span', '', label)
  box.append(input)
  if (token.unit) box.append(el('span', '', token.unit))
  row.append(grip, range, box)
  function sync(value) {
    if (+value < +range.min) range.min = value
    if (+value > +range.max) range.max = value
    range.value = value
    input.value = value
    range.style.setProperty('--progress', (range.value - range.min) / (range.max - range.min) * 100 + '%')
  }
  sync(token.value)
  let last = token.value
  function set(value, final) {
    if (value === '' || !Number.isFinite(+value)) value = last
    if (final) last = value
    sync(value)
    update(value, final)
  }
  range.oninput = () => set(range.value, false)
  range.onchange = () => set(range.value, true)
  input.oninput = () => {
    if (input.value) {
      range.value = input.value
      range.style.setProperty('--progress', (range.value - range.min) / (range.max - range.min) * 100 + '%')
      update(input.value, false)
    }
  }
  input.onchange = () => set(input.value, true)
  input.onblur = () => { if (!input.value) set(last, true) }
  input.onkeydown = e => {
    if (e.key === 'Enter') input.blur()
    if (e.key === 'ArrowUp' || e.key === 'ArrowDown') {
      e.preventDefault()
      set(String(+(+input.value + (e.key === 'ArrowUp' ? 1 : -1) * bounds.step).toFixed(8)), true)
    }
  }
  draggable(grip, range)
}

function fieldUI(parent, group, field, write) {
  const {tag, inputs} = group
  const {key, value} = field
  const options = choices(tag, key, inputs)
  const tokens = numbers(key, value)
  const line = el('div', 'attr-line')
  const title = el('span', 'attr-label', key)
  title.title = key
  parent.append(line)
  if (key === 'repeatCount' || key === 'animation-iteration-count') {
    const infinite = key === 'repeatCount' ? 'indefinite' : 'infinite'
    const mode = dropdown(key + ' mode', [infinite, 'Count'])
    mode.value = value === infinite ? infinite : 'Count'
    const count = control('number', key + ' value')
    count.value = value === infinite ? 1 : value
    count.min = '0.01'
    count.step = 'any'
    count.hidden = value === infinite
    mode.onchange = () => {
      count.hidden = mode.value === infinite
      write(count.hidden ? infinite : count.value, true)
    }
    count.oninput = () => { if (count.validity.valid && count.value) write(count.value, false) }
    count.onchange = () => {
      if (!count.value || !count.validity.valid) count.value = 1
      write(count.value, true)
    }
    count.onkeydown = e => { if (e.key === 'Enter') count.blur() }
    line.append(title, mode, count)
    return
  }
  if (options.length) {
    const select = dropdown(key, [...options, value])
    select.value = value
    select.onchange = () => write(select.value, true)
    line.append(title, select)
    return
  }
  // Matrix entries, keyframes and paired frequencies retain their separators.
  const mixed = tokens.length && /[a-z]/i.test(value.replace(/(?:[-+.\d]+)(?:px|em|rem|deg|ms|s|vw|vh|%)/gi, ''))
  if (tokens.length && tokens.length <= 64) {
    if (tokens.length > 1 || mixed) {
      const list = el('details','attr-list')
      const summary = el('summary')
      const info = el('span','attr-summary', value)
      summary.append(title, info)
      list.append(summary)
      list.open = tokens.length <= 3
      line.replaceWith(list)
      const parts = tokens.map(t => t.value)
      tokens.forEach((token, index) => {
        const part = el('div','attr-line')
        list.append(part)
        numeric(part, key, tag, token, key + ' ' + (index + 1), (num, commit) => {
          parts[index] = num
          let combined = value
          for (let i = tokens.length - 1; i >= 0; i--) {
            combined = combined.slice(0, tokens[i].start) + parts[i] + combined.slice(tokens[i].end)
          }
          info.textContent = combined
          write(combined, commit)
        })
      })
      return
    }
    const token = tokens[0]
    numeric(line, key, tag, token, key, (num, commit) =>
      write(value.slice(0, token.start) + num + value.slice(token.end), commit))
    return
  }
  const text = control('text', key)
  text.value = value
  text.spellcheck = false
  line.append(title)
  const isColor = /color$|^(fill|stroke|background)$/i.test(key) && CSS.supports('color', value)
  if (isColor) {
    const chip = el('label','chip')
    const picker = control('color', key + ' picker')
    chip.append(picker)
    line.append(chip)
    const canvas = document.createElement('canvas').getContext('2d')
    const paint = () => {
      canvas.fillStyle = text.value
      picker.value = /^#[\da-f]{6}$/i.test(canvas.fillStyle) ? canvas.fillStyle : '#000000'
      chip.style.backgroundColor = text.value
    }
    paint()
    picker.oninput = () => {
      text.value = picker.value
      paint()
      write(text.value, false)
    }
    picker.onchange = () => write(picker.value, true)
    text.addEventListener('input', paint)
  }
  line.append(text)
  text.oninput = () => write(text.value, false)
  text.onchange = () => write(text.value, true)
  text.onkeydown = e => { if (e.key === 'Enter') text.blur() }
}

export function inspector(parent, cm, preview) {
  let model, source, writing = false
  const expanded = new Map()
  const positions = new Map()
  let page
  function show(id, file, content, revealLast = false) {
    if (writing) return
    if (page) positions.set(page, parent.scrollTop)
    page = id
    source = content
    model = groups(file, source)
    parent.replaceChildren()
    let lastStep
    for (const [i, group] of model.entries()) {
      const {tag, fields, add} = group
      const section = el('details','attr-group')
      const header = el('summary')
      const label = fields.find(f => ['result','id','attributeName'].includes(f.key))?.value
      const identity = page + ':' + i + ':' + tag
      const takeaway = el('span', 'attr-summary', label || '')
      header.append(el('strong','',tag), takeaway)
      section.append(header)
      const useful = fields.some(f => numbers(f.key, f.value).length || /color$/.test(f.key))
      section.open = expanded.get(identity) ?? (file !== 'svg' || (useful && !['svg','filter','feImage'].includes(tag)))
      section.ontoggle = () => expanded.set(identity, section.open)
      if (tag.startsWith('fe')) lastStep = section
      for (const [j, field] of fields.entries()) {
        fieldUI(section, group, field, (raw, commit) => {
          const attr = model[i].fields[j]
          const next = attr.quote ? raw.replaceAll('<', '&lt;').replaceAll(attr.quote, attr.quote === '"' ? '&quot;' : '&apos;') : raw
          if (!commit) return preview(source.slice(0, attr.from) + next + source.slice(attr.to))
          if (attr.value === next) return preview(null)
          writing = true
          try {
            cm.patch(attr.from, attr.to, next)
            source = source.slice(0, attr.from) + next + source.slice(attr.to)
            model = groups(file, source)
          } finally { writing = false }
          if (['result','id','attributeName'].includes(attr.key)) takeaway.textContent = next
          if (attr.key === 'result' || file === 'css' && (raw.includes(';') || raw.includes('}'))) show(id, file, source)
        })
      }
      if (add && Object.keys(add).length) {
        const choose = dropdown('Add attribute to ' + tag, ['+ Attribute', ...Object.keys(add)])
        choose.className = 'add-attribute'
        choose.onchange = () => {
          const key = choose.value
          if (!(key in add)) return
          const at = model[i].insertAt
          const value = key === 'result' ? 'step' + i : add[key]
          cm.patch(at, at, ' ' + key + '="' + value + '"')
        }
        section.append(choose)
      }
      parent.append(section)
    }
    if (!model.length) parent.append(el('p','no-values','No values found. Open Code to add attributes or CSS declarations.'))
    parent.scrollTop = positions.get(id) || 0
    if (revealLast && lastStep) {
      lastStep.open = true
      parent.scrollTop = lastStep.offsetTop
    }
  }
  return {show}
}

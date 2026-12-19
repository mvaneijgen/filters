import test from 'node:test'
import assert from 'node:assert/strict'
import {presets, initial} from '../effects.js'
import {start, primitives, exportSource} from '../source.js'

test('advanced starters use preset parameters and matching CSS references', () => {
  for (const name of Object.keys(presets)) {
    const source = start(name, initial(name))
    const id = source.svg.match(/<filter id="([^"]+)"/)[1]
    assert.ok(source.css.includes('url("#' + id + '")'))
    const snippet = exportSource(source, false)
    assert.ok(snippet.includes(source.css))
    assert.ok(!snippet.includes(source.html))
    assert.ok(!snippet.includes('tile.svg'))
  }
  const changed = start('Halftone', {...initial('Halftone'), x: -27, y: 33})
  assert.match(changed.svg, /dx="-27" dy="33"/)
})

test('custom tile and markup round trip including quotes and Unicode', () => {
  const draft = start('Halftone', initial('Halftone'))
  assert.match(draft.tile, /<pattern/)
  draft.tile = '<svg><text x="0">✨</text></svg>'
  draft.html = '<p class="filtered">Test</p>'
  draft.svg = draft.svg.replace('href="tile.svg"', "href = 'tile.svg'")
  const snippet = exportSource(draft, true)
  assert.ok(snippet.includes(encodeURIComponent(draft.tile)))
  assert.ok(snippet.endsWith(draft.html))
})

test('blank filter has no preset dependencies and supports all 17 filter primitives', () => {
  const draft = start('Halftone', initial('Halftone'), true)
  assert.equal(draft.tile, '')
  assert.ok(!draft.svg.includes('feImage'))
  const list = Object.keys(primitives).filter(name => name.startsWith('fe'))
  assert.equal(list.length, 17)
  for (const name of list) assert.ok(primitives[name].startsWith('<' + name))
})

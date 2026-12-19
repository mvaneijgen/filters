import test from 'node:test'
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import {presets, initial, snippet, definition} from '../effects.js'

test('release metadata', () => {
  const version = JSON.parse(readFileSync('package.json', 'utf8')).version
  assert.equal(version, '1.3.0')
  assert.ok(readFileSync('index.html', 'utf8').includes('class="version">v' + version.slice(0, -2) + '<'))
  assert.equal(readFileSync('CNAME','utf8').trim(), 'filters.mvaneijgen.nl')
})

for (const name of Object.keys(presets)) {
  test(name + ' exports valid references for each target and motion', () => {
    for (const target of ['', '::before', '::after']) {
      for (const mode of ['Grow', 'Shrink', 'Pulse']) {
        const p = {...initial(name), mode, animate: true}
        const html = snippet(name, p, '.test', target)
        assert.ok(html.includes('.test' + target + ' {'))
        assert.match(html, /prefers-reduced-motion: reduce/)
        assert.match(html, mode === 'Pulse' ? /"repeat":-1/ : /"repeat":0/)
        assert.match(html, /gsap.timeline/)
        assert.doesNotMatch(html, /undefined|NaN|<animate/)
        const refs = [...html.matchAll(/filter: url\("#([^"]+)"\)/g)].map(m => m[1])
        assert.equal(new Set(refs).size, 1)
        for (const ref of refs) assert.ok(html.includes('<filter id="' + ref + '"'))
        const still = snippet(name, {...p, animate: false}, '.test',target)
        assert.doesNotMatch(still, /<animate/)
        assert.doesNotMatch(still, /<script/)
        assert.ok(html.startsWith(still))
      }
    }
  })
}

test('halftone can color pixels directly or cast an offset shadow', () => {
  const p = initial('Halftone')
  const shadow = definition('Halftone', p, 'test')
  assert.match(shadow, /<feOffset dx="16" dy="22"/)
  assert.match(shadow, /<feMergeNode in="SourceGraphic"/)
  assert.match(shadow, /<feTile/)
  const surface = definition('Halftone', {...p, layer:'Element'}, 'test')
  assert.doesNotMatch(surface, /feOffset|feMerge/)
  assert.match(surface, /in2="SourceAlpha"/)
})

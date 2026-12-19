import test from 'node:test'
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import {presets, initial, snippet} from '../effects.js'
import {attributes, timing} from '../motion.js'
import {pixiSettings, pixiSnippet} from '../pixi.js'

test('Pulse uses the selected duration for a full round trip', () => {
  const options = {mode:'Pulse', duration:3, ease:'bounce.out'}
  assert.deepEqual(timing(options), {duration:1.5, ease:'bounce.out', repeat:-1, yoyo:true})
})

test('GSAP timing and direction agree for SVG and PixiJS', () => {
  const track = {selector:'circle', attr:'r', low:0.25, high:1}
  for (const mode of ['Grow', 'Shrink', 'Pulse']) {
    const p = {...initial('Halftone'), animate:true, depth:75, duration:4, mode, ease:'power2.out'}
    const [svg] = attributes([track], p)
    const {motion} = pixiSettings('Halftone', p)
    assert.equal(motion.from, mode === 'Grow' ? 0.25 : 1)
    assert.equal(motion.to, mode === 'Grow' ? 1 : 0.25)
    assert.equal(motion.from, svg.from.attr.r)
    assert.deepEqual(svg.to, {attr:{r:motion.to}, ...timing(p)})
    assert.equal(motion.duration, mode === 'Pulse' ? 2 : 4)
  }
})

test('every PixiJS preset supplies a shader and finite uniform values', () => {
  for (const name of Object.keys(presets)) {
    const p = {...initial(name), animate:false}
    const settings = pixiSettings(name, p)
    assert.match(settings.shader, /finalColor\s*=/, name)
    assert.equal(settings.motion, null)
    assert.equal(settings.style.length, 4)
    assert.ok([...settings.style, ...settings.offset, settings.opacity].every(Number.isFinite), name)
    assert.doesNotMatch(pixiSnippet(name, p, '.target'), /gsap@/)
  }
})

test('exports pin installed dependencies, allow preloaded scripts and escape selectors', () => {
  const p = {...initial('Halftone'), animate:true}
  const {dependencies} = JSON.parse(readFileSync('package.json', 'utf8'))
  const pixi = pixiSnippet('Halftone', p, '[title="</script>"]')
  for (const [name,version] of Object.entries(dependencies)) {
    assert.ok(pixi.includes(name + '@' + version))
  }
  assert.doesNotMatch(pixi, /title=.*<\/script>/)
  for (const code of [pixiSnippet('Halftone', p, '.target', false), snippet('Halftone', p, '.target', '', false)]) {
    assert.doesNotMatch(code, /<script src=/)
    assert.match(code, /gsap/)
    assert.match(code, /prefers-reduced-motion/)
  }
})

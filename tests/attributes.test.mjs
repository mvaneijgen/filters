import test from 'node:test'
import assert from 'node:assert/strict'
import {groups, choices, numbers, limits} from '../attributes.js'
import {primitives, start} from '../source.js'
import {initial, presets} from '../effects.js'

test('all generated fields resolve to the original source positions', () => {
  for (const name of Object.keys(presets)) {
    for (const [file, text] of Object.entries(start(name, initial(name)))) {
      if (!text) continue
      const entries = groups(file, text)
      assert.ok(entries.length > 0)
      for (const {fields} of entries) {
        for (const field of fields) {
          assert.equal(text.slice(field.from, field.to), field.value)
          for (const token of numbers(field.key, field.value)) {
            const {min, max, step} = limits(field.key, token, name)
            assert.ok(+token.value >= min && +token.value <= max && step > 0)
          }
        }
      }
    }
  }
})

test('custom filters respect comments, quote style, named results and missing attributes', () => {
  const xml = `<svg><filter id="x">
    <!-- <feOffset dx="1"/> -->
    <feOffset dx='3' result="shift"/>
    <feComposite in2="shift" operator="in"/>
  </filter></svg>`
  const [offset, composite] = groups('svg', xml).filter(group => group.tag.startsWith('fe'))
  assert.equal(offset.tag, 'feOffset')
  assert.equal(composite.tag, 'feComposite')
  assert.ok(!('dx' in offset.add))
  assert.equal(offset.add.dy, '0')
  assert.equal(offset.fields[0].quote, "'")
  assert.equal(xml.slice(offset.insertAt,offset.insertAt+2),'/>')
  assert.ok(!offset.inputs.includes('shift'))
  assert.ok(choices('feComposite','in2',composite.inputs).includes('shift'))
  assert.ok(choices('feComposite','operator').includes('arithmetic'))
  assert.deepEqual(choices('feMorphology','operator'), ['erode','dilate'])
  assert.deepEqual(choices('div','constructor'), [])
})

test('numeric controls separate units and components and skip references', () => {
  assert.deepEqual(numbers('values','-.1;0;2.5e-2').map(t => +t.value), [-.1,0,.025])
  assert.deepEqual(numbers('transform','translate(5px,-30%) rotate(45deg)').map(t => t.unit), ['px','%','deg'])
  assert.equal(numbers('keySplines','.4 0 .58 1;.4 0 .58 1').length,8)
  for (const [key, val] of [['fill','#123456'], ['id','123'], ['href','data:123'], ['filter','url(#fl-3)']]) {
    assert.equal(numbers(key,val).length,0)
  }
})

test('all insertable primitives produce a values section', () => {
  for (const primitive of Object.values(primitives)) {
    const list = groups('svg', '<svg><filter>' + primitive + '</filter></svg>')
    assert.ok(list.some(group => group.tag.startsWith('fe')))
  }
})

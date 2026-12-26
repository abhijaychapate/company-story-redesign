import test from 'node:test'
import assert from 'node:assert/strict'
import fs from 'node:fs'
import { analyse } from './src/data.ts'
const d = analyse(JSON.parse(fs.readFileSync('public/filings.json', 'utf8')))
test('sample figures', () => {
  assert.equal(d.records.length, 18)
  assert.deepEqual(d.years.map(y => y.rev && y.rev / 1e5), [18.4, 96.4, 214.7, 198.3, undefined, 412.9, 638, 8.91, 1124.6])
  assert.deepEqual(d.years.filter(y => y.suspect).map(y => y.id), ['S1239'])
  assert.ok(d.issues.some(i => i.id === 'S1190'))
})
test('bad input', () => {
  assert.throws(() => analyse(null)); assert.throws(() => analyse({ filings: [] }))
  assert.equal(analyse({ filings: [null, { id: 'x', form: 'Accounts', filed: '31/02/2020' }] }).years.length, 0)
})
test('flags', () => {
  assert.equal(d.part, '2016-17')
  assert.equal(d.issues.length, 8)
  assert.equal(d.issues.filter(i => i.open).length, 4)
  assert.match(d.issues.find(i => i.id === 'S1190')!.text, /may be wrong/)
})
test('odd input does not crash', () => {
  const x = analyse({ note: {}, filings: [{ id: 'B3', form: 'Incorporation', filed: 'no', directors: 'x' }] })
  assert.equal(x.directors.length, 0); assert.equal(x.note, undefined)
})

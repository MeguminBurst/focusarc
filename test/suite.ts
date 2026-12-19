import test from 'node:test'
import assert from 'node:assert/strict'
import { ratio } from '../src/audit.ts'
const gray = (k: number) => [k, k, k],
  w = gray(255)
test('luminance range', () => assert.equal(ratio(gray(0), w), 21))
test('same color', () => assert.equal(ratio(w, w), 1))
test('boundary', () => {
  assert.ok(ratio(gray(118), w) > 4.5)
  assert.ok(ratio(gray(119), w) < 4.5)
})
test('symmetry for all gray values', () => {
  for (let i = 0; i < 256; i++) assert.equal(ratio(gray(i), w), ratio(w, gray(i)))
})
test('channel ordering', () => assert.ok(ratio([0, 255, 0], w) < ratio([0, 0, 255], w)))

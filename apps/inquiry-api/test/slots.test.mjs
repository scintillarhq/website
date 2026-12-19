import test from 'node:test'
import assert from 'node:assert/strict'
import { slots, verifySlots } from '../dist/slots.js'
test('manifest rejects missing, duplicate and misreferenced slots', () => {
  const pages = Object.fromEntries(
    ['首页', '产品', '团队', '联系'].map((p) => [
      p,
      slots
        .map(([file, _, ...refs]) =>
          refs
            .filter((s) => s.startsWith(p + ' ·'))
            .map(() => '<img src="/' + file + '">')
            .join(''),
        )
        .join(''),
    ]),
  )
  verifySlots(pages, false)
  assert.throws(() => verifySlots(pages, false, slots.slice(1)))
  assert.throws(() => verifySlots(pages, false, [slots[0], ...slots.slice(0, -1)]))
  assert.throws(() =>
    verifySlots({ ...pages, 首页: pages.首页.replace('hero.mp4', 'other.mp4') }, false),
  )
})

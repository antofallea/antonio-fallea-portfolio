import test from 'node:test'
import assert from 'node:assert/strict'
import { PROJECTS, ARCHIVE_PROJECTS, UI_COPY } from '../src/data/portfolioData.js'

test('portfolio exposes 6 pinned flagship projects and 6 archive projects', () => {
  assert.equal(PROJECTS.length, 6)
  assert.ok(PROJECTS.every((p) => p.pinned === true))
  assert.equal(ARCHIVE_PROJECTS.length, 6)
  assert.ok(ARCHIVE_PROJECTS.every((p) => p.pinned === false))
})

test('all projects have unique IDs, valid GitHub URLs, and EN/IT translations', () => {
  const all = [...PROJECTS, ...ARCHIVE_PROJECTS]
  const ids = new Set(all.map((p) => p.id))
  assert.equal(ids.size, all.length)

  for (const p of all) {
    assert.match(p.link, /^https:\/\/github\.com\/antofallea\//)
    assert.ok(p.title.en && p.title.it, `missing title for ${p.id}`)
    assert.ok(p.tagline.en && p.tagline.it, `missing tagline for ${p.id}`)
    assert.ok(p.description.en && p.description.it, `missing description for ${p.id}`)
    assert.ok(Array.isArray(p.highlights.en) && p.highlights.en.length >= 2)
    assert.ok(Array.isArray(p.highlights.it) && p.highlights.it.length >= 2)
  }
})

test('EN and IT UI_COPY expose matching keys', () => {
  const enKeys = Object.keys(UI_COPY.en).sort()
  const itKeys = Object.keys(UI_COPY.it).sort()
  assert.deepEqual(enKeys, itKeys)
})

import test from 'node:test'
import assert from 'node:assert/strict'
import { PROJECTS } from '../src/data/portfolioData.js'
import { REALM_META } from '../src/realms/realmNarratives.js'

test('all 28 chapters have bilingual labels, text, source links and stable published values', () => {
  for (const { id } of PROJECTS) {
    const { chapters } = REALM_META[id]
    assert.equal(chapters.length, 4)
    for (const [index, chapter] of chapters.entries()) {
      const source = new URL(chapter.sourceUrl)
      assert.equal(source.protocol, 'https:')
      assert.equal(source.hostname, 'github.com')
      for (const lang of ['it', 'en']) {
        const scope = [id, index + 1, lang].join('/')
        for (const field of ['title', 'body', 'short', 'metricLabel']) {
          assert.ok(chapter[field][lang].trim(), scope + ' / ' + field)
        }
        if (id === 'portfolio3d' && index === 3) continue // Measured separately below.
        const first = chapter.metricValue(0, {}, lang)
        assert.ok(String(first).trim(), scope)
        for (const progress of [0.12, 0.5, 0.85, 1]) {
          assert.equal(chapter.metricValue(progress, { fps: 24, drawCalls: 400 }, lang), first, scope)
        }
      }
    }
  }
})

test('NEXUS documents requests and model calls, independently of particle movement', () => {
  const group = REALM_META.nexus.chapters[1]
  assert.match(group.metricLabel.it, /richieste.*modello/i)
  assert.match(group.metricLabel.en, /requests.*model/i)
  for (const lang of ['it', 'en']) assert.equal(group.metricValue(0.61, {}, lang), '256 → 16')
})

test('live telemetry waits for the renderer and never fabricates FPS', () => {
  const stats = REALM_META.portfolio3d.chapters[3].metricValue
  for (const fps of [undefined, 0, NaN, -1, Infinity]) {
    assert.equal(stats(0.5, { fps }, 'it'), 'In attesa')
    assert.equal(stats(0.5, { fps }, 'en'), 'Waiting')
  }
  assert.match(stats(0, { fps: 43, drawCalls: 112 }, 'it'), /43 FPS.*112/)
  assert.match(stats(0, { fps: 38, drawCalls: 101 }, 'it'), /38 FPS.*101/)
})

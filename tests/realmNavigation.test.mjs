import test from 'node:test'
import assert from 'node:assert/strict'
import { PROJECTS, ARCHIVE_PROJECTS } from '../src/data/portfolioData.js'
import { readRoute, routeHash, createNavigation } from '../src/realms/navigation.js'

const projects = [...PROJECTS, ...ARCHIVE_PROJECTS]

test('all project and world links round-trip including chapters, archive entries remain HTML only', () => {
  for (const { id, pinned } of projects) {
    const dossier = { kind: 'project', id }
    assert.deepEqual(readRoute(routeHash(dossier), projects), dossier)
    for (let chapter = 1; chapter <= 4; chapter++) {
      const scene = { kind: 'world', id, chapter }
      const hash = routeHash(scene)
      assert.equal(hash, '#world/' + id + '/' + chapter)
      assert.deepEqual(readRoute(hash, projects), pinned ? scene : { kind: 'intro' })
    }
  }
  assert.deepEqual(readRoute('#world/nexus', projects), { kind: 'world', id: 'nexus', chapter: 1 })
  assert.deepEqual(readRoute('#base', projects), { kind: 'base' })
})

test('unknown paths, invalid chapters and unexpected suffixes always resolve to the intro', () => {
  for (const hash of ['', '#world/none/1', '#world/nexus/0', '#world/nexus/5', '#world/nexus/2/x',
    '#world/nexus/NaN', '#project/nexus/1', '#world/__proto__/1']) {
    assert.deepEqual(readRoute(hash, projects), { kind: 'intro' }, hash)
  }
})

test('automatic playback replaces history, manual chapter selection pushes once and Back restores', async (t) => {
  const page = new URL('http://localhost/portfolio/?shot=a#world/nexus/1')
  const entries = []
  function setEntry(index, state, path) {
    page.href = new URL(path, page).href
    entries[index] = { state: structuredClone(state), url: page.href }
  }
  globalThis.window = new EventTarget()
  globalThis.location = page
  globalThis.document = { activeElement: { dataset: {} } }
  globalThis.history = {
    get state() { return entries.at(-1)?.state ?? null },
    replaceState(state, _, path) { setEntry(Math.max(0, entries.length - 1), state, path) },
    pushState(state, _, path) { setEntry(entries.length, state, path) },
    back() {
      entries.pop()
      page.href = entries.at(-1).url
      window.dispatchEvent(new Event('popstate'))
    },
  }
  t.after(() => {
    for (const key of ['window', 'location', 'document', 'history']) delete globalThis[key]
  })
  const ui = { projectDialog: new EventTarget(), infoDialog: new EventTarget(), directoryDialog: new EventTarget() }
  const opened = []
  const nav = createNavigation(ui, projects)
  await Promise.resolve()
  nav.setReady({ enterRealm: (id, { chapter }) => opened.push([id, chapter]) })
  assert.deepEqual(opened, [['nexus', 1]])
  nav.chapter('nexus', 2)
  nav.chapter('nexus', 3)
  assert.equal(entries.length, 1)
  assert.equal(page.hash, '#world/nexus/3')
  nav.chapter('nexus', 4, true)
  nav.chapter('nexus', 4, true)
  nav.chapter('meridian', 1)
  assert.equal(page.hash, '#world/nexus/4')
  assert.equal(entries.length, 2)
  history.back()
  assert.equal(page.href, 'http://localhost/portfolio/?shot=a#world/nexus/3')
  assert.deepEqual(opened.at(-1), ['nexus', 3])
})

import test from 'node:test'
import assert from 'node:assert/strict'
import { PerspectiveCamera } from 'three'
import { WorldDirector } from '../src/realms/WorldDirector.js'
import { CITADEL_CONFIG } from '../src/config/citadelConfig.js'

// Test real camera transforms, with no WebGL context or rendering loop.
function setup(t, pace = 1) {
  globalThis.window = new EventTarget()
  const camera = new PerspectiveCamera(50, 16 / 9, 0.1, 220)
  const director = new WorldDirector(camera, new EventTarget())
  director.attach(null, pace)
  t.after(() => {
    director.detach()
    delete globalThis.window
  })
  return { director, camera }
}

test('pause freezes both clocks, progress and guided camera, free orbit keeps time stopped', (t) => {
  const { director, camera } = setup(t)
  director.jumpToChapter(1)
  director.update(0.25)
  director.togglePlay()
  const still = director.update(0)
  const pose = camera.position.clone()
  assert.equal(still.paused, true)
  for (let i = 0; i < 180; i++) assert.deepEqual(director.update(1 / 60), still)
  assert.ok(pose.equals(camera.position))
  director.enterFreeExplore()
  const free = director.update(3)
  assert.ok(free.paused && free.freeExplore)
  assert.equal(free.simTime, still.simTime)
  assert.equal(free.ambientTime, still.ambientTime)
  director.resumeDirector()
  assert.equal(director.update(0).simTime, still.simTime)
  assert.ok(director.update(0.05).simTime > still.simTime)
})

test('STEP lands at the chapter end, waits, then advances once and wraps', (t) => {
  const { director } = setup(t, 'step')
  director.jumpToChapter(-1)
  const end = director.update(director.chapterDuration)
  assert.equal(end.chapterIndex, 3)
  assert.equal(end.chapterProgress, 1)
  assert.ok(end.paused && director.getState().awaitingStepContinue)
  assert.deepEqual(director.update(2), end)
  director.continueStep()
  director.continueStep()
  assert.equal(director.getState().chapterIndex, 0)
  assert.equal(director.getState().chapterProgress, 0)
  assert.equal(director.getState().playing, true)
})

test('playback speed scales time and direct seeks reproduce the same narrative instant', (t) => {
  const { director } = setup(t)
  for (const pace of [0.5, 1, 1.5, 2]) {
    director.setPace(pace)
    director.jumpToChapter(0)
    director.update(director.chapterDuration / pace)
    const fromStart = director.update(1)
    assert.equal(fromStart.chapterIndex, 1)
    assert.equal(fromStart.simTime, director.chapterDuration + pace)
    director.jumpToChapter(1, true, { direct: true })
    assert.deepEqual(director.update(1), fromStart)
  }
})

test('reduced motion presents a stable pose per chapter while controls remain available', (t) => {
  const { director, camera } = setup(t)
  const original = CITADEL_CONFIG.reducedMotion
  t.after(() => CITADEL_CONFIG.set('reducedMotion', original))
  CITADEL_CONFIG.set('reducedMotion', true)
  const start = director.update(0)
  const pose = camera.position.clone()
  assert.ok(start.reducedMotion)
  assert.deepEqual(director.update(2), start)
  assert.ok(camera.position.equals(pose))
  director.jumpToChapter(2)
  assert.equal(director.update(0).chapterIndex, 2)
  assert.ok(!camera.position.equals(pose))
})

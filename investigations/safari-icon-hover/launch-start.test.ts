import assert from 'node:assert/strict'
import test from 'node:test'
import { startTogether } from '../../src/os/system/home/launch/launch-start.ts'

function setup() {
    let callback: FrameRequestCallback | undefined
    const document = { timeline: { currentTime: 100 } }
    Object.assign(globalThis, {
        document,
        requestAnimationFrame: (fn: FrameRequestCallback) => { callback = fn; return 1 },
        cancelAnimationFrame: () => { callback = undefined },
    })
    const effects = Array.from({ length: 3 }, () => ({
        currentTime: 80, startTime: -80, paused: false, played: false,
        pause() { this.paused = true },
        play() { this.played = true },
    }))
    return { document, effects, frame: (time: number) => callback?.(time) }
}

test('mounting delays cannot advance home or app before their common first frame', () => {
    const { document, effects, frame } = setup()
    let physicsStart: number | undefined
    startTogether(effects as unknown as Animation[], now => { physicsStart = now })
    document.timeline.currentTime = 300
    for (const effect of effects) {
        assert.equal(effect.currentTime, 0)
        assert.equal(effect.paused, true)
        assert.equal(effect.played, false)
    }
    assert.equal(physicsStart, undefined)
    frame(300)
    assert.equal(physicsStart, 300)
    assert.ok(effects.every(effect => effect.played && effect.startTime === 300))
})

test('cancelling a prepared launch cannot start a delayed physics loop', () => {
    const { effects, frame } = setup()
    let started = false
    const cancel = startTogether(effects as unknown as Animation[], () => { started = true })
    cancel()
    frame(300)
    assert.equal(started, false)
    assert.ok(effects.every(effect => !effect.played))
})

test('native effects and the dev physics clock each use their fresh timeline', () => {
    const { document, effects, frame } = setup()
    let physicsStart: number | undefined
    startTogether(effects as unknown as Animation[], now => { physicsStart = now })
    document.timeline.currentTime = 1000
    frame(250)
    assert.equal(physicsStart, 250)
    assert.ok(effects.every(effect => effect.startTime === 1000))
})

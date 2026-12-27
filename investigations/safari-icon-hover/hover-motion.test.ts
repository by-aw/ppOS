import assert from 'node:assert/strict'
import test from 'node:test'
import { HoverMotion } from '../../src/os/system/home/hover-motion.ts'
import { REST_ICON_MOTION } from '../../src/os/system/home/icon-motion.ts'

const hover = { ...REST_ICON_MOTION, x: 12, scale: 1.16, influence: 1, cursorX: 0.6, cursorY: -0.4 }

test('continuous retargeting advances from the displayed pose without jumps', () => {
    const animation = new HoverMotion()
    animation.retarget({ phone: hover }, 0)
    let previous = 1
    for (let now = 16; now <= 320; now += 16) {
        const before = animation.sample(now).motions.phone
        animation.retarget({ phone: { ...hover, scale: 1.16 + now / 10000 } }, now)
        const after = animation.sample(now).motions.phone
        assert.deepEqual(after, before, 'retargeting must not reset the displayed pose')
        assert.ok(after.scale > previous, 'continuous updates must not freeze the starting value')
        previous = after.scale
    }
    assert.ok(previous > 1.14)
})

test('sampling depends on elapsed time, not refresh rate', () => {
    const atRate = (interval: number) => {
        const animation = new HoverMotion()
        animation.retarget({ phone: hover }, 0)
        for (let now = interval; now < 200; now += interval) animation.sample(now)
        return animation.sample(200)
    }
    assert.deepEqual(atRate(1000 / 60), atRate(1000 / 120))
})

test('pointer leave reverses continuously and settles exactly at rest', () => {
    const animation = new HoverMotion()
    animation.retarget({ phone: hover }, 0)
    const before = animation.sample(150).motions.phone
    animation.retarget({ phone: REST_ICON_MOTION }, 150)
    assert.deepEqual(animation.sample(150).motions.phone, before)
    const returning = animation.sample(250).motions.phone
    assert.ok(returning.scale < before.scale && returning.scale > 1)
    assert.equal(animation.sample(650).active, false)
    assert.deepEqual(animation.sample(650).motions.phone, REST_ICON_MOTION)
})

test('zero-influence pointer changes cannot move the rendered gaze', () => {
    const animation = new HoverMotion()
    animation.retarget({ phone: hover }, 0)
    animation.sample(500)
    animation.retarget({ phone: { ...REST_ICON_MOTION, cursorX: 100, cursorY: -100 } }, 500)
    const pose = animation.sample(750).motions.phone
    assert.ok(Math.abs(pose.cursorX * pose.influence) < 0.6)
    assert.ok(Math.abs(pose.cursorY * pose.influence) < 0.4)
    assert.deepEqual(animation.sample(1000).motions.phone, REST_ICON_MOTION)
})

test('reduced motion snaps to the target and cancels old interpolation', () => {
    const animation = new HoverMotion()
    animation.retarget({ phone: hover }, 0)
    const snapped = animation.sample(10, true)
    assert.deepEqual(snapped.motions.phone, hover)
    assert.equal(snapped.active, false)
    assert.deepEqual(animation.sample(50).motions.phone, hover)
})

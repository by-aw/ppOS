import assert from 'node:assert/strict'
import test from 'node:test'
import { cornerThresholdEdge, cornerShift, cornerTuck, cornerScrollKeyframes } from '../../src/os/system/device/corner-flow.ts'

const contour = Array.from({ length: 193 }, (_, i) => {
    const angle = Math.PI / 2 + Math.PI * i / 192
    return { x: 64 + 36 * Math.cos(angle), y: 1000 + 36 * Math.sin(angle) }
})
// Include the tail, which extends below the rounded body.
contour.push({ x: 46, y: 1048 })
const startEdge = cornerThresholdEdge(contour, 132, 24, 0)

test('scaling starts with the sideways shift and ends after the configured vertical travel', () => {
    assert.ok(Math.abs(cornerShift(contour, startEdge, 132, 24)) < .001)
    assert.equal(cornerTuck(startEdge + 1, startEdge, 72), 0)
    assert.equal(cornerTuck(startEdge, startEdge, 72), 0)
    assert.equal(cornerTuck(startEdge - 36, startEdge, 72), .5)
    assert.equal(cornerTuck(startEdge - 72, startEdge, 72), 1)
})

test('one-pixel scroll steps remain continuous and reverse without history', () => {
    let previous = 0
    const forward: number[] = []
    for (let distance = 0; distance <= 72; distance++) {
        const scale = 1 - .12 * cornerTuck(startEdge - distance, startEdge, 72)
        forward.push(scale)
        if (distance) assert.ok(Math.abs(scale - previous) < .003)
        previous = scale
    }
    for (let distance = 72; distance >= 0; distance--) {
        assert.equal(1 - .12 * cornerTuck(startEdge - distance, startEdge, 72), forward[distance])
    }
})

test('document position changes do not change the motion', () => {
    const shifted = contour.map(point => ({ x: point.x, y: point.y + 500 }))
    const shiftedCap = cornerThresholdEdge(shifted, 132, 24, 0)
    assert.ok(Math.abs(shiftedCap - startEdge - 500) < .001)
    assert.ok(Math.abs(cornerTuck(shiftedCap - 20, shiftedCap, 72) - cornerTuck(startEdge - 20, startEdge, 72)) < .00001)
})

test('native keyframes cover the scroll range and use linear scale per scroll pixel', () => {
    const settings = { radius: 132, gap: 24, maxShift: 32, tuckDistance: 72, drop: 24, minScale: .88 }
    const moved = contour.map(point => ({ x: point.x, y: point.y + 900 }))
    const geometry = { contour: moved, top: 1800, bottom: 1948, startEdge: startEdge + 900 }
    const frames = cornerScrollKeyframes(geometry, 1060, 1200, settings, 'left')
    assert.equal(frames.row[0].offset, 0)
    assert.equal(frames.row.at(-1)?.offset, 1)
    for (let i = 0; i < frames.row.length; i++) {
        const keyframe = frames.row[i]
        const scroll = Number(keyframe.offset) * 1200
        const expected = 1 - .12 * cornerTuck(scroll + 1060, geometry.startEdge, 72)
        const actual = Number(String(keyframe.transform).slice(6, -1))
        assert.ok(Math.abs(actual - expected) < 1e-10)
        if (i) assert.ok(Number(keyframe.offset) > Number(frames.row[i - 1].offset))
    }
    assert.equal(cornerTuck(startEdge - 18, startEdge, 72), .25)
    assert.equal(cornerTuck(startEdge - 54, startEdge, 72), .75)
})

test('inward translation and shrinking overlap before translation caps', () => {
    const settings = { radius: 132, gap: 24, maxShift: 32, tuckDistance: 72, drop: 24, minScale: .88 }
    const geometry = { contour, top: 900, bottom: 1048, startEdge }
    const frames = cornerScrollKeyframes(geometry, 900, 400, settings, 'left')
    let overlapping = false
    for (let i = 0; i < frames.row.length; i++) {
        const scale = Number(String(frames.row[i].transform).slice(6, -1))
        const x = Number(String(frames.content[i].transform).match(/translate3d\(([-\d.]+)/)?.[1])
        if (x > 0 && x < 32 && scale < 1) overlapping = true
        assert.ok(x >= 0)
    }
    assert.ok(overlapping)
})

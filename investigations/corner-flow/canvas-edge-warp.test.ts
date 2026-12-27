import assert from 'node:assert/strict'
import test from 'node:test'
import { displayEdgeInset, warpEdgeY, edgeMesh, bottomMorphProgress } from '../../src/os/system/device/canvas-edge-warp.ts'

const height = 1060, radius = 132

test('zero squash is identity and the middle never moves', () => {
    for (let y = 0; y <= height; y++) assert.ok(Math.abs(warpEdgeY(y, height, radius, 0) - y) < 1e-10)
    for (let y = radius; y <= height - radius; y++) assert.equal(warpEdgeY(y, height, radius, .8), y)
})

test('warped strips stay ordered, continuous, and inside the display', () => {
    for (const compression of [0, .5, .8, 1]) {
        let previous = -1
        for (let y = 0; y <= height; y += .25) {
            const warped = warpEdgeY(y, height, radius, compression)
            assert.ok(warped >= previous && warped >= 0 && warped <= height)
            previous = warped
        }
        assert.equal(warpEdgeY(0, height, radius, compression), 0)
        assert.equal(warpEdgeY(height, height, radius, compression), height)
        assert.ok(Math.abs((warpEdgeY(radius + .001, height, radius, compression) - warpEdgeY(radius - .001, height, radius, compression)) / .002 - 1) < .0001)
    }
})

test('horizontal bounds follow the actual rounded display circle', () => {
    for (let y = 0; y <= radius; y++) {
        const inset = displayEdgeInset(y, height, radius)
        assert.ok(Math.abs((inset - radius) ** 2 + (y - radius) ** 2 - radius ** 2) < 1e-8)
        assert.equal(inset, displayEdgeInset(height - y, height, radius))
    }
    assert.equal(displayEdgeInset(height / 2, height, radius), 0)
})

test('GPU mesh matches the warp and spans the center with one quad', () => {
    const mesh = edgeMesh(590, height, radius, 1, .8, 2)
    let previous = -1
    for (let i = 0; i < mesh.length; i += 8) {
        const [left, y, u, sourceY, right, rightY, rightU, rightSourceY] = mesh.slice(i, i + 8)
        assert.ok(Math.abs(y - warpEdgeY(sourceY, height, radius, .8)) < .0001)
        assert.ok(Math.abs(left - displayEdgeInset(y, height, radius)) < .001)
        assert.equal(u, 0)
        assert.equal(rightU, 1)
        assert.equal(rightSourceY, sourceY)
        assert.equal(rightY, y)
        assert.ok(Math.abs(left + right - 590) < .0001)
        assert.ok(sourceY > previous)
        if (previous === radius) assert.equal(sourceY, height - radius)
        previous = sourceY
    }
    assert.equal(previous, height)
})

test('lower-edge morph is off at the newest message and follows remaining scroll distance', () => {
    assert.equal(bottomMorphProgress(-10), 0)
    assert.equal(bottomMorphProgress(0), 0)
    assert.equal(bottomMorphProgress(2), 0)
    assert.equal(bottomMorphProgress(32), .25)
    assert.equal(bottomMorphProgress(62), .5)
    assert.equal(bottomMorphProgress(122), 1)
    assert.equal(bottomMorphProgress(1000), 1)
})

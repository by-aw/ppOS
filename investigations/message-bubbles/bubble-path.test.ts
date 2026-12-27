import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import test from 'node:test'
import { bubblePath, bubbleOutline } from '../../src/os/apps/messages/bubble-path.ts'

const profiles = [
    { name: 'short', width: 209.155, height: 72.623, rightSide: 3 },
    { name: 'long', width: 447.5, height: 129.528, rightSide: 4 },
]
const numbers = (s: string) => (s.match(/[+-]?(?:\d*\.?\d+)(?:[eE][+-]?\d+)?/g) ?? []).map(Number)
const chunks = (s: string) => s.match(/[MLCHVZ][^MLCHVZ]*/g) ?? []
const close = (actual: number[], expected: number[]) => {
    assert.equal(actual.length, expected.length)
    actual.forEach((n, i) => assert.ok(Math.abs(n - expected[i]) < 1e-7, `${i}: ${n} != ${expected[i]}`))
}
for (const p of profiles) {
    const asset = readFileSync(new URL(`../../public/assets/system/figma-bubble-${p.name}.svg`, import.meta.url), 'utf8')
    const paths = [...asset.matchAll(/<path d="([^"]+)"/g)].map(m => m[1])
    test(`${p.name}: native contour and border match the Figma export`, () => {
        const source = chunks(paths[0])
        const actual = chunks(bubblePath(p.width, p.height, true))
        // The renderer inserts zero-length side lines at native height.
        actual.splice(p.rightSide === 3 ? 18 : 22, 1)
        actual.splice(p.rightSide + 1, 1)
        assert.equal(actual.map(c => c[0]).join(''), source.map(c => c[0]).join(''))
        close(numbers(actual.join('')), numbers(paths[0]))
        close(numbers(bubbleOutline(p.width, p.height)), numbers(paths[1]))
    })
    test(`${p.name}: resizing preserves the entire corner-to-tail junction`, () => {
        for (const width of p.name === 'short' ? [92, 96, 110.311, 170, 350] : [130.504, 290, 447.5]) {
            for (const extraHeight of [0, 31.5, 63]) {
                // Stay in the same line-height profile.
                if (p.name === 'short' && extraHeight > 0) continue
                const source = chunks(paths[0])
                const actual = chunks(bubblePath(width, p.height + extraHeight, true))
                for (let index = 6; index <= 12; index++) {
                    close(numbers(actual[index + 1]), numbers(source[index]).map((n, i) => n + (i % 2 ? extraHeight : width - p.width)))
                }
            }
        }
    })
    test(`${p.name}: consecutive messages remove the tail without changing the upper corners`, () => {
        const withTail = chunks(bubblePath(p.width, p.height, true))
        const withoutTail = chunks(bubblePath(p.width, p.height, false))
        assert.deepEqual(withoutTail.slice(0, 6), withTail.slice(0, 6))
        assert.ok(!withoutTail.some(c => numbers(c).some((n, i) => i % 2 === 1 && n > p.height + 1)))
    })
}

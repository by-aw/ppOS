import assert from 'node:assert/strict'
import test from 'node:test'
import { readFileSync } from 'node:fs'
import { stripTypeScriptTypes } from 'node:module'
import * as keyboard from '../../src/os/apps/messages/keyboard-motion.ts'

let rects = 0, writes = 0, frameId = 0
const frames = new Map()
globalThis.requestAnimationFrame = fn => { frames.set(++frameId, fn); return frameId }
globalThis.cancelAnimationFrame = id => frames.delete(id)
function flush() { const callbacks = [...frames.values()]; frames.clear(); callbacks.forEach(fn => fn(0)) }
class Style {
    values = new Map()
    getPropertyValue(key) { return this.values.get(key) || '' }
    setProperty(key, value) { writes++; this.values.set(key, value) }
    removeProperty(key) { if (this.values.delete(key)) writes++ }
}
class Element {
    style = new Style()
    dataset = {}
    listeners = new Map()
    offsetHeight = 1060
    scrollTop = 0
    animate() {
        const animation = { effect: { getComputedTiming: () => ({ progress: .5 }) }, cancel() {}, onfinish: null }
        this.animation = animation
        return animation
    }
    addEventListener(name, fn) { this.listeners.set(name, fn) }
    removeEventListener(name) { this.listeners.delete(name) }
    getBoundingClientRect() { rects++; return this.bounds() }
}
globalThis.HTMLElement = Element
globalThis.getComputedStyle = el => ({ transform: el.transform || 'none', getPropertyValue: name => name === '--chat-resting-inset' ? '44' : '12' })
globalThis.DOMMatrixReadOnly = class { constructor(value) { this.m42 = Number(value) } }

function cornerFixture(path = '../../src/os/system/device/use-device-corner-insets.ts', count = 240, side = 'left') {
    let observer, cleanup, cursor = 0
    const hooks = []
    const viewport = new Element()
    viewport.firstElementChild = new Element()
    viewport.bounds = () => ({ top: 50, bottom: 580, left: 10, right: 305, height: 530 })
    const items = Array.from({ length: count }, (_, i) => {
        const item = new Element()
        item.y = i * 100
        item.dataset.screenEdge = side
        item.bounds = () => {
            const shift = parseFloat(item.style.getPropertyValue('--device-corner-inset')) || 0
            const top = 50 + (item.y - viewport.scrollTop) * .5
            return { top, bottom: top + 45, left: 10 + (28 + shift) * .5, right: 305 - (28 + shift) * .5 }
        }
        return item
    })
    viewport.querySelectorAll = () => items
    const code = stripTypeScriptTypes(readFileSync(new URL(path, import.meta.url), 'utf8')).replace(/^import .*\n/gm, '').replace('export function', 'function')
    const mount = new Function('useLayoutEffect', 'useRef', 'ResizeObserver', 'SCREEN_CORNER_RADIUS', `${code}; return useDeviceCornerInsets`)(
        (fn, deps) => {
            const index = cursor++, previous = hooks[index]
            if (!previous || deps.some((value, i) => value !== previous.deps[i])) {
                previous?.cleanup?.()
                const result = fn()
                hooks[index] = { deps, cleanup: result }
                if (result) cleanup = result
            }
        }, value => { const index = cursor++; return hooks[index] ??= { current: value } },
        class { constructor(fn) { observer = fn } observe() {} disconnect() {} }, 132)
    const viewportRef = { current: viewport }
    const rerender = (enabled = true, revision = 'test') => {
        cursor = 0
        return mount({ viewportRef, enabled, revision }).current
    }
    const api = rerender()
    flush()
    return { viewport, items, api, rerender, resize: () => { observer(); flush() }, cleanup }
}
function inset(item) { return parseFloat(item.style.getPropertyValue('--device-corner-inset')) || 0 }
function expected(bottom, progress = 1) {
    const d = Math.max(0, Math.min(132, 1060 - bottom))
    return Math.max(0, 132 - Math.sqrt(132 ** 2 - (132 - d) ** 2) + 20 - 28) * progress
}

test('long-list scrolling has zero geometry reads and bounded writes, including large jumps', () => {
    const { viewport, items, cleanup } = cornerFixture()
    rects = writes = 0
    for (let i = 1; i <= 120; i++) { viewport.scrollTop = i * 30; viewport.listeners.get('scroll')(); flush() }
    assert.equal(rects, 0)
    assert.ok(writes < 500, `writes: ${writes}`)
    const metrics = { scrollEvents: 120, incomingBubbles: items.length, rects, writes }
    viewport.scrollTop = 18000
    viewport.listeners.get('scroll')()
    assert.ok(items.filter(item => inset(item)).length <= 3)
    assert.ok(items.slice(0, 150).every(item => inset(item) === 0))
    cleanup()
    assert.ok(items.every(item => inset(item) === 0))
    console.log('optimized scroll:', metrics)
})

test('curvature matches the physical curve immediately during scrolling at half scale', () => {
    for (const side of ['left', 'right']) {
        const { viewport, items, cleanup } = cornerFixture(undefined, 40, side)
        for (const scrollTop of [0, 50, 500, 1500, 200, 0]) {
            viewport.scrollTop = scrollTop
            viewport.listeners.get('scroll')()
            for (const item of items) {
                const top = item.y - scrollTop, bottom = top + 90
                if (top <= 1060 && bottom >= 0) assert.ok(Math.abs(inset(item) - expected(bottom)) < .011)
            }
        }
        cleanup()
    }
})

test('keyboard offsets and progress reuse geometry and clear insets when fully open', () => {
    const { viewport, items, api, cleanup } = cornerFixture()
    api.prepare(0)
    rects = 0
    for (const progress of [1, .75, .5, .25, 0]) {
        const offset = -400 * (1 - progress)
        api.paint(offset, progress)
        for (const item of items) {
            const bottom = item.y + 90 + offset - viewport.scrollTop
            const top = bottom - 90
            if (top <= 1060 && bottom >= 0) assert.ok(Math.abs(inset(item) - expected(bottom, progress)) < .011)
        }
    }
    assert.equal(rects, 0)
    assert.ok(items.every(item => inset(item) === 0))
    cleanup()
})

test('resize refreshes cached geometry without feeding applied translation back into the base gap', () => {
    const { items, resize, cleanup } = cornerFixture()
    items[10].y += 20
    resize()
    assert.ok(Math.abs(inset(items[10]) - expected(items[10].y + 90)) < .011)
    resize()
    assert.ok(Math.abs(inset(items[10]) - expected(items[10].y + 90)) < .011)
    cleanup()
})

function keyboardFixture() {
    const history = new Element(), content = new Element(), footer = new Element(), root = new Element(), button = new Element()
    history.firstElementChild = content
    history.parentElement = root
    content.lastElementChild = new Element()
    history.bounds = () => ({ bottom: 530, height: 530 })
    content.lastElementChild.bounds = () => ({ bottom: 508 })
    footer.offsetHeight = 500
    footer.bounds = () => ({ top: 280 + Number(footer.transform || 0) * .5 })
    root.querySelector = selector => selector === '.chat-input-footer' ? footer : button
    const motion = { pin: false, travel: 0, button: null, animations: [], frame: 0 }
    const host = { history, frame: new Element(), corners: { prepare() {}, paint() {} } }
    return { history, content, footer, root, button, motion, host }
}

test('keyboard dragging and animation read no geometry per frame', () => {
    const { motion, host, button } = keyboardFixture()
    keyboard.beginKeyboardMotion(host, motion, 1)
    assert.equal(motion.pin, true)
    rects = 0
    for (let i = 0; i <= 100; i++) keyboard.moveKeyboard(host, motion, i / 100)
    assert.equal(rects, 0)
    keyboard.animateKeyboard(host, motion, [{ offset: 0, progress: 1 }, { offset: 1, progress: 0 }], { duration: 320 })
    for (let i = 0; i < 20; i++) flush()
    assert.equal(rects, 0)
    button.animation.onfinish()
    assert.equal(frames.size, 0)
    keyboard.clearKeyboard(host.frame, host.history, motion)
})


test('opening the keyboard retains the corner controller and its animation progress', () => {
    const { api, rerender, items, cleanup } = cornerFixture()
    api.prepare(0)
    api.paint(-200, .5)
    const before = items.map(inset)
    rects = 0
    assert.equal(rerender(false), api)
    assert.equal(rects, 0)
    assert.deepEqual(items.map(inset), before)
    // A newly sent message rebuilds geometry using the keyboard-open default.
    rerender(false, 'sent-message')
    assert.ok(items.every(item => inset(item) === 0))
    cleanup()
})

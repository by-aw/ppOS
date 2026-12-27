import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { stripTypeScriptTypes } from 'node:module'
import * as flow from '../src/os/system/device/corner-flow.ts'
const source = stripTypeScriptTypes(readFileSync('src/os/system/device/use-device-corner-insets.ts', 'utf8')).replace(/^import .*\n/gm, '').replace(/export /g, '').replace(/^.*if \(import\.meta\.env\.DEV\) cornerDebug.*$/gm, '')
const settings = { renderer: 'dom', radius: 132, gap: 24, maxShift: 32, tuckDistance: 72, drop: 24, minScale: .88, guides: false }
const noop = () => {}
class Observer { observe() {} disconnect() {} }
class Matrix { a = 1; b = 0; c = 0; d = 1; e = 0; f = 0; multiply() { return this } }
function fixture(scale) {
    const style = () => ({ transform: '', setProperty: noop, removeProperty: noop })
    const content = { style: style() }
    const listeners = {}
    const viewport = { offsetHeight: 1060, offsetWidth: 590, scrollTop: 0, dataset: {}, firstElementChild: {}, parentElement: null, querySelectorAll: () => [item], addEventListener: (name, fn) => { listeners[name] = fn }, removeEventListener: noop, removeAttribute: noop, getBoundingClientRect: () => ({ top: 50, left: 10, right: 10 + 590 * scale, bottom: 50 + 1060 * scale, width: 590 * scale, height: 1060 * scale }) }
    const forbiddenBounds = () => { throw Error('animated screen coordinates must not be measured') }
    const bounds = () => ({ left: 10 + 28 * scale, right: 10 + 328 * scale, top: 50 + (930 - viewport.scrollTop) * scale, bottom: 50 + (1030 - viewport.scrollTop) * scale, width: 300 * scale, height: 100 * scale })
    const bubble = { offsetLeft: 0, offsetTop: 0, offsetParent: null, getBoundingClientRect: forbiddenBounds }
    const forbidden = () => { throw Error('SVG screen geometry must not be used') }
    const svg = { getBoundingClientRect: forbidden, getCTM: forbidden, getScreenCTM: forbidden }
    const path = { ownerSVGElement: svg, closest: () => bubble, parentNode: { transform: { baseVal: { numberOfItems: 0 } } }, getAttribute: () => 'fixture', getTotalLength: () => 192, getPointAtLength: i => ({ x: 20, y: i / 192 * 110, matrixTransform() { return this } }), getCTM: forbidden, getScreenCTM: forbidden }
    const item = { offsetLeft: 28, offsetTop: 930, offsetHeight: 110, offsetParent: viewport, style: style(), dataset: { screenEdge: 'left' }, getBoundingClientRect: bounds, querySelector: selector => selector === '.incoming-message-content' ? content : selector === '.bubble-surface > g > path' ? path : null }
    bubble.offsetParent = item
    viewport.getBoundingClientRect = forbiddenBounds
    item.getBoundingClientRect = forbiddenBounds
    let cleanup
    const args = { useRef: value => ({ current: value }), useLayoutEffect: fn => { cleanup = fn() || cleanup }, getCornerSettings: () => settings, subscribeCornerSettings: () => noop, createCanvasCornerFlow: () => ({ available: false, disable: noop, dispose: noop }), document: { createElementNS: () => ({ classList: { add: noop }, setAttribute: noop, style: {}, remove: noop }) }, ResizeObserver: Observer, MutationObserver: Observer, requestAnimationFrame: () => 1, cancelAnimationFrame: noop, getComputedStyle: () => ({ left: '-0.5px', top: '-0.5px' }), DOMMatrix: Matrix, ...flow }
    new Function(...Object.keys(args), source + '; return useDeviceCornerInsets')(...Object.values(args))({ viewportRef: { current: viewport }, enabled: true, revision: 'test' })
    return { viewport, content, item, scroll: listeners.scroll, cleanup }
}
let reference
for (const scale of [.5, .8, 1, 1.2]) {
    const f = fixture(scale)
    const pose = [f.content.style.transform, f.item.style.transform]
    assert.ok(pose[0].includes('translate3d('), 'bottom bubble should follow the curve')
    if (reference) assert.deepEqual(pose, reference, 'phone scale must not change the inset')
    reference = pose
    f.viewport.scrollTop = 250
    f.scroll()
    assert.equal(f.content.style.transform, '', 'bubble above the curve must return to its original x')
    assert.equal(f.item.style.transform, '', 'bubble above the curve must return to full size')
    f.viewport.scrollTop = 0
    f.scroll()
    assert.deepEqual([f.content.style.transform, f.item.style.transform], reference, 'scrolling back must restore exactly the same pose')
    f.cleanup()
}
console.log('passed: identical corner positions at 4 phone scales; clean reset and reversal; no SVG screen geometry reads')

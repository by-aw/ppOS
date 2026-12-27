import assert from 'node:assert/strict'
import { after, before, test } from 'node:test'
import { createServer } from 'vite'

let server, physics, settings, grid
let frames = []
class ElementFixture {
    constructor(width = 130, height = 130) {
        this.offsetWidth = width
        this.offsetHeight = height
        this.offsetLeft = 0
        this.offsetTop = 0
        this.offsetParent = null
        this.firstElementChild = null
        this.parentElement = null
        this.dataset = {}
        this.isConnected = true
        this.paths = []
        this.style = { translate: '', scale: '', setProperty() {}, removeProperty() {} }
    }
    getAnimations() { return [] }
    getBoundingClientRect() {
        const [x = 0, y = 0] = this.style.translate.split(' ').map(v => parseFloat(v) || 0)
        return { x: this.offsetLeft + x, y: this.offsetTop + y, width: this.offsetWidth, height: this.offsetHeight }
    }
    animate(keyframes) {
        this.paths.push(keyframes)
        return { currentTime: 0, finished: new Promise(() => {}) }
    }
}
before(async () => {
    globalThis.HTMLElement = ElementFixture
    globalThis.getComputedStyle = node => ({ transform: 'none', translate: node.style.translate || 'none', scale: node.style.scale || 'none' })
    globalThis.requestAnimationFrame = callback => { frames.push(callback); return frames.length }
    globalThis.cancelAnimationFrame = () => {}
    server = await createServer({ configFile: false, cacheDir: 'node_modules/.tmp/pulse-physics-test-vite', server: { middlewareMode: true, hmr: false, watch: null }, appType: 'custom' })
    physics = await server.ssrLoadModule(process.env.PULSE_MODULE || '/src/os/system/home/launch/pulse/pulse-physics.ts')
    settings = (await server.ssrLoadModule('/src/os/system/home/launch/launch-settings.ts')).DEFAULT_LAUNCH_SETTINGS
    grid = (await server.ssrLoadModule('/src/os/system/home/home-layout.ts')).HOME_GRID
})
after(async () => { await server?.close() })

function returnPaths(times) {
    frames = []
    const root = new ElementFixture(590, 1060)
    root.parentElement = new ElementFixture(590, 1060)
    const nodes = grid.flatMap((row, y) => row.map((id, x) => {
        const node = new ElementFixture()
        node.dataset.icon = id
        node.offsetParent = root
        node.offsetLeft = (y % 2 === 0 ? 22 : 88) + x * 139
        node.offsetTop = 110 + y * 136
        node.firstElementChild = new ElementFixture()
        return node
    }))
    const dock = new ElementFixture(113, 57)
    dock.offsetParent = root
    dock.offsetLeft = 239
    dock.offsetTop = 975
    dock.firstElementChild = new ElementFixture(113, 57)
    nodes.push(dock)
    root.querySelectorAll = () => nodes
    const pressed = nodes.find(node => node.dataset.icon === 'calculator')
    const origin = { x: pressed.offsetLeft + 65, y: pressed.offsetTop + 65, size: 130, restSize: 130 }
    physics.pushPulse(root, pressed, origin, settings.pulse, settings.ios, 0)
    for (const now of times) {
        const pending = frames
        frames = []
        for (const callback of pending) callback(now)
    }
    physics.pullPulse(root, 'calculator', origin, settings.pulse, settings.ios)
    const paths = Object.fromEntries(nodes.filter(node => node !== pressed).map(node => [node.dataset.icon || 'dock', node.paths.at(-1)]))
    physics.stopPushPulse()
    return paths
}
const atRate = hz => Array.from({length: Math.ceil(1200 / (1000 / hz)) + 1}, (_, i) => i * (1000 / hz))

test('the actual pulse return paths are identical at 30, 60, and 120 Hz', () => {
    const baseline = returnPaths(atRate(60))
    assert.deepEqual(returnPaths(atRate(30)), baseline)
    assert.deepEqual(returnPaths(atRate(120)), baseline)
})
test('missed frames cannot change which side of calendar mail returns along', () => {
    assert.deepEqual(returnPaths([0, 16, 180, 196, 400, 750, 1200]), returnPaths(atRate(60)))
})
test('all recorded neighbors finish in their original grid slots', () => {
    for (const path of Object.values(returnPaths(atRate(60)))) {
        assert.equal(path.length, 65)
        assert.equal(path.at(-1).translate, '0px 0px')
    }
})

// Geometry must be sampled once per icon, not once for each return keyframe.
test('return preparation keeps computed-style reads bounded by the icon count', () => {
    const original = globalThis.getComputedStyle
    let reads = 0
    globalThis.getComputedStyle = (...args) => { reads++; return original(...args) }
    try {
        returnPaths(atRate(60))
        assert.ok(reads < 160, `expected fewer than 160 geometry reads, got ${reads}`)
    } finally {
        globalThis.getComputedStyle = original
    }
})

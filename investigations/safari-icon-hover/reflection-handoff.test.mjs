import assert from 'node:assert/strict'
import { after, before, test } from 'node:test'
import { createElement } from 'react'
import { renderToStaticMarkup } from 'react-dom/server'
import { createServer } from 'vite'

let server, AppIcon, LaunchSplash, fadeOutFrames, startReturn
before(async () => {
    server = await createServer({ configFile: false, cacheDir: 'node_modules/.tmp/reflection-test-vite', server: { middlewareMode: true, hmr: false, watch: null }, appType: 'custom' })
    AppIcon = (await server.ssrLoadModule('/src/os/icons/app-icon.tsx')).default
    LaunchSplash = (await server.ssrLoadModule('/src/os/system/home/launch/launch-splash.tsx')).default
    ;({ fadeOutFrames } = await server.ssrLoadModule('/src/os/system/home/launch/enter-motion.ts'))
    ;({ startReturn } = await server.ssrLoadModule('/src/os/system/home/launch/launch-motion.ts'))
})
after(async () => { await server?.close() })

function canonical(markup) {
    return markup.replace(/<link\b[^>]*>/g, '')
        .replace(/ data-launch-shell=""/g, '')
        .replace(/id="[^"]+"/g, 'id="mask"')
        .replace(/url\(#[^)]+\)/g, 'url(#mask)')
}
for (const id of ['phone', 'wallet', 'photos', 'calendar']) {
    test(`the ${id} closing artwork matches the actual grid artwork`, () => {
        const grid = renderToStaticMarkup(createElement(AppIcon, { id, className: 'size-full' }))
        const splash = renderToStaticMarkup(createElement(LaunchSplash, { icon: id, size: 130 }))
        assert.ok(canonical(splash).includes(canonical(grid)))
        assert.match(splash, /<img[^>]+data-launch-shell=""/)
        assert.doesNotMatch(splash, /<div[^>]+data-launch-shell/)
    })
}
test('reflection fades retain the configured 21 percent gloss opacity', () => {
    globalThis.getComputedStyle = () => ({ opacity: '0.21' })
    assert.deepEqual(fadeOutFrames({}), [{ opacity: '0.21' }, { opacity: 0 }])
})
test('the original icon stays hidden until the closing splash is removed', () => {
    globalThis.window = { matchMedia: () => ({ matches: false }) }
    const captured = []
    const properties = new Map()
    const icon = { dataset: { icon: 'phone' }, style: { scale: '0.96', setProperty: (key, value) => properties.set(key, value) }, animate: (frames, timing) => {
        const animation = { frames, timing }
        captured.push(animation)
        return animation
    } }
    const root = { hasAttribute: () => false, querySelectorAll: () => [icon], parentElement: { querySelector: () => null }, animate: () => ({}) }
    const animations = startReturn(root, 'phone', { x: 226, y: 175, size: 130, restSize: 130 })
    assert.equal(captured.length, 1)
    assert.deepEqual(captured[0].frames, [{ visibility: 'hidden' }, { visibility: 'hidden' }])
    assert.equal(captured[0].timing.fill, 'both')
    assert.ok(animations.includes(captured[0]))
    assert.equal(icon.style.scale, '1', 'handoff must reveal a full-size icon, not the frozen press scale')
    assert.equal(properties.get('--icon-press-duration'), '0ms', 'normalizing while hidden must not leave a scale transition running')
})

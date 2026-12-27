import { Profiler } from 'react'
import { createRoot } from 'react-dom/client'
import App from '../../src/App'
import { CONVERSATIONS } from '../../src/os/apps/messages/messages-data'
import '../../src/index.css'

// Isolated fixture: never append test messages to persisted user state.
CONVERSATIONS[0].messages = Array.from({ length: 240 }, (_, i) => ({
    id: `scroll-probe-${i}`, outgoing: i % 3 === 0,
    text: i % 4 === 0 ? `Message ${i}: a longer message to exercise wrapped bubbles while scrolling the conversation.` : `Message ${i}: hello there`,
}))
let measuring = false, rects = 0, writes = 0, commits = 0, renderMs = 0
const readRect = Element.prototype.getBoundingClientRect
Element.prototype.getBoundingClientRect = function () { if (measuring) rects++; return readRect.call(this) }
const setProperty = CSSStyleDeclaration.prototype.setProperty
CSSStyleDeclaration.prototype.setProperty = function (name, value, priority) {
    if (measuring && name === '--device-corner-inset') writes++
    return setProperty.call(this, name, value, priority)
}
async function run() {
    const history = document.querySelector<HTMLElement>('.messages-history')
    const result = document.querySelector('#result')!
    if (!history || measuring) { result.textContent = 'Open Messages → Avery first'; return }
    history.scrollTop = 0
    await new Promise<void>(resolve => requestAnimationFrame(() => requestAnimationFrame(() => resolve())))
    rects = writes = commits = renderMs = 0
    const times: number[] = []
    let start = 0, last = 0, events = 0
    const count = () => { events++ }
    history.addEventListener('scroll', count)
    measuring = true
    result.textContent = 'running'
    function frame(now: number) {
        start ||= now
        if (last) times.push(now - last)
        last = now
        history!.scrollTop = (now - start) * 2
        if (now - start < 3000) requestAnimationFrame(frame)
        else {
            measuring = false
            history!.removeEventListener('scroll', count)
            const sorted = [...times].sort((a, b) => a - b)
            result.textContent = JSON.stringify({ focus: document.hasFocus(), visibility: document.visibilityState,
                items: history!.querySelectorAll('[data-screen-edge]').length, events, rects, writes, commits,
                renderMs: +renderMs.toFixed(2), frames: times.length,
                p50: +sorted[Math.floor(sorted.length * .5)].toFixed(2),
                p95: +sorted[Math.floor(sorted.length * .95)].toFixed(2),
                over25: times.filter(t => t > 25).length }, null, 2)
        }
    }
    requestAnimationFrame(frame)
}
createRoot(document.querySelector('#root')!).render(<><Profiler id='app' onRender={(_, __, ms) => {
    if (measuring) { commits++; renderMs += ms }
}}><App /></Profiler><aside style={{ position: 'fixed', left: 10, top: 10, zIndex: 99999, background: 'white', padding: 12, font: '12px monospace', maxWidth: 280 }}>
    <button onClick={run}>measure chat scroll</button><pre id='result' style={{ whiteSpace: 'pre-wrap' }}>Open Messages → Avery, then measure.</pre>
</aside></>)

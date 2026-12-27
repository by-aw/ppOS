// Run from the app's Web Inspector console:
// import('/investigations/safari-icon-hover/close-probe.ts').then(m => m.traceClose())
export function traceClose() {
    const home = document.querySelector<HTMLElement>('.icon-grid-motion')?.parentElement
    const fov = document.querySelector<HTMLElement>('[data-fov-blur]')
    if (!home || !fov) throw new Error('Open the home screen first')
    let started = false
    const observer = new MutationObserver(() => {
        if (started || document.querySelector('.app-layer')?.getAttribute('data-phase') !== 'closing') return
        started = true
        observer.disconnect()
        const start = performance.now()
        let next = 0
        const rows: object[] = []
        function frame() {
            const elapsed = performance.now() - start
            if (elapsed >= next) {
                const h = getComputedStyle(home!)
                const f = getComputedStyle(fov!)
                const animations = (node: HTMLElement) => node.getAnimations().map(a => ({
                    state: a.playState,
                    replace: a.replaceState,
                    time: Math.round(Number(a.currentTime)),
                    end: a.effect?.getKeyframes().at(-1),
                }))
                const row = {
                    ms: Math.round(elapsed), phase: document.querySelector('.app-layer')?.getAttribute('data-phase') ?? 'home',
                    home: [h.filter, h.scale],
                    fov: [f.backdropFilter, f.getPropertyValue('--fov-reach'), f.visibility],
                    animations: [animations(home!), animations(fov!)],
                }
                rows.push(row)
                console.warn(JSON.stringify({ms:row.ms,phase:row.phase,home:row.home,fov:row.fov,counts:row.animations.map(a=>a.length)}))
                next += 100
            }
            if (elapsed < 2000) requestAnimationFrame(frame)
            else {
                const output = document.createElement('details')
                output.id = 'close-probe-output'
                output.style.cssText = 'position:fixed;bottom:8px;right:8px;z-index:99999;background:white;color:black;padding:10px;max-height:250px;max-width:500px;overflow:auto;font:11px monospace'
                const summary = document.createElement('summary')
                summary.textContent = 'close trace'
                const pre = document.createElement('pre')
                pre.textContent = JSON.stringify(rows, null, 2)
                output.append(summary, pre)
                document.querySelector('#close-probe-output')?.remove()
                document.body.append(output)
                ;(window as Window & { closeTrace?: object[] }).closeTrace = rows
            }
        }
        requestAnimationFrame(frame)
    })
    observer.observe(document.body, { subtree: true, attributes: true, attributeFilter: ['data-phase'] })
    const layer = document.querySelector<HTMLElement>('.app-layer')
    if (!layer) document.querySelector<HTMLElement>('[data-icon="mail"]')?.click()
    const closeWhenOpen = () => {
        if (document.querySelector('.app-layer')?.getAttribute('data-phase') !== 'open') return requestAnimationFrame(closeWhenOpen)
        setTimeout(() => document.querySelector('[aria-label="Go home"]')?.dispatchEvent(new KeyboardEvent('keydown', {key:'Enter', bubbles:true})), 100)
    }
    requestAnimationFrame(closeWhenOpen)
}

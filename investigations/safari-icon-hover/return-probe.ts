export function traceReturn(pauseAt?: number) {
    const ids = ['mail', 'calendar', 'health', 'wallet']
    const rows: object[] = []
    const observer = new MutationObserver(() => {
        const layer = document.querySelector<HTMLElement>('.app-layer')
        if (layer?.dataset.phase !== 'closing') return
        observer.disconnect()
        const home = document.querySelector<HTMLElement>('.icon-grid-motion')!.parentElement!
        for (const id of ids) {
            const node = home.querySelector<HTMLElement>(`[data-icon="${id}"]`)!
            const path = node.getAnimations().map(a=>a.effect!.getKeyframes()).find(keys=>keys.length===65)
            const row = { id, points: path?.filter((_,i)=>i%8===0).map(k=>[k.offset,k.translate]) }
            rows.push(row)
            console.warn(JSON.stringify(row))
        }
        ;(window as Window & { returnTrace?: object[] }).returnTrace = rows
        if (pauseAt !== undefined) {
            // Pause on a common logical time to compare the rendered paths.
            for (const animation of document.getAnimations()) {
                animation.pause()
                animation.currentTime = pauseAt
            }
        }
    })
    observer.observe(document.body,{subtree:true,attributes:true,attributeFilter:['data-phase']})
    if (!document.querySelector('.app-layer')) document.querySelector<HTMLElement>('[data-icon="calculator"]')?.click()
    function closeWhenOpen() {
        if (document.querySelector('.app-layer')?.getAttribute('data-phase') !== 'open') return requestAnimationFrame(closeWhenOpen)
        setTimeout(()=>document.querySelector('[aria-label="Go home"]')?.dispatchEvent(new KeyboardEvent('keydown',{key:'Enter',bubbles:true})), 100)
    }
    requestAnimationFrame(closeWhenOpen)
}

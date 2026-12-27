export function traceReflection(id = 'phone') {
    const observer = new MutationObserver(() => {
        const layer = document.querySelector('.app-layer')
        if (layer?.dataset.phase !== 'closing') return
        observer.disconnect()
        for (const animation of document.getAnimations()) {
            animation.pause()
            const end = Number(animation.effect.getComputedTiming().endTime)
            if (Number.isFinite(end)) animation.currentTime = Math.max(0, end - 0.01)
        }
        const splash = layer.querySelector('[data-launch-glyph]')
        for (const image of splash.querySelectorAll('img')) {
            const parent = image.parentElement
            console.warn(JSON.stringify({
                file:image.src.split('/').at(-1),blend:getComputedStyle(image).mixBlendMode,
                opacity:getComputedStyle(image).opacity,parent:parent.tagName,
                parentOpacity:getComputedStyle(parent).opacity,
                parentAnimations:parent.getAnimations().length,
                directShell:image.hasAttribute('data-launch-shell'),
            }))
        }
        window.reflectionLayer=layer
    })
    observer.observe(document.body,{subtree:true,attributes:true,attributeFilter:['data-phase']})
    document.querySelector(`[data-icon="${id}"]`).click()
    function close() {
        if (document.querySelector('.app-layer')?.dataset.phase !== 'open') return requestAnimationFrame(close)
        setTimeout(()=>document.querySelector('[aria-label="Go home"]').dispatchEvent(new KeyboardEvent('keydown',{key:'Enter',bubbles:true})),100)
    }
    requestAnimationFrame(close)
}

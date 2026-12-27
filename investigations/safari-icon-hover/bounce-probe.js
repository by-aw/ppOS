export function traceBounce(id = 'phone') {
    const icon = document.querySelector(`.icon-grid-motion [data-icon="${id}"]`)
    const start = performance.now()
    let lastPhase = ''
    let homeFrames = 0
    function frame() {
        const phase = document.querySelector('.app-layer')?.dataset.phase ?? 'home'
        if (phase !== lastPhase || phase === 'home' && homeFrames < 8) {
            console.warn(JSON.stringify({ms:Math.round(performance.now()-start),phase,scale:getComputedStyle(icon).scale,inlineScale:icon.style.scale,visibility:getComputedStyle(icon).visibility}))
            if (phase === 'home') homeFrames++
            lastPhase = phase
        }
        if (performance.now()-start < 1200)requestAnimationFrame(frame)
    }
    requestAnimationFrame(frame)
    document.querySelector('[aria-label="Go home"]').dispatchEvent(new KeyboardEvent('keydown',{key:'Enter',bubbles:true}))
}

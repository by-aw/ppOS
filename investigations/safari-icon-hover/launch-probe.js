export function traceLaunch() {
    const home = document.querySelector('.icon-grid-motion')?.parentElement
    const fov = document.querySelector('[data-fov-blur]')
    if (!home || !fov) throw new Error('Open the home screen first')
    const nativeAnimate = Element.prototype.animate
    const started = performance.now()
    const tracked = new Map()
    const rows = []
    const record = row => { rows.push(row); console.warn(JSON.stringify(row)) }
    Element.prototype.animate = function (...args) {
        const animation = nativeAnimate.apply(this,args)
        const kind = this === home ? 'home' : this === fov ? 'fov' : this.matches('.app-layer') ? 'app' : null
        if (kind) {
            tracked.set(kind,animation)
            record({event:'animate',kind,ms:Math.round(performance.now()-started),phase:document.querySelector('.app-layer')?.dataset.phase??'home'})
        }
        return animation
    }
    let captured = false
    function frame() {
        if (!captured && tracked.has('app')) {
            captured = true
            record({event:'first-app-frame',ms:Math.round(performance.now()-started),times:Object.fromEntries([...tracked].map(([name,a])=>[name,a.currentTime]))})
        }
        if(performance.now()-started<1200)requestAnimationFrame(frame)
        else {
            Element.prototype.animate=nativeAnimate
            window.launchTrace=rows
            console.warn(JSON.stringify({event:'done',viewport:[innerWidth,innerHeight],ua:navigator.userAgent}))
        }
    }
    requestAnimationFrame(frame)
    document.querySelector('[data-icon="wallet"]').click()
}

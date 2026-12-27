import { useEffect, useId, useRef, type PointerEvent } from 'react'
import { createComposePencil } from './compose-pencil-3d'

export type ComposePencilMotion = { canvas: HTMLCanvasElement; orbit: (progress: number, sheet: { width: number; height: number; radius: number }) => void; restore: (resume?: boolean) => void }

export default function ComposeButton({ onClick }: { onClick: (source: HTMLButtonElement, pencil: ComposePencilMotion | null) => void }) {
    const id = useId()
    const button = useRef<HTMLButtonElement>(null)
    const canvas = useRef<HTMLCanvasElement>(null)
    const volume = useRef<ReturnType<typeof createComposePencil> | null>(null)
    const dialogActive = useRef(false)
    const motion = useRef({ x: 0, y: 0, lift: 0, targetX: 0, targetY: 0, targetLift: 0, frame: 0, time: 0 })

    useEffect(() => {
        if (canvas.current) {
            try {
                volume.current = createComposePencil(canvas.current)
                const m = motion.current
                volume.current.render(m.lift, m.x, m.y)
            } catch {
                // Leave the paper usable if WebGL is unavailable.
            }
        }
        return () => {
            cancelAnimationFrame(motion.current.frame)
            volume.current?.dispose()
            volume.current = null
        }
    }, [])

    function animate(time: number) {
        const m = motion.current
        const blend = 1 - Math.exp(-Math.min(time - m.time || 16, 40) / 85)
        m.time = time
        m.x += (m.targetX - m.x) * blend
        m.y += (m.targetY - m.y) * blend
        m.lift += (m.targetLift - m.lift) * blend
        const settled = Math.abs(m.targetX - m.x) + Math.abs(m.targetY - m.y) + Math.abs(m.targetLift - m.lift) < .001
        if (settled) { m.x = m.targetX; m.y = m.targetY; m.lift = m.targetLift }
        button.current?.style.setProperty('--compose-x', String(m.x))
        button.current?.style.setProperty('--compose-y', String(m.y))
        button.current?.style.setProperty('--compose-lift', String(m.lift))
        if (volume.current) {
            volume.current.render(m.lift, m.x, m.y)
        }
        m.frame = settled ? 0 : requestAnimationFrame(animate)
    }

    function start() {
        if (dialogActive.current) return
        if (!motion.current.frame) {
            motion.current.time = 0
            motion.current.frame = requestAnimationFrame(animate)
        }
    }

    function aim(event: PointerEvent<HTMLButtonElement>) {
        if (event.pointerType === 'touch' || !window.matchMedia('(hover: hover) and (pointer: fine)').matches || window.matchMedia('(prefers-reduced-motion: reduce)').matches) return
        const bounds = event.currentTarget.getBoundingClientRect()
        const m = motion.current
        m.targetX = Math.max(-1, Math.min(1, (event.clientX - bounds.left) / bounds.width * 2 - 1))
        m.targetY = Math.max(-1, Math.min(1, (event.clientY - bounds.top) / bounds.height * 2 - 1))
        m.targetLift = 1
        start()
    }

    function reset() {
        const m = motion.current
        m.targetX = m.targetY = m.targetLift = 0
        start()
    }

    function launch(source: HTMLButtonElement) {
        dialogActive.current = true
        cancelAnimationFrame(motion.current.frame)
        motion.current.frame = 0
        onClick(source, canvas.current && volume.current ? {
            canvas: canvas.current,
            orbit: (progress, sheet) => volume.current?.renderOrbit(progress, sheet),
            restore: (resume = true) => {
                dialogActive.current = !resume
                const m = motion.current
                m.x = m.y = m.lift = m.targetX = m.targetY = m.targetLift = 0
                source.style.setProperty('--compose-x', '0')
                source.style.setProperty('--compose-y', '0')
                source.style.setProperty('--compose-lift', '0')
                volume.current?.render(0, 0, 0)
            },
        } : null)
        if (!volume.current) dialogActive.current = false
    }

    return <button ref={button} type='button' className='new-message' aria-label='New message' onClick={event => launch(event.currentTarget)}
        onPointerEnter={aim} onPointerMove={aim} onPointerLeave={reset} onPointerCancel={reset}>
        <svg className="compose-art" aria-hidden="true" overflow="visible" width="175" height="167.265" viewBox="0 0 175 167.265" fill="none" xmlns="http://www.w3.org/2000/svg">
        <g className="compose-body" filter={"url(#" + id + "-filter0_d_0_4)"}>
        <rect x="33" y="36.2651" width="109" height="83" rx="26" fill="white"/>
        <g>
        <rect x="33" y="36.2651" width="109" height="83" rx="26" fill={"url(#" + id + "-pattern0_0_4)"}/>
        <rect x="33.5" y="36.7651" width="108" height="82" rx="25.5" stroke={"url(#" + id + "-paint0_linear_0_4)"} strokeOpacity="0.1"/>
        </g>
        <g>
        <mask id={id + "-mask0_0_4"} style={{ maskType: 'alpha' }} maskUnits="userSpaceOnUse" x="33" y="36" width="109" height="84">
        <rect x="33" y="36.2651" width="109" height="83" rx="26" fill="#D9D9D9"/>
        </mask>
        <g mask={"url(#" + id + "-mask0_0_4)"}>
        <g className="compose-reflection" opacity="0.17" filter={"url(#" + id + "-filter1_f_0_4)"}>
        <path d="M117.78 31.3418C118.905 30.1948 120.747 30.1771 121.894 31.3022L136.431 45.5622C137.578 46.6873 137.596 48.5291 136.471 49.6761L110.75 75.8965C108.264 78.431 105.064 80.1471 101.577 80.8158L88.4721 83.3291C86.4762 83.7118 84.7129 81.9821 85.0572 79.9792L87.3178 66.8281C87.9192 63.3291 89.5734 60.0967 92.0596 57.5622L117.78 31.3418Z" fill="#B4EB5F"/>
        </g>
        <g className="compose-reflection" opacity="0.17" filter={"url(#" + id + "-filter2_f_0_4)"}>
        <path d="M117.78 31.3418C118.905 30.1948 120.747 30.1771 121.894 31.3022L136.431 45.5622C137.578 46.6873 137.596 48.5291 136.471 49.6761L110.75 75.8965C108.264 78.431 105.064 80.1471 101.578 80.8158L88.4723 83.3291C86.4764 83.7118 84.7131 81.9821 85.0574 79.9792L87.318 66.8281C87.9194 63.3291 89.5736 60.0967 92.0598 57.5622L117.78 31.3418Z" fill="#B4EB5F"/>
        </g>
        </g>
        </g>
        </g>
        <defs>
        <filter id={id + "-filter0_d_0_4"} x="0" y="4.76837e-07" width="175" height="167.265" filterUnits="userSpaceOnUse" colorInterpolationFilters="sRGB">
        <feFlood floodOpacity="0" result="BackgroundImageFix"/>
        <feColorMatrix in="SourceAlpha" type="matrix" values="0 0 0 0 0 0 0 0 0 0 0 0 0 0 0 0 0 0 127 0" result="hardAlpha"/>
        <feOffset dy="15"/>
        <feGaussianBlur stdDeviation="16.5"/>
        <feComposite in2="hardAlpha" operator="out"/>
        <feColorMatrix type="matrix" values="0 0 0 0 0 0 0 0 0 0 0 0 0 0 0 0 0 0 0.06 0"/>
        <feBlend mode="normal" in2="BackgroundImageFix" result="effect1_dropShadow_0_4"/>
        <feBlend mode="normal" in="SourceGraphic" in2="effect1_dropShadow_0_4" result="shape"/>
        </filter>
        <filter id={id + "-filter1_f_0_4"} x="63.0139" y="8.46984" width="96.2891" height="96.9127" filterUnits="userSpaceOnUse" colorInterpolationFilters="sRGB">
        <feFlood floodOpacity="0" result="BackgroundImageFix"/>
        <feBlend mode="normal" in="SourceGraphic" in2="BackgroundImageFix" result="shape"/>
        <feGaussianBlur stdDeviation="2.5" result="effect1_foregroundBlur_0_4"/>
        </filter>
        <filter id={id + "-filter2_f_0_4"} x="63.0141" y="8.46984" width="96.2891" height="96.9127" filterUnits="userSpaceOnUse" colorInterpolationFilters="sRGB">
        <feFlood floodOpacity="0" result="BackgroundImageFix"/>
        <feBlend mode="normal" in="SourceGraphic" in2="BackgroundImageFix" result="shape"/>
        <feGaussianBlur stdDeviation="5" result="effect1_foregroundBlur_0_4"/>
        </filter>
        <linearGradient id={id + "-paint0_linear_0_4"} x1="87.5" y1="36.2651" x2="87.5" y2="119.265" gradientUnits="userSpaceOnUse">
        <stop stopOpacity="0"/>
        <stop offset="1"/>
        </linearGradient>
        <pattern id={id + "-pattern0_0_4"} patternUnits="userSpaceOnUse" patternTransform="matrix(6.1608 0 0 12.3216 33 36.2651)" preserveAspectRatio="none" viewBox="0 0 36.24 72.48" width="1" height="1">
        <use href={"#" + id + "-pattern0_0_4_inner"} transform="translate(-36.24 0)"/>
        <g id={id + "-pattern0_0_4_inner"}>
        <rect width="8" height="8" fill="#D9D9D9"/>
        </g>
        <use href={"#" + id + "-pattern0_0_4_inner"} transform="translate(-18.12 36.24)"/>
        <use href={"#" + id + "-pattern0_0_4_inner"} transform="translate(18.12 36.24)"/>
        </pattern></defs>
        </svg>
        <canvas ref={canvas} className="compose-volume" aria-hidden="true" />

    </button>
}

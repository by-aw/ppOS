import { useId, useLayoutEffect, useRef, type RefObject } from 'react'

const PAGE =
    'M0 3.5C0 2.09554 0 1.39331 0.337061 0.88886C0.482978 0.670479 0.670479 0.482978 0.88886 0.337061C1.39331 0 2.09554 0 3.5 0H331.5C332.904 0 333.607 0 334.111 0.337061C334.33 0.482978 334.517 0.670479 334.663 0.88886C335 1.39331 335 2.09554 335 3.5V55.9756C335 113.559 335 142.35 321.181 163.032C315.198 171.986 307.51 179.673 298.557 185.656C277.874 199.476 249.083 199.476 191.5 199.476H145.25C86.9648 199.476 57.8222 199.476 36.8877 185.488C27.8249 179.432 20.0436 171.651 13.988 162.588C0 141.653 0 112.511 0 54.2256V3.5Z'

const DOTS = [
    { x: 83.09, y: 201.31, fill: '#9DF23B', opacity: 0.56 },
    { x: 107, y: 198.99, fill: '#F6029E' },
    { x: 216.54, y: 198.47, fill: '#9DF23B', opacity: 0.56 },
    { x: 354.53, y: 198.99, fill: '#9DF23B', opacity: 0.56 },
    { x: 326.53, y: 211.01, fill: '#F6029E' },
    { x: 195.01, y: 230.53, fill: '#FFEE00' },
    { x: 87.25, y: 279.31, fill: '#9DF23B', opacity: 0.56 },
    { x: 371.55, y: 267.01, fill: '#FFEE00' },
    { x: 306.31, y: 298.75, fill: '#9DF23B', opacity: 0.56 },
    { x: 267.68, y: 317.21, fill: '#F6029E' },
    { x: 123.77, y: 347.61, fill: '#FFEE00' },
    { x: 330.56, y: 364.46, fill: '#F6029E' },
] as const

const VIEW_BOX = 510
const IDLE_FRAMES = 12

function toViewBox(transform: string, width: number) {
    if (transform === 'none' || width === 0) return 'none'
    const { a, b, c, d, e, f } = new DOMMatrixReadOnly(transform)
    const unit = VIEW_BOX / width
    return `matrix(${a}, ${b}, ${c}, ${d}, ${e * unit}, ${f * unit})`
}

export default function CalendarDots({ source }: { source: RefObject<HTMLImageElement | null> }) {
    const maskId = useId()
    const maskRef = useRef<SVGGElement>(null)

    useLayoutEffect(() => {
        const glyph = source.current
        const mask = maskRef.current
        if (!glyph || !mask) return

        let frame = 0
        let idle = 0
        let applied = ''
        const tick = () => {
            const next = toViewBox(getComputedStyle(glyph).transform, glyph.offsetWidth)
            if (next !== applied) {
                mask.style.transform = next
                applied = next
                idle = 0
            } else {
                idle += 1
            }
            if (idle < IDLE_FRAMES) frame = requestAnimationFrame(tick)
        }
        tick()
        return () => cancelAnimationFrame(frame)
    })

    return (
        <svg viewBox={`0 0 ${VIEW_BOX} ${VIEW_BOX}`} className='pointer-events-none absolute inset-0 size-full overflow-visible' style={{ zIndex: 4 }}>
            <mask id={maskId} maskUnits='userSpaceOnUse'>
                <g ref={maskRef} style={{ transformOrigin: 'center', transformBox: 'view-box' }}>
                    <path transform='translate(87.266 212.718)' d={PAGE} fill='white' />
                </g>
            </mask>
            <g mask={`url(#${maskId})`}>
                {DOTS.map((dot) => (
                    <circle
                        key={`${dot.x}-${dot.y}`}
                        cx={dot.x + 28}
                        cy={dot.y + 28}
                        r={28}
                        fill={dot.fill}
                        fillOpacity={'opacity' in dot ? dot.opacity : undefined}
                        style={{ mixBlendMode: 'multiply' }}
                    />
                ))}
            </g>
        </svg>
    )
}

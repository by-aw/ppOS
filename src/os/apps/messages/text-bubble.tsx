import { useId, useRef } from 'react'
import { useElementSize } from '../../ui/surface/use-element-size'
import { bubblePath, bubbleProfile, bubbleOutline } from './bubble-path'
import { useTightBubble } from './use-tight-bubble'

export default function TextBubble({ text, outgoing = false, showTail = true }: { text?: string; outgoing?: boolean; showTail?: boolean }) {
    const ref = useRef<HTMLDivElement>(null)
    useTightBubble(ref, text)
    const size = useElementSize(ref, true)
    const id = useId()

    return <div ref={ref} className={`message-bubble ${outgoing ? 'outgoing' : 'incoming'}`}>
        {size && <BubbleSurface width={size.width} height={size.height} outgoing={outgoing} showTail={showTail} id={id} />}
        {/* Keep the final word pair together without browser-specific pretty wrapping. */}
        <span>{text?.replace(/(\S+)\s+(\S+)\s*$/, '$1\u00a0$2')}</span>
    </div>
}

export function BubbleSurface({ width, height, outgoing = true, showTail = true, id }: { width: number; height: number; outgoing?: boolean; showTail?: boolean; id: string }) {
    const gradient = `${id}-gradient`
    const glow = `${id}-glow`
    const profile = bubbleProfile(height)
    return (<svg aria-hidden className='bubble-surface' width={width + 1} height={height + profile.filterExtra - 12} viewBox={`0 0 ${width + 1} ${height + profile.filterExtra - 12}`}>
            <defs>
                <linearGradient id={gradient} x1='0' y1='0' x2='0' y2={height + (profile.gradientEnd - profile.bodyHeight)} gradientUnits='userSpaceOnUse'>
                    <stop stopColor='#DCFFA5' />
                    <stop offset='.824994' stopColor='#9BFF00' />
                    <stop offset='.936323' stopColor='#CDFF80' />
                </linearGradient>
                <filter id={glow} x='0' y='-12' width={width + 1} height={height + profile.filterExtra} filterUnits='userSpaceOnUse' colorInterpolationFilters='sRGB'>
                    <feFlood floodOpacity='0' result='background' />
                    <feBlend in='SourceGraphic' in2='background' result='shape' />
                    <feColorMatrix in='SourceAlpha' type='matrix' values='0 0 0 0 0 0 0 0 0 0 0 0 0 0 0 0 0 0 127 0' result='hardAlpha' />
                    <feOffset dy='-1.43373' />
                    <feGaussianBlur stdDeviation='1.98931' />
                    <feComposite in2='hardAlpha' operator='arithmetic' k2='-1' k3='1' />
                    <feColorMatrix type='matrix' values='0 0 0 0 1 0 0 0 0 1 0 0 0 0 1 0 0 0 0.56 0' />
                    <feBlend in2='shape' result='rim' />
                    <feColorMatrix in='SourceAlpha' type='matrix' values='0 0 0 0 0 0 0 0 0 0 0 0 0 0 0 0 0 0 127 0' result='hardAlpha' />
                    <feOffset dy='-12' />
                    <feGaussianBlur stdDeviation='7' />
                    <feComposite in2='hardAlpha' operator='arithmetic' k2='-1' k3='1' />
                    <feColorMatrix type='matrix' values='0 0 0 0 1 0 0 0 0 1 0 0 0 0 1 0 0 0 0.49 0' />
                    <feBlend in2='rim' />
                </filter>
            </defs>
            <g transform={outgoing ? undefined : `translate(${width + 1} 0) scale(-1 1)`}>
                <path d={bubblePath(width, height, showTail)} fill={outgoing ? `url(#${gradient})` : '#ebebeb'} filter={outgoing ? `url(#${glow})` : undefined} />
                {outgoing && (showTail && width + 1 >= 2 * profile.cap ? <path d={bubbleOutline(width, height)} fill='#639614' fillOpacity='.46' /> : <path d={bubblePath(width, height, showTail)} fill='none' stroke='#639614' strokeOpacity='.46' strokeWidth='1' />)}
            </g>
        </svg>)
}

import { Fragment, useId } from 'react'
import type { DropShadow } from './materials'
import type { ElementSize } from './use-element-size'

const FILTER_BLEED = 300

interface SquircleShadowProps {
    path: string
    size: ElementSize
    shadows: readonly DropShadow[]
}

export default function SquircleShadow({ path, size, shadows }: SquircleShadowProps) {
    const id = useId()

    return (
        <svg aria-hidden className='pointer-events-none absolute inset-0 size-full overflow-visible'>
            <filter
                id={id}
                filterUnits='userSpaceOnUse'
                x={-FILTER_BLEED}
                y={-FILTER_BLEED}
                width={size.width + FILTER_BLEED * 2}
                height={size.height + FILTER_BLEED * 2}
                colorInterpolationFilters='sRGB'
            >
                {shadows.map((shadow, index) => (
                    <Fragment key={index}>
                        <feOffset in='SourceAlpha' dx={shadow.x} dy={shadow.y} result={`offset-${index}`} />
                        <feGaussianBlur in={`offset-${index}`} stdDeviation={shadow.radius / 2} result={`blur-${index}`} />
                        <feFlood floodColor={shadow.color} floodOpacity={shadow.opacity} result={`color-${index}`} />
                        <feComposite in={`color-${index}`} in2={`blur-${index}`} operator='in' result={`tint-${index}`} />
                        <feComposite in={`tint-${index}`} in2='SourceAlpha' operator='out' result={`shadow-${index}`} />
                    </Fragment>
                ))}
                <feMerge>
                    {shadows.map((_, index) => (
                        <feMergeNode key={index} in={`shadow-${index}`} />
                    ))}
                </feMerge>
            </filter>
            <path d={path} filter={`url(#${id})`} />
        </svg>
    )
}

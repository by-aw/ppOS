import { generatePath, type SmoothCornerOptions } from '@lisse/core'
import { useSmoothCorners } from '@lisse/react'
import { useMemo, useRef, type ReactNode } from 'react'
import { cn } from '../../../lib/cn'
import { PILL_CORNERS } from '../../../lib/squircle'
import type { Material } from './materials'
import SquircleShadow from './squircle-shadow'
import { useElementSize } from './use-element-size'

interface SurfaceProps {
    material: Material
    corners?: SmoothCornerOptions
    className?: string
    children?: ReactNode
}

export default function Surface({ material, corners = PILL_CORNERS, className, children }: SurfaceProps) {
    const rootRef = useRef<HTMLDivElement>(null)
    const blurRef = useRef<HTMLDivElement>(null)
    const size = useElementSize(rootRef)
    const path = useMemo(() => size && generatePath(size.width, size.height, corners), [size, corners])
    useSmoothCorners(blurRef, corners, { autoEffects: false })

    return (
        <div ref={rootRef} className={cn('relative', className)}>
            <div ref={blurRef} aria-hidden className={cn('absolute inset-0', material.blur)}>
                {material.fills.map((fill) => (
                    <span key={fill} className={cn('absolute inset-0', fill)} />
                ))}
            </div>
            {size && path && <SquircleShadow path={path} size={size} shadows={material.shadows} />}
            <div className='relative flex size-full items-center justify-center'>{children}</div>
        </div>
    )
}

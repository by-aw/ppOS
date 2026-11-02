import type { CSSProperties, ReactNode } from 'react'
import { cn } from '../../../lib/cn'
import type { Size } from './stage-layout'
import { useFitScale } from './use-fit-scale'

interface ScaledStageProps {
    fit: Size
    stage: Size
    maxScale?: number
    className: string
    style?: CSSProperties
    children: ReactNode
}

export default function ScaledStage({ fit, stage, maxScale, className, style, children }: ScaledStageProps) {
    const { ref, scale } = useFitScale<HTMLElement>(fit, maxScale)

    return (
        <main ref={ref} className={cn('flex h-dvh w-full items-center justify-center overflow-hidden', className)} style={style}>
            <div className='relative shrink-0' style={{ width: stage.width * scale, height: stage.height * scale }}>
                <div
                    className='absolute top-0 left-0 origin-top-left'
                    style={{ width: stage.width, height: stage.height, transform: `scale(${scale})` }}
                >
                    {children}
                </div>
            </div>
        </main>
    )
}

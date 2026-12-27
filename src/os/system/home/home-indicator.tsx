import type { KeyboardEvent, PointerEvent } from 'react'
import { cn } from '../../../lib/cn'

type HomeIndicatorProps = {
    pressed: boolean
    revealOnHover: boolean
    onPointerDown: (event: PointerEvent<HTMLButtonElement>) => void
    onKeyDown: (event: KeyboardEvent<HTMLButtonElement>) => void
}

export default function HomeIndicator({ pressed, revealOnHover, onPointerDown, onKeyDown }: HomeIndicatorProps) {
    return (
        <div data-home-indicator className='group absolute inset-x-0 bottom-0 z-20 h-12'>
            <div aria-hidden className='pointer-events-none flex h-full items-end justify-center pb-[23px]'>
                <span
                    data-pressed={pressed ? '' : undefined}
                    className={cn(
                        'h-2.5 w-55 rounded-full bg-black/40 transition-[transform,background-color,opacity] duration-200 ease-out data-pressed:scale-x-110 data-pressed:bg-black/55',
                        revealOnHover ? 'opacity-0 group-hover:opacity-100 group-focus-within:opacity-100' : 'invisible',
                    )}
                />
            </div>
            <button
                type='button'
                aria-label='Go home'
                onPointerDown={onPointerDown}
                onKeyDown={onKeyDown}
                className='absolute inset-0 cursor-pointer touch-none'
            />
        </div>
    )
}

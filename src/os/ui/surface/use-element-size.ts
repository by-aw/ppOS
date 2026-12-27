import { useLayoutEffect, useState, type RefObject } from 'react'

export interface ElementSize {
    width: number
    height: number
}

export function useElementSize(ref: RefObject<HTMLElement | null>, beforePaint = false) {
    const [size, setSize] = useState<ElementSize | null>(null)

    useLayoutEffect(() => {
        const element = ref.current
        if (!element) return

        const update = (width: number, height: number) => {
            setSize((previous) => (previous?.width === width && previous.height === height ? previous : { width, height }))
        }
        if (beforePaint) {
            const style = getComputedStyle(element)
            const extra = (names: string[]) => names.reduce((sum, name) => sum + (parseFloat(style.getPropertyValue(name)) || 0), 0)
            const contentBox = style.boxSizing !== 'border-box'
            update(
                parseFloat(style.width) + (contentBox ? extra(['padding-left', 'padding-right', 'border-left-width', 'border-right-width']) : 0),
                parseFloat(style.height) + (contentBox ? extra(['padding-top', 'padding-bottom', 'border-top-width', 'border-bottom-width']) : 0),
            )
        }
        const observer = new ResizeObserver(([entry]) => {
            const { inlineSize: width, blockSize: height } = entry.borderBoxSize[0]
            update(width, height)
        })
        observer.observe(element)

        return () => observer.disconnect()
    }, [ref, beforePaint])

    return size
}

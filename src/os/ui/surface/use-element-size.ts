import { useLayoutEffect, useState, type RefObject } from 'react'

export interface ElementSize {
    width: number
    height: number
}

export function useElementSize(ref: RefObject<HTMLElement | null>) {
    const [size, setSize] = useState<ElementSize | null>(null)

    useLayoutEffect(() => {
        const element = ref.current
        if (!element) return

        const observer = new ResizeObserver(([entry]) => {
            const { inlineSize: width, blockSize: height } = entry.borderBoxSize[0]
            setSize((previous) => (previous?.width === width && previous.height === height ? previous : { width, height }))
        })
        observer.observe(element)

        return () => observer.disconnect()
    }, [ref])

    return size
}

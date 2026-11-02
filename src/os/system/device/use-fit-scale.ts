import { useLayoutEffect, useRef, useState } from 'react'
import type { Size } from './stage-layout'

export function useFitScale<T extends HTMLElement>({ width, height }: Size, maxScale = Infinity) {
    const ref = useRef<T>(null)
    const [scale, setScale] = useState(0)

    useLayoutEffect(() => {
        const element = ref.current
        if (!element) return
        const fit = (bounds: { width: number; height: number }) =>
            setScale(Math.min(bounds.width / width, bounds.height / height, maxScale))
        fit(element.getBoundingClientRect())
        const observer = new ResizeObserver(([entry]) => fit(entry.contentRect))
        observer.observe(element)
        return () => observer.disconnect()
    }, [width, height, maxScale])

    return { ref, scale }
}

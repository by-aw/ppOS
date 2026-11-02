import { type RefObject, useEffect, useState } from 'react'
import {
    BACKDROP_ATTRIBUTE,
    INCOMING_ATTRIBUTE,
    INCOMING_STATE,
    detectStatusbarTone,
    probeStatusbarTone,
    type StatusbarTone,
} from './backdrop-tone'

const OBSERVED_ATTRIBUTES = ['class', 'style', 'src', BACKDROP_ATTRIBUTE, INCOMING_ATTRIBUTE]
const CAPTURED_EVENTS = ['load', 'scroll', 'transitionend', 'animationend'] as const

export function useStatusbarTone(ref: RefObject<HTMLElement | null>) {
    const [tone, setTone] = useState<StatusbarTone>('dark')

    useEffect(() => {
        const statusbar = ref.current
        const root = statusbar?.parentElement
        if (!statusbar || !root) return

        let frame = 0
        let incomingTone: StatusbarTone | null = null

        const findIncoming = () => root.querySelector<HTMLElement>(`[${INCOMING_ATTRIBUTE}]`)

        const primeIncoming = () => {
            const incoming = findIncoming()
            if (!incoming) incomingTone = null
            else incomingTone ??= probeStatusbarTone(statusbar, incoming)
            return incoming
        }

        const detect = () => {
            const incoming = primeIncoming()
            if (!incoming) return detectStatusbarTone(statusbar)
            return incoming.getAttribute(INCOMING_ATTRIBUTE) === INCOMING_STATE.active ? incomingTone : null
        }

        const update = () => {
            primeIncoming()
            cancelAnimationFrame(frame)
            frame = requestAnimationFrame(() => {
                const next = detect()
                if (next) setTone(next)
            })
        }
        const handleMutations = (records: MutationRecord[]) => {
            if (records.some((record) => !statusbar.contains(record.target))) update()
        }

        const mutationObserver = new MutationObserver(handleMutations)
        mutationObserver.observe(root, {
            subtree: true,
            childList: true,
            attributes: true,
            attributeFilter: OBSERVED_ATTRIBUTES,
        })
        const resizeObserver = new ResizeObserver(update)
        resizeObserver.observe(root)
        CAPTURED_EVENTS.forEach((event) => root.addEventListener(event, update, true))
        update()

        return () => {
            cancelAnimationFrame(frame)
            mutationObserver.disconnect()
            resizeObserver.disconnect()
            CAPTURED_EVENTS.forEach((event) => root.removeEventListener(event, update, true))
        }
    }, [ref])

    return tone
}

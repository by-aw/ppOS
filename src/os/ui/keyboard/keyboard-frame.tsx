import { createContext, useContext, type ReactNode, type RefObject } from 'react'
import './keyboard-frame.css'

const KeyboardFrameContext = createContext<RefObject<HTMLDivElement | null> | null>(null)

export function KeyboardFrame({ host, children }: { host: RefObject<HTMLDivElement | null>; children: ReactNode }) {
    return <KeyboardFrameContext.Provider value={host}>{children}</KeyboardFrameContext.Provider>
}

export function useKeyboardFrame() {
    return useContext(KeyboardFrameContext)
}

import { useRef, type ButtonHTMLAttributes, type CSSProperties, type ReactNode } from 'react'
import { useKeyboardDismiss, type KeyboardDismissHandlers } from '../keyboard/use-keyboard-dismiss'
import Surface from '../surface/surface'
import { GLASS_MATERIAL } from '../surface/materials'
import './system-ui.css'

const ROOT = '/assets/system/'

/** Figma exports include their shadow bleed; keep their intrinsic SVG geometry. */
export function SystemArt({ file, x = 0, y = 0, style }: { file: string; x?: number; y?: number; style?: CSSProperties }) {
    return <img aria-hidden alt='' draggable={false} src={ROOT + file} className='system-art' style={{ left: x, top: y, ...style }} />
}

export function GlassButton({ children, className = '', ...props }: ButtonHTMLAttributes<HTMLButtonElement>) {
    return <button type='button' {...props} className={`system-button ${className}`}>
        <Surface material={GLASS_MATERIAL} className='size-full rounded-full'>{children}</Surface>
    </button>
}

export function SystemToolbar({ leading, children, trailing, className = '' }: { leading: ReactNode; children: ReactNode; trailing: ReactNode; className?: string }) {
    return <header className={`system-toolbar ${className}`}><div>{leading}</div><h1>{children}</h1><div>{trailing}</div></header>
}

export function SystemFooter({ children, className = '', ...handlers }: { children: ReactNode; className?: string } & KeyboardDismissHandlers) {
    const surface = useRef<HTMLElement>(null)
    const dismiss = useKeyboardDismiss(surface, handlers)
    return <footer ref={surface} {...dismiss} data-swipe-dismiss={handlers.onDismiss ? '' : undefined} className={`system-footer ${className}`}>{children}</footer>
}

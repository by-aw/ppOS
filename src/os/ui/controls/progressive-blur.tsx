import type { CSSProperties } from 'react'
import './progressive-blur.css'

export default function ProgressiveBlur({ direction, className = '' }: { direction: 'top' | 'bottom'; className?: string }) {
    return <div aria-hidden className={`progressive-blur ${className}`} style={{
        '--blur-direction': `to ${direction}`,
        '--blur-inset-top': direction === 'top' ? '1' : '0',
        '--blur-inset-bottom': direction === 'bottom' ? '1' : '0',
    } as CSSProperties}>
        {[2, 4, 8, 16, 24].map((radius, index) => <span key={radius} style={{
            '--blur-radius': `${radius}px`,
            '--blur-start': `${index * 15}%`,
            '--blur-end': `${index * 15 + 30}%`,
        } as CSSProperties} />)}
    </div>
}

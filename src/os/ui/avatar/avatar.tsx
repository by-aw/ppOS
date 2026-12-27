import type { CSSProperties } from 'react'
import IconArt from '../../icons/icon-art'
import { SHELL } from '../../icons/shell'
import './avatar.css'

type AvatarProps = { src?: string; name: string; color?: string; size?: number; group?: boolean }

export default function Avatar({ src, name, color = '#ffffff', size = 112, group = false }: AvatarProps) {
    return <span className={`system-avatar${group ? ' system-avatar-group' : ''}`} style={{ width: size, height: size, '--avatar-color': color } as CSSProperties}>
        <span className='avatar-artboard' style={{ transform: `scale(${size / 112})` }}>
            <span className='avatar-shadow' style={src && !group ? { backgroundImage: `url(${src})` } : undefined} />
            <span className='avatar-face'>
                {group && src && <img className='avatar-group-reflection' src={src} alt='' aria-hidden />}
                {src ? <img className='avatar-photo' src={src} alt={name} /> : <span role='img' aria-label={name} className='avatar-initial'>{name[0]}</span>}
                <span className='avatar-reflections' aria-hidden>
                    <IconArt layer={SHELL.gloss} />
                    <IconArt layer={SHELL.highlight} />
                    <IconArt layer={SHELL.rimMono} />
                </span>
            </span>
        </span>
    </span>
}

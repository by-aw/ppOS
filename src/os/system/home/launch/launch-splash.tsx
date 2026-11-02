import { useMemo } from 'react'
import IconArt from '../../../icons/icon-art'
import type { AppIconId } from '../../../icons/types'
import { useIconAppearance } from '../../../icons/tweaks/use-icon-appearance'
import { SCREEN_HEIGHT, SCREEN_WIDTH } from '../../device/dimensions'

export const SPLASH_SELECTOR = '[data-launch-splash]'
export const SPLASH_GLYPH_SELECTOR = '[data-launch-glyph]'
export const SPLASH_SHELL_SELECTOR = '[data-launch-shell]'

type LaunchSplashProps = {
    icon: AppIconId
    size: number
}

export default function LaunchSplash({ icon, size }: LaunchSplashProps) {
    const { background, layers } = useIconAppearance(icon)
    const backgroundStyle = useMemo(() => ({ background }), [background])
    const glyphStyle = useMemo(
        () => ({ width: size, height: size, left: (SCREEN_WIDTH - size) / 2, top: (SCREEN_HEIGHT - size) / 2 }),
        [size],
    )

    return (
        <div data-launch-splash className='pointer-events-none absolute inset-0' style={backgroundStyle}>
            <div data-launch-glyph className='absolute isolate overflow-hidden rounded-full' style={glyphStyle}>
                <div className='absolute inset-[-16%]' style={backgroundStyle} />
                {layers.map((layer, index) => (
                    <div key={index} data-launch-shell={layer.shell ? '' : undefined} className='absolute inset-0'>
                        <IconArt layer={layer} />
                    </div>
                ))}
            </div>
        </div>
    )
}

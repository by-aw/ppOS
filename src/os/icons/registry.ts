import { appMarket } from './specs/app-market'
import { books } from './specs/books'
import { build } from './specs/build'
import { calculator } from './specs/calculator'
import { calendar } from './specs/calendar'
import { camera } from './specs/camera'
import { clock } from './specs/clock'
import { health } from './specs/health'
import { internet } from './specs/internet'
import { mail } from './specs/mail'
import { messages } from './specs/messages'
import { music } from './specs/music'
import { notes } from './specs/notes'
import { phone } from './specs/phone'
import { photos } from './specs/photos'
import { videoCall } from './specs/video-call'
import { wallet } from './specs/wallet'
import { weather } from './specs/weather'
import type { AppIconId, AppIconSpec } from './types'

export const APP_ICONS: Record<AppIconId, AppIconSpec> = {
    camera,
    phone,
    messages,
    internet,
    weather,
    clock,
    'video-call': videoCall,
    books,
    build,
    notes,
    photos,
    'app-market': appMarket,
    wallet,
    mail,
    calendar,
    music,
    calculator,
    health,
}

import { FRAME_INSET, SCREEN_HEIGHT, SCREEN_WIDTH } from './dimensions'

export interface Size {
    width: number
    height: number
}

const STAGE_PADDING = 48

export const DESKTOP_QUERY = '(min-width: 48rem)'

export const SCREEN_SIZE: Size = { width: SCREEN_WIDTH, height: SCREEN_HEIGHT }

export const FRAMED_FIT: Size = {
    width: SCREEN_WIDTH + FRAME_INSET.left + FRAME_INSET.right + STAGE_PADDING * 2,
    height: SCREEN_HEIGHT + FRAME_INSET.top + FRAME_INSET.bottom + STAGE_PADDING * 2,
}

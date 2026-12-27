import { useState } from 'react'
import IconArt from '../../icons/icon-art'
import { SHELL } from '../../icons/shell'
import { SystemArt } from '../controls/system-controls'
import './system-keyboard.css'

type KeyboardProps = { onInsert: (text: string) => void; onDelete: () => void; onSubmit: () => void; canSubmit: boolean }
const LETTERS = ['wetyio', 'qsr gukp'.replace(' ', ''), 'adfhjl', 'zxcvbnm']
const NUMBERS = ['123456', '7890@#$', '&*()!?', '.,:;/-+']
const EMOJI = ['😀😂🥹🥰😎🤔', '👍👎🙌👏🤝💪🙏', '❤️💚🔥✨🎉💯', '👋🫶👀💀😊😭🎶']

export default function SystemKeyboard({ onInsert, onDelete, onSubmit, canSubmit }: KeyboardProps) {
    const [shift, setShift] = useState(false)
    const [mode, setMode] = useState<'letters' | 'numbers' | 'emoji'>('letters')
    const rows = mode === 'letters' ? LETTERS : mode === 'numbers' ? NUMBERS : EMOJI
    return <section className='system-keyboard' aria-label='System keyboard' onMouseDown={event => event.preventDefault()}>
        <div className='keyboard-modifiers'>
            <button type='button' aria-label='Shift' aria-pressed={shift} onClick={() => setShift(!shift)} className={shift ? 'is-shifted' : ''}>⇧</button>
            <button type='button' aria-label='Delete' onClick={onDelete}><SystemArt file='7527d.svg' /></button>
        </div>
        {rows.map((row, rowIndex) => <div className='keyboard-row' key={rowIndex}>
            {Array.from(row).map((key, index) => <button type='button' key={key} className='system-key' aria-label={shift ? key.toUpperCase() : key} onClick={() => {
                onInsert(shift ? key.toUpperCase() : key)
                setShift(false)
            }}>
                <SystemArt file='9c9b4.svg' x={-19.05} y={-28.05} />
                {mode === 'letters' && rowIndex < 2 && <span className='key-hint'>{rowIndex === 0 ? index + 1 : index === 0 ? 6 : ''}</span>}
                <span className='key-label'>{shift ? key.toUpperCase() : key}</span>
            </button>)}
        </div>)}
        <div className='keyboard-row keyboard-bottom'>
            <button type='button' className='system-key' aria-label={mode === 'emoji' ? 'Letters' : 'Emoji'} onClick={() => setMode(mode === 'emoji' ? 'letters' : 'emoji')}><SystemArt file='b351a.svg' x={-19.05} y={-28.05} /></button>
            <button type='button' className='system-key' aria-label={mode === 'numbers' ? 'Letters' : 'Numbers and symbols'} onClick={() => setMode(mode === 'numbers' ? 'letters' : 'numbers')}>
                {mode === 'letters' ? <SystemArt file='5f855.svg' x={-18.59} y={-26.7} /> : <><SystemArt file='9c9b4.svg' x={-19.05} y={-28.05} /><span className='key-label key-mode'>abc</span></>}
            </button>
            <button type='button' className='system-key key-space' aria-label='Space' onClick={() => onInsert(' ')}><SystemArt file='46e4c.svg' x={-18.42} y={-26.97} /></button>
            <button type='button' className='system-key key-send' aria-label='Send message' disabled={!canSubmit} onClick={onSubmit}>
                <SystemArt file='fb72c.svg' x={-28.19} y={-26.7} />
                <SystemArt file='8c6c7.svg' x={-.89} />
                <span className='key-send-finish' aria-hidden>
                    <IconArt layer={SHELL.gloss} />
                    <IconArt layer={SHELL.highlight} />
                    <IconArt layer={SHELL.rimMono} />
                </span>
                <SystemArt file='843c0.svg' x={19} y={22.92} />
            </button>
        </div>
    </section>
}

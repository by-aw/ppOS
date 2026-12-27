import { useEffect, useLayoutEffect, useRef, useState } from 'react'
import ScreenStack, { type ScreenStackHandle } from '../../system/navigation/screen-stack'
import { useDeviceCornerInsets } from '../../system/device/use-device-corner-insets'
import Avatar from '../../ui/avatar/avatar'
import { SystemArt, SystemFooter, SystemToolbar } from '../../ui/controls/system-controls'
import ProgressiveBlur from '../../ui/controls/progressive-blur'
import { useKeyboardFrame } from '../../ui/keyboard/keyboard-frame'
import SystemKeyboard from '../../ui/keyboard/system-keyboard'
import { animateKeyboard, beginKeyboardMotion, clearKeyboard, moveKeyboard, settleKeyboard, type KeyboardMotion } from './keyboard-motion'
import Surface from '../../ui/surface/surface'
import { GLASS_MATERIAL } from '../../ui/surface/materials'
import MessageBubble from './message-bubble'
import ComposeButton, { type ComposePencilMotion } from './compose-button'
import ComposeDialog from './compose-dialog'
import { CONVERSATIONS, loadMessages, saveMessages, subscribeMessageReset, type Conversation, type Message } from './messages-data'
import './messages.css'

const EMOJI = /(\p{Extended_Pictographic}(?:\p{Emoji_Modifier}|\uFE0F)?(?:\u200D\p{Extended_Pictographic}(?:\p{Emoji_Modifier}|\uFE0F)?)*)/gu
const COMPOSER_LINE = 32
const COMPOSER_MIN = 90
const COMPOSER_MAX = COMPOSER_MIN + COMPOSER_LINE * 4

function fitComposer(field: HTMLTextAreaElement) {
    field.style.height = '0px'
    const full = field.scrollHeight
    const next = Math.min(full, COMPOSER_MAX)
    field.style.height = `${next}px`
    field.style.overflowY = 'auto'
    return Math.max(0, next - COMPOSER_MIN)
}

function PreviewText({ text }: { text: string }) {
    return text.split(EMOJI).map((part, index) => index % 2 ? <span key={index} className='preview-glyph'>{part}</span> : part)
}

function ContactAvatar({ contact, size = 112 }: { contact: Conversation; size?: number }) {
    return <span className='contact-avatar'><Avatar group={contact.group} src={contact.avatar} name={contact.name} color={contact.color} size={size} />{contact.initial && <span className='contact-initial' style={{ fontSize: size * 55 / 112 }}>{contact.initial}</span>}</span>
}

export default function MessagesApp() {
    const [state, setState] = useState(loadMessages)
    const [active, setActive] = useState<string | null>(null)
    const [keyboard, setKeyboard] = useState(false)
    const [search, setSearch] = useState(false)
    const [query, setQuery] = useState('')
    const [unreadOnly, setUnreadOnly] = useState(false)
    const [filters, setFilters] = useState(false)
    const [compose, setCompose] = useState(false)
    const [composeClosing, setComposeClosing] = useState(false)
    const composeSource = useRef<HTMLButtonElement | null>(null)
    const composePencil = useRef<ComposePencilMotion | null>(null)
    const [details, setDetails] = useState(false)
    const [notice, setNotice] = useState('')
    const input = useRef<HTMLTextAreaElement>(null)
    const photoInput = useRef<HTMLInputElement>(null)
    const scroll = useRef<HTMLDivElement>(null)
    const navigation = useRef<ScreenStackHandle>(null)
    const keyboardFrame = useKeyboardFrame()
    const keyboardMotion = useRef<KeyboardMotion>({ pin: false, travel: 0, button: null, animations: [], frame: 0 })
    const contact = CONVERSATIONS.find(item => item.id === active)
    const draft = active ? state.drafts[active] ?? '' : ''
    const sent = active ? state.sent[active] ?? [] : []
    const cornerInsets = useDeviceCornerInsets({ viewportRef: scroll, enabled: !keyboard, revision: `${active}:${sent.length}` })

    useEffect(() => { if (!saveMessages(state)) setNotice('Storage is full. New changes will last until you close the app.') }, [state])
    useEffect(() => subscribeMessageReset(() => setState(current => ({ ...current, sent: {} }))), [])
    useLayoutEffect(() => {
        const history = scroll.current
        const content = history?.firstElementChild
        if (!history || !(content instanceof HTMLElement)) return
        let stick = true
        const pin = () => {
            if (!stick) return
            history.scrollTop = history.scrollHeight
            // Safari delivers the scroll event after this frame can be painted.
            // Apply curvature together with the initial scroll position.
            cornerInsets.current?.refresh()
        }
        const release = () => { stick = false }
        pin()
        const observer = new ResizeObserver(pin)
        observer.observe(content)
        const frame = requestAnimationFrame(pin)
        history.addEventListener('wheel', release, { passive: true })
        history.addEventListener('pointerdown', release)
        history.addEventListener('touchmove', release, { passive: true })
        return () => {
            cancelAnimationFrame(frame)
            observer.disconnect()
            history.removeEventListener('wheel', release)
            history.removeEventListener('pointerdown', release)
            history.removeEventListener('touchmove', release)
        }
    }, [active, sent.length])
    useLayoutEffect(() => {
        const field = input.current
        const history = scroll.current
        const root = history?.parentElement
        if (!field || !history) {
            root?.style.removeProperty('--composer-extra')
            return
        }
        const extra = fitComposer(field)
        const content = history.firstElementChild
        const motion = keyboardMotion.current
        if (content instanceof HTMLElement && motion.pin && motion.travel) {
            root?.style.setProperty('--composer-extra', '0px')
            content.style.transform = `translate3d(0, ${-(motion.travel + extra)}px, 0)`
            return
        }
        root?.style.setProperty('--composer-extra', `${extra}px`)
        if (!extra) return
        const remaining = history.scrollHeight - history.clientHeight - history.scrollTop
        if (remaining < extra + 80) history.scrollTop = history.scrollHeight
    }, [draft, keyboard])
    useLayoutEffect(() => {
        if (keyboard) return
        const frame = keyboardFrame?.current
        if (frame) clearKeyboard(frame, scroll.current, keyboardMotion.current)
        cornerInsets.current?.prepare(0)
        cornerInsets.current?.paint(0, 1)
    }, [keyboard, keyboardFrame])
    useEffect(() => {
        function escape(event: KeyboardEvent) {
            if (event.key !== 'Escape') return
            if (details) setDetails(false)
            else if (keyboard) { setKeyboard(false); input.current?.blur() }
            else if (compose) setComposeClosing(true)
            else if (active) navigation.current?.back()
            else { setSearch(false); setQuery('') }
        }
        window.addEventListener('keydown', escape)
        return () => window.removeEventListener('keydown', escape)
    }, [keyboard, details, compose, active])

    function open(id: string) {
        setActive(id); setKeyboard(false); setCompose(false); setDetails(false); setNotice('')
        setState(current => ({ ...current, read: [...new Set([...current.read, id])] }))
    }
    function changeDraft(text: string) {
        if (active) setState(current => ({ ...current, drafts: { ...current.drafts, [active]: text } }))
    }
    function keyboardHost() {
        const history = scroll.current
        const frame = keyboardFrame?.current
        if (!history || !frame) return null
        return { history, frame, corners: cornerInsets.current }
    }
    function edit(text: string, remove = false) {
        const start = input.current?.selectionStart ?? draft.length
        const end = input.current?.selectionEnd ?? start
        const from = remove && start === end ? Math.max(0, start - (Array.from(draft.slice(0, start)).at(-1)?.length ?? 0)) : start
        changeDraft(draft.slice(0, from) + text + draft.slice(end))
        requestAnimationFrame(() => { input.current?.focus({ preventScroll: true }); input.current?.setSelectionRange(from + text.length, from + text.length) })
    }
    function send(image?: string) {
        if (!active || (!image && !draft.trim())) return
        const message: Message = { id: crypto.randomUUID(), text: image ? undefined : draft.trim(), image, outgoing: true }
        setState(current => ({ ...current, sent: { ...current.sent, [active]: [...(current.sent[active] ?? []), message] }, drafts: { ...current.drafts, [active]: image ? current.drafts[active] ?? '' : '' } }))
    }

    const visible = CONVERSATIONS.filter(item => (!unreadOnly || item.unread && !state.read.includes(item.id)) && `${item.name} ${item.preview}`.toLowerCase().includes(query.toLowerCase()))

    return <div className={`messages-app ${contact ? 'in-chat' : ''}`} aria-label='Messages'>
        <ScreenStack
            ref={navigation}
            routeKey={contact?.id ?? null}
            enabled={!compose && !details}
            onBack={() => { setActive(null); setKeyboard(false); setNotice('') }}
            root={<>
            <div className='inbox-toolbar'>
                <button type='button' className='inbox-filter' aria-label='Conversation filters' aria-expanded={filters} onClick={() => setFilters(!filters)}>
                    <SystemArt file='ededd.svg' x={-39} y={-21} />
                    <span className='messages-emblem'><SystemArt file='914d8.svg' x={-14} y={-10} style={{ transform: 'scaleX(-1)' }} /><SystemArt file='30409.svg' x={21} y={14} style={{ transform: 'rotate(90deg)' }} /></span>
                    <SystemArt file='d0a9f.svg' x={120.164} y={33.449} style={{ transform: 'scaleX(-1)' }} />
                </button>
                <button type='button' className='system-button inbox-search' aria-label={search ? 'Close search' : 'Search messages'} onClick={() => { setSearch(!search); setQuery('') }}><SystemArt file='3532a.svg' x={-39} y={-21} /></button>
            </div>
            {filters && <Surface material={GLASS_MATERIAL} className='inbox-filter-menu'><div><button type='button' onClick={() => { setUnreadOnly(false); setFilters(false) }}>All messages {!unreadOnly && '✓'}</button><button type='button' onClick={() => { setUnreadOnly(true); setFilters(false) }}>Unread {unreadOnly && '✓'}</button></div></Surface>}
            {search && <div className='inbox-search-field'><input aria-label='Search conversations' placeholder='Search messages' autoFocus value={query} onChange={event => setQuery(event.target.value)} /></div>}
            <ProgressiveBlur direction='top' className='inbox-header-wash' />
            <div className={`conversation-list ${search ? 'with-search' : ''}`}>
                {visible.map(item => {
                    const latest = state.sent[item.id]?.at(-1)
                    return <button type='button' className='conversation-row' key={item.id} onClick={() => open(item.id)}>
                        <span className={`unread-dot ${item.unread && !state.read.includes(item.id) ? 'is-unread' : ''}`} />
                        <ContactAvatar contact={item} />
                        <span className='conversation-copy'><span className='conversation-title'><strong>{item.name}</strong><time>{latest ? 'now' : item.time}</time></span><span className='conversation-preview'>
                            {state.drafts[item.id] ? <><em>Draft: </em><PreviewText text={state.drafts[item.id]} /></> : latest ? <PreviewText text={`You: ${latest.text ?? 'Photo'}`} /> : item.id === 'avery' ? <><PreviewText text={item.preview} /><img src='/assets/system/1f78c.png' alt='thinking face' className='preview-emoji' draggable={false} /></> : item.id === 'ana' ? <><img src='/assets/system/c6e29.png' alt='laughing' className='preview-emoji' draggable={false} /><img src='/assets/system/c6e29.png' alt='laughing' className='preview-emoji' draggable={false} /></> : <><PreviewText text={item.preview} />{item.id === 'yves' && <img src='/assets/system/f49fb.png' alt='' className='preview-orb' draggable={false} />}</>}
                        </span></span>
                    </button>
                })}
                {!visible.length && <p className='messages-empty'>{unreadOnly ? 'You’re all caught up.' : 'No conversations found.'}</p>}
            </div>
            <ComposeButton onClick={(source, pencil) => { composeSource.current = source; composePencil.current = pencil; setComposeClosing(false); setCompose(true) }} />
            </>}
            detail={contact ? <>
            <ProgressiveBlur direction='top' className='chat-header-wash' />
            <SystemToolbar leading={<button type='button' className='avatar-back' aria-label='Back to messages' onClick={() => navigation.current?.back()}><ContactAvatar contact={contact} size={77.875} /></button>} trailing={<button type='button' className='system-button' aria-label={`${contact.name} contact details`} onClick={() => setDetails(!details)}><SystemArt file='53019.svg' x={-39} y={-21} /></button>}>{contact.name}</SystemToolbar>
            <div ref={scroll} className='messages-history' role='log' aria-label={`Conversation with ${contact.name}`}>
                <div className='messages-history-content'>{[...contact.messages, ...sent].map((message, index, messages) => {
                    const next = messages[index + 1]
                    const previous = messages[index - 1]
                    const showTail = !next || !!next.time || Boolean(next.outgoing) !== Boolean(message.outgoing) || next.sender !== message.sender
                    const showSender = contact.group && message.sender && (!previous || !!previous.time || previous.sender !== message.sender || previous.outgoing)
                    return <MessageBubble key={message.id} message={message} showTail={showTail} sender={showSender ? message.sender : undefined} />
                })}</div>
            </div>
            {keyboard ? <SystemFooter className='chat-input-footer' onDismiss={() => {
                input.current?.blur()
                setKeyboard(false)
            }} onMotionStart={progress => { const host = keyboardHost(); if (host) beginKeyboardMotion(host, keyboardMotion.current, progress) }} onProgress={progress => { const host = keyboardHost(); if (host) moveKeyboard(host, keyboardMotion.current, progress) }} onAnimate={(keyframes, timing) => { const host = keyboardHost(); if (host) animateKeyboard(host, keyboardMotion.current, keyframes, timing) }} onRest={() => { const host = keyboardHost(); if (host) settleKeyboard(host) }}>
                <ProgressiveBlur direction='bottom' className='chat-footer-wash' />
                <div className='message-composer'>
                    <button type='button' className='attachment-button' aria-label='Attach photo' onClick={() => photoInput.current?.click()}><span aria-hidden><SystemArt file='9827c.svg' x={3.577} y={7.577} /></span></button>
                    <div className='composer-field'>
                        <textarea ref={input} rows={1} aria-label='Message' inputMode='none' autoComplete='off' value={draft} placeholder='Type...' onChange={event => changeDraft(event.target.value)} onKeyDown={event => { if (event.key === 'Enter' && !event.shiftKey && !event.nativeEvent.isComposing) { event.preventDefault(); send() } }} />
                        <button type='button' aria-label='Voice messages unavailable' className='voice-button' onClick={() => setNotice('Voice messages aren’t available yet.')}><SystemArt file='0a068.svg' /></button>
                    </div>
                </div>
                <SystemKeyboard onInsert={text => edit(text)} onDelete={() => edit('', true)} onSubmit={() => send()} canSubmit={!!draft.trim()} />
            </SystemFooter> : null}
            <button type='button' className='system-button start-message' data-keyboard-open={keyboard} inert={keyboard} aria-hidden={keyboard || undefined} aria-label='Write a message' onClick={() => { setKeyboard(true); requestAnimationFrame(() => input.current?.focus({ preventScroll: true })) }}><SystemArt file='881b6.svg' x={-39} y={-21} /></button>
            <ProgressiveBlur direction='bottom' className='chat-bottom-wash' />
            <input ref={photoInput} type='file' accept='image/*' hidden onChange={event => {
                const file = event.target.files?.[0]
                if (!file) return
                if (file.size > 2_000_000) { setNotice('Choose a photo under 2 MB.'); return }
                const reader = new FileReader()
                reader.onload = () => { if (typeof reader.result === 'string') send(reader.result) }
                reader.readAsDataURL(file)
                event.target.value = ''
            }} />
            </> : null}
        />
        {compose && <ComposeDialog pencilMotion={composePencil.current} source={composeSource.current} closing={composeClosing} onDismiss={() => setComposeClosing(true)} onClosed={() => { setCompose(false); composeSource.current?.focus({ preventScroll: true }) }}><header className='compose-dialog-header'><h2>New Message</h2><button type='button' className='system-button compose-dialog-close' aria-label='Cancel new message' onClick={() => setComposeClosing(true)}><SystemArt file='compose-close.svg' x={-39} y={-21} /></button></header>{CONVERSATIONS.map(item => <button type='button' className='new-contact' key={item.id} onClick={() => { open(item.id); setKeyboard(true); requestAnimationFrame(() => input.current?.focus({ preventScroll: true })) }}><ContactAvatar contact={item} size={60} />{item.name}</button>)}</ComposeDialog>}
        {details && contact && <div className='messages-modal-backdrop' onClick={() => setDetails(false)}><section className='messages-modal contact-details' role='dialog' aria-modal='true' aria-label='Contact details' onClick={event => event.stopPropagation()}><ContactAvatar contact={contact} /><h2>{contact.name}</h2><p>Calls aren’t available yet.</p><button type='button' onClick={() => setDetails(false)}>Done</button></section></div>}
        {notice && <button className='messages-notice' type='button' role='status' onClick={() => setNotice('')}>{notice}</button>}
    </div>
}

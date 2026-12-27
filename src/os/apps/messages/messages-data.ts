export type Message = { id: string; text?: string; image?: string; outgoing?: boolean; time?: string; sender?: string }
export type Conversation = { id: string; name: string; avatar?: string; group?: boolean; color?: string; initial?: string; time: string; unread?: boolean; preview: string; messages: Message[] }
const asset = (name: string) => `/assets/system/${name}`

export const CONVERSATIONS: Conversation[] = [
    { id: 'avery', name: 'Avery', avatar: asset('16f36.png'), time: '23m', unread: true, preview: 'Tuesday sound good?', messages: [
        { id: 'a1', text: 'So nice to have seen u' },
        { id: 'a2', text: 'Ugh, rooting for you guys!' },
        { id: 'a3', image: asset('6391c.png'), outgoing: true },
        { id: 'a4', text: 'Wish us luck!!!', outgoing: true },
        { id: 'a5', time: '23m' },
        { id: 'a6', text: 'Let’s meet this weekend... Same place as last friday?', outgoing: true },
        { id: 'a7', text: 'Sorry Luca, busy then' },
        { id: 'a8', text: 'Tuesday sound good? 🤔' },
    ] },
    { id: 'stefan', name: 'Stefan', avatar: asset('2c3d0.png'), time: '3h', preview: 'You: Seems really cool, I’ll join you all later', messages: [
        { id: 's2', time: 'Yesterday' },
        { id: 's3', text: 'Did u ever check out that place I sent you?' },
        { id: 's4', text: 'The one with all the records?', outgoing: true },
        { id: 's5', text: 'Yess, they do little listening nights too' },
        { id: 's6', text: 'Oh that’s dangerous for my wallet', outgoing: true },
        { id: 's7', text: 'Just looking is free Luca' },
        { id: 's8', time: '3h' },
        { id: 's9', text: 'We’re heading there later btw' },
        { id: 's10', text: 'Ana’s coming too. Someone’s bringing a bunch of old house records' },
        { id: 's11', text: 'What time are you going?', outgoing: true },
        { id: 's12', text: 'Around 7, but we’ll be there a while' },
        { id: 's1', text: 'Seems really cool, I’ll join you all later', outgoing: true },
    ] },
    { id: 'ana', name: 'Ana', avatar: asset('203a1.png'), time: '3h', preview: '🤣🤣', messages: [
        { id: 'an2', time: 'Yesterday' },
        { id: 'an3', text: 'Made it home?' },
        { id: 'an4', text: 'Barely. Got on the wrong tram', outgoing: true },
        { id: 'an5', text: 'Luca 😭' },
        { id: 'an6', text: 'It was going in the right direction emotionally', outgoing: true },
        { id: 'an7', text: 'Please tell me you got off' },
        { id: 'an8', text: 'Yeah walked the rest. Scenic route', outgoing: true },
        { id: 'an9', time: '3h' },
        { id: 'an10', text: 'Stefan said you might come tonight' },
        { id: 'an11', text: 'Want me to send directions or is the tram handling that again' },
        { id: 'an12', text: 'Already checked the route twice', outgoing: true },
        { id: 'an13', text: 'If I end up at the airport just start without me', outgoing: true },
        { id: 'an1', text: '🤣🤣' },
    ] },
    { id: 'florin', name: 'Florin', avatar: asset('2464e.svg'), initial: 'F', color: '#ff00bf', time: '8h', preview: 'Yeah', messages: [
        { id: 'f2', time: 'Yesterday' },
        { id: 'f3', text: 'Hey do you still have my little silver camera?' },
        { id: 'f4', text: 'Yep! In my bag since friday', outgoing: true },
        { id: 'f5', text: 'Was wondering where that went lol' },
        { id: 'f6', text: 'Any good photos on it?' },
        { id: 'f7', text: 'A few. Mostly blurry photos of Stefan', outgoing: true },
        { id: 'f8', text: 'So the usual' },
        { id: 'f9', time: '8h' },
        { id: 'f10', text: 'Can I grab it from you tomorrow?' },
        { id: 'f11', text: 'Ofc, coffee at the usual place?', outgoing: true },
        { id: 'f12', text: 'After lunch would be good' },
        { id: 'f13', text: '2ish?', outgoing: true },
        { id: 'f1', text: 'Yeah' },
    ] },
    { id: 'yves', name: 'Yves concert', group: true, avatar: asset('e0714.png'), time: '9h', preview: 'Meetup agreed upon at 10:00 PM', messages: [
        { id: 'y2', time: 'Yesterday' },
        { id: 'y3', sender: 'Ana', text: 'Everyone got their tickets??' },
        { id: 'y4', text: 'Yess finally', outgoing: true },
        { id: 'y5', sender: 'Stefan', text: 'Got mine. This is actually happening' },
        { id: 'y6', sender: 'Paul', text: 'Been listening to the set from last week all day' },
        { id: 'y7', text: 'No spoilers I’m going in blind', outgoing: true },
        { id: 'y8', sender: 'Ana', text: 'You know it’s a concert right' },
        { id: 'y9', time: '9h' },
        { id: 'y10', sender: 'Stefan', text: 'What time are we meeting on the night?' },
        { id: 'y11', sender: 'Paul', text: 'I can get there by 10. Getting food with Luca first' },
        { id: 'y12', text: '10 works for me. Outside the main entrance?', outgoing: true },
        { id: 'y13', sender: 'Ana', text: 'Perfect, 10 PM at the main entrance' },
        { id: 'y14', sender: 'Stefan', text: 'I’m in. I’ll keep an eye out for you guys' },
        { id: 'y1', sender: 'Paul', text: 'See you all there at 10!!' },
    ] },
    { id: 'paul', name: 'Paul', avatar: asset('8dfb8.svg'), initial: 'P', color: '#39cde7', time: '1d', unread: true, preview: 'It’s up to you!', messages: [
        { id: 'p2', time: '2d' },
        { id: 'p3', text: 'We still doing food before the concert?' },
        { id: 'p4', text: 'Obviously. I’m not surviving that on an empty stomach', outgoing: true },
        { id: 'p5', text: 'There’s that noodle place near the venue' },
        { id: 'p6', text: 'The tiny one you took us to last time?', outgoing: true },
        { id: 'p7', text: 'Yeah! Or we could get pizza around the corner' },
        { id: 'p8', time: '1d' },
        { id: 'p9', text: 'Both sound good tbh', outgoing: true },
        { id: 'p10', text: 'Very helpful thank you' },
        { id: 'p11', text: 'I’ll be coming straight from work so just tell me where to go' },
        { id: 'p12', text: 'Leaning noodles. Unless you’re feeling pizza?', outgoing: true },
        { id: 'p1', text: 'It’s up to you!' },
    ] },
]

export type MessagesState = { sent: Record<string, Message[]>; drafts: Record<string, string>; read: string[] }
const EMPTY: MessagesState = { sent: {}, drafts: {}, read: [] }
const STORAGE_KEY = 'ppos.messages.v1'

export function loadMessages(): MessagesState {
    try {
        const value = JSON.parse(localStorage.getItem(STORAGE_KEY) ?? 'null')
        if (!value || typeof value !== 'object') return EMPTY
        const sent: MessagesState['sent'] = {}
        const drafts: MessagesState['drafts'] = {}
        for (const contact of CONVERSATIONS) {
            const entries: unknown = value.sent?.[contact.id]
            if (Array.isArray(entries)) sent[contact.id] = entries.filter((entry): entry is Message => !!entry && typeof entry.id === 'string' && (typeof entry.text === 'string' || typeof entry.image === 'string')).map(entry => ({ ...entry, outgoing: true }))
            if (typeof value.drafts?.[contact.id] === 'string') drafts[contact.id] = value.drafts[contact.id]
        }
        return { sent, drafts, read: Array.isArray(value.read) ? value.read.filter((id: unknown) => typeof id === 'string') : [] }
    } catch { return EMPTY }
}

const changeListeners = new Set<() => void>()
const resetListeners = new Set<() => void>()

export function subscribeMessages(listener: () => void) {
    changeListeners.add(listener)
    return () => { changeListeners.delete(listener) }
}

export function subscribeMessageReset(listener: () => void) {
    resetListeners.add(listener)
    return () => { resetListeners.delete(listener) }
}

export function saveMessages(state: MessagesState) {
    try {
        localStorage.setItem(STORAGE_KEY, JSON.stringify(state))
        for (const listener of changeListeners) listener()
        return true
    } catch { return false }
}

export function sentMessageCount() {
    return Object.values(loadMessages().sent).reduce((count, messages) => count + messages.length, 0)
}

export function resetSentMessages() {
    saveMessages({ ...loadMessages(), sent: {} })
    for (const listener of resetListeners) listener()
}

import { memo } from 'react'
import type { Message } from './messages-data'
import TextBubble from './text-bubble'

const MessageBubble = memo(function MessageBubble({ message, showTail = true, sender }: { message: Message; showTail?: boolean; sender?: string }) {
    if (message.time) return <p className='message-time'>{message.time}</p>
    const bubble = message.image
        ? <img className={`message-photo ${message.outgoing ? 'outgoing' : ''}`} src={message.image} alt='Shared photo' />
        : <TextBubble text={message.text} outgoing={message.outgoing} showTail={showTail} />
    return message.outgoing ? bubble : <div className='incoming-message-row' data-screen-edge='left'><div className='incoming-message-content'>{sender && <span className='message-sender'>{sender}</span>}{bubble}</div></div>
})

export default MessageBubble

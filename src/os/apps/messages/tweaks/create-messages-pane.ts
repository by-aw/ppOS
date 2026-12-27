import { Pane } from 'tweakpane'
import { placePane } from '../../../../lib/place-pane'
import { resetSentMessages, sentMessageCount, subscribeMessages } from '../messages-data'

export function createMessagesPane() {
    const pane = new Pane({ title: 'Messages', expanded: true })
    placePane(pane, 'right', 'bottom')

    const params = { sent: sentMessageCount() }
    pane.addBinding(params, 'sent', { label: 'Sent', readonly: true })
    pane.addButton({ title: 'Reset sent messages' }).on('click', resetSentMessages)

    const unsubscribe = subscribeMessages(() => {
        params.sent = sentMessageCount()
        pane.refresh()
    })

    return () => {
        unsubscribe()
        pane.dispose()
    }
}

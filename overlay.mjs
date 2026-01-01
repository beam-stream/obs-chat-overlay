// The browser source: reads the chat feed and shows the latest messages. Text only, never HTML.
import { apply, feedUrl, TYPES } from './chat.mjs'

const list = document.getElementById('chat')
const status = document.getElementById('status')
const RECOVERABLE = ['lagged', 'internal_error']
let messages = []

function render() {
  const items = messages.map((m) => {
    const li = document.createElement('li')
    const name = document.createElement('b')
    name.textContent = m.name
    li.append(name, ' ', m.text)
    return li
  })
  list.replaceChildren(...items)
}

function start() {
  let url
  try {
    url = feedUrl(location.search)
  } catch (e) {
    status.textContent = e.message
    return
  }
  const feed = new EventSource(url)
  for (const type of TYPES)
    feed.addEventListener(type, (e) => {
      let event
      try {
        event = JSON.parse(e.data)
      } catch {
        return
      }
      messages = apply(messages, type, event.data?.object ?? {})
      render()
    })
  // After lagged or internal_error the browser reconnects by itself, with its cursor. On any other code, close the feed, so the browser does not reconnect.
  feed.addEventListener('beam.error', (e) => {
    let code
    try {
      code = String(JSON.parse(e.data).code ?? '').slice(0, 100)
    } catch {
      code = ''
    }
    if (RECOVERABLE.includes(code)) {
      status.textContent = `The chat feed dropped with the error "${code}". Reconnecting.`
      return
    }
    feed.close()
    status.textContent = `The chat feed stopped with the error "${code}". Check the key, the room, and that the channel granted your app chat:read, then reload.`
  })
  feed.onerror = () => {
    if (feed.readyState === EventSource.CLOSED)
      status.textContent =
        "Could not connect to the chat feed. Check that this page's origin is on your app's origins, that the key is valid, and that the channel granted your app chat:read, then reload."
  }
  feed.onopen = () => (status.textContent = '')
}

start()

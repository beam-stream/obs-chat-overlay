import assert from 'node:assert/strict'
import { test } from 'node:test'

// A stand-in page for overlay.mjs: the two elements it writes to, the URL, and an EventSource it can drive.
const status = { textContent: '' }
const chat = { replaceChildren() {} }
const feeds = []
globalThis.document = { getElementById: (id) => ({ status, chat })[id] }
globalThis.location = { search: '?key=beam_pk_test_abc123&room=room_48201771' }
globalThis.EventSource = class {
  static CLOSED = 2
  readyState = 0
  constructor(url) {
    this.url = url
    feeds.push(this)
  }
  listeners = {}
  closed = false
  addEventListener(type, listener) {
    this.listeners[type] = listener
  }
  close() {
    this.closed = true
  }
}
await import('../overlay.mjs')

test('a feed refused when it connects says to check the grant as well as the origin and the key', () => {
  const [feed] = feeds
  feed.readyState = EventSource.CLOSED
  feed.onerror()
  assert.match(status.textContent, /^Could not connect to the chat feed\./)
  assert.match(status.textContent, /origin/)
  assert.match(status.textContent, /key/)
  assert.match(status.textContent, /granted your app chat:read/)
})

const ended = (code) => {
  const [feed] = feeds
  feed.closed = false
  feed.listeners['beam.error']({ data: JSON.stringify({ code, message: 'm' }) })
  return feed
}

test('beam.error lagged or internal_error shows the code and leaves the browser to reconnect', () => {
  for (const code of ['lagged', 'internal_error']) {
    assert.equal(ended(code).closed, false)
    assert.equal(
      status.textContent,
      `The chat feed dropped with the error "${code}". Reconnecting.`,
    )
  }
})

test('any other beam.error closes the feed and shows the code', () => {
  for (const code of ['credential_revoked', 'selector_deleted', 'new_code']) {
    assert.equal(ended(code).closed, true)
    assert.match(
      status.textContent,
      new RegExp(
        `^The chat feed stopped with the error "${code}"\\. Check the key`,
      ),
    )
  }
})

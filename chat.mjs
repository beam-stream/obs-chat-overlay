// The overlay's logic, without the page: the feed URL, and what each chat event does to the list.

const API = 'https://api.beamstream.gg/v1/events/sse'
const KEY = /^beam_pk_(live|test)_[A-Za-z0-9]{1,200}$/
const ROOM = /^room_(test_)?[1-9][0-9]{0,19}$/
export const MAX_MESSAGES = 50
export const MAX_TEXT = 500
export const MAX_NAME = 100
// Ids order by their digits as integers; a clear without an id hides every message.
const seq = (id) => BigInt(/^msg_(test_)?(\d+)$/.exec(id)?.[2] ?? 10n ** 20n)
export const TYPES = [
  'chat.message.created',
  'chat.message.deleted',
  'chat.room.cleared',
  'chat.author.cleared',
]

/** The SSE URL for the page's `?key=` and `?room=`. Only a publishable key is accepted. */
export function feedUrl(search) {
  const params = new URLSearchParams(search)
  const [key, room] = [params.get('key') ?? '', params.get('room') ?? '']
  if (!KEY.test(key))
    throw new Error(
      'Set ?key= to your publishable key (beam_pk_...). The overlay accepts no other kind of key.',
    )
  if (!ROOM.test(room))
    throw new Error('Set &room= to the chat room id (room_...).')
  const url = new URL(API)
  url.searchParams.set('topic', 'chat')
  url.searchParams.set('room', room)
  for (const type of TYPES) url.searchParams.append('types', type)
  url.searchParams.set('key', key)
  return url.toString()
}

/** The messages after one event, at most MAX_MESSAGES long. */
export function apply(messages, type, object) {
  switch (type) {
    case 'chat.message.created': {
      const { id } = object
      // A resumed feed may send a message again, with the same id.
      if (messages.some((m) => m.id === id)) return messages
      const a = object.author ?? {}
      const name = String(a.name ?? '').slice(0, MAX_NAME)
      const text = String(object.text ?? '').slice(0, MAX_TEXT)
      const message = { id, author: a.id, platform: a.platform, name, text }
      return [...messages, message].slice(-MAX_MESSAGES)
    }
    case 'chat.message.deleted':
      return messages.filter((m) => m.id !== object.message_id)
    case 'chat.room.cleared': {
      const cut = seq(object.hidden_before_message_id)
      const p = object.platform
      return messages.filter((m) => (p && m.platform !== p) || seq(m.id) >= cut)
    }
    case 'chat.author.cleared':
      return messages.filter((m) => m.author !== object.author?.id)
    default:
      return messages
  }
}

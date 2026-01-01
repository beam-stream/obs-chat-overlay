import assert from 'node:assert/strict'
import { test } from 'node:test'
import { apply, feedUrl, MAX_MESSAGES, MAX_TEXT } from '../chat.mjs'

const KEY = 'beam_pk_test_abc123'
const created = (
  id,
  text,
  author = { id: 'beam:1', platform: 'beam', name: 'Pixel' },
) => ({
  id,
  text,
  author,
})

test('the feed URL carries the publishable key, the room and the chat types', () => {
  const url = new URL(feedUrl(`?key=${KEY}&room=room_48201771`))
  assert.equal(
    url.origin + url.pathname,
    'https://api.beamstream.gg/v1/events/sse',
  )
  assert.equal(url.searchParams.get('topic'), 'chat')
  assert.equal(url.searchParams.get('room'), 'room_48201771')
  assert.equal(url.searchParams.get('key'), KEY)
  assert.equal(url.searchParams.getAll('types').length, 4)
})

test('only a publishable key and a room id are accepted', () => {
  assert.throws(
    () => feedUrl('?key=beam_rk_live_abc&room=room_1'),
    /publishable key/,
  )
  assert.throws(() => feedUrl('?room=room_1'), /publishable key/)
  assert.throws(() => feedUrl(`?key=${KEY}&room=chan_1`), /room id/)
  assert.throws(() => feedUrl(`?key=${KEY}`), /room id/)
})

test('messages are added, bounded, deleted and cleared', () => {
  let list = []
  for (let i = 0; i < MAX_MESSAGES + 5; i++)
    list = apply(list, 'chat.message.created', created(`msg_${i}`, 'gg'))
  assert.equal(list.length, MAX_MESSAGES)
  assert.equal(list[0].id, 'msg_5')
  list = apply(list, 'chat.message.deleted', { message_id: 'msg_5' })
  assert.equal(list[0].id, 'msg_6')
  const long = apply(
    [],
    'chat.message.created',
    created('msg_x', 'a'.repeat(MAX_TEXT + 10)),
  )
  assert.equal(long[0].text.length, MAX_TEXT)
  assert.deepEqual(apply(list, 'chat.room.cleared', { platform: null }), [])
})

test('a clear removes only its author or its platform', () => {
  const twitch = { id: 'twitch:7', platform: 'twitch', name: 'T' }
  let list = [created('msg_1', 'a'), created('msg_2', 'b', twitch)]
  list = list.reduce((l, m) => apply(l, 'chat.message.created', m), [])
  assert.deepEqual(
    apply(list, 'chat.author.cleared', { author: { id: 'twitch:7' } }).map(
      (m) => m.id,
    ),
    ['msg_1'],
  )
  assert.deepEqual(
    apply(list, 'chat.room.cleared', { platform: 'twitch' }).map((m) => m.id),
    ['msg_1'],
  )
})

test('a message with a null author still shows', () => {
  assert.equal(
    apply([], 'chat.message.created', {
      id: 'msg_1',
      text: 'hi',
      author: null,
    })[0].text,
    'hi',
  )
})

test('a message without text or author shows as empty text, and an unknown type changes nothing', () => {
  const list = apply([], 'chat.message.created', { id: 'msg_1' })
  assert.deepEqual(list, [
    {
      id: 'msg_1',
      author: undefined,
      platform: undefined,
      name: '',
      text: '',
    },
  ])
  assert.equal(apply(list, 'chat.message.pinned', {}), list)
})

test('a room clear hides the messages whose id digits are below hidden_before_message_id, on every platform or only the one it names', () => {
  const twitch = { id: 'twitch:7', platform: 'twitch', name: 'T' }
  const list = [
    created('msg_9', 'a'),
    created('msg_10', 'b', twitch),
    created('msg_11', 'c', twitch),
    created('msg_100', 'd'),
  ].reduce((l, m) => apply(l, 'chat.message.created', m), [])
  const ids = (object) =>
    apply(list, 'chat.room.cleared', object).map((m) => m.id)
  assert.deepEqual(
    ids({ platform: null, hidden_before_message_id: 'msg_11' }),
    ['msg_11', 'msg_100'],
  )
  assert.deepEqual(
    ids({ platform: 'twitch', hidden_before_message_id: 'msg_11' }),
    ['msg_9', 'msg_11', 'msg_100'],
  )
  assert.deepEqual(
    ids({ platform: null, hidden_before_message_id: 'msg_test_12' }),
    ['msg_100'],
  )
})

test('a room clear without hidden_before_message_id hides every message, on every platform or only the one it names', () => {
  const twitch = { id: 'twitch:7', platform: 'twitch', name: 'T' }
  const list = [created('msg_1', 'a'), created('msg_2', 'b', twitch)].reduce(
    (l, m) => apply(l, 'chat.message.created', m),
    [],
  )
  const ids = (object) =>
    apply(list, 'chat.room.cleared', object).map((m) => m.id)
  assert.deepEqual(ids({ platform: null }), [])
  assert.deepEqual(ids({ platform: null, hidden_before_message_id: null }), [])
  assert.deepEqual(
    ids({ platform: 'twitch', hidden_before_message_id: null }),
    ['msg_1'],
  )
})

test('a message sent again after a resume, with the same id, shows once', () => {
  const once = apply([], 'chat.message.created', created('msg_1', 'gg'))
  assert.equal(
    apply(once, 'chat.message.created', created('msg_1', 'gg')),
    once,
  )
})

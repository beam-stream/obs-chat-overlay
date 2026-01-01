# BEAM OBS chat overlay

Shows a BEAM channel's chat in OBS. It is one web page that you add to OBS as a browser source.
The page reads the chat feed over SSE with your app's publishable key, and shows the latest 50
messages as text. It is plain JavaScript, with no dependencies and no build step.

Guide: https://developers.beamstream.gg/docs/guides/obs-chat-overlay

## What you need

- A BEAM app, from https://developers.beamstream.gg, and its publishable key (`beam_pk_...`).
- The channel must have granted your app `chat:read`. A publishable key reads chat only for
  channels that granted your app, and never the chat of private streams.
- The channel's chat room id (`room_...`). `GET /v1/channels?slug=<channel-slug>` answers it as
  `default_chat_room_id`.
- Node.js 22 or later, only to run the local server and the tests.

## Keys

The overlay uses only a publishable key. It refuses any other kind of key, and never sends a
restricted key, a token or a client secret. A publishable key is not a secret, but every request made with it
counts against your app's request limit, so share the overlay URL only with the streamer.

A browser uses a publishable key only from your app's browser origins. Add the origin the page is
served from on your app's **Browser origins** page.

## Try it in test mode

1. Run `node serve.mjs`. It serves the page on this machine only, at `http://127.0.0.1:8080`.
2. Add `http://127.0.0.1:8080` to your app's origins in test mode.
3. Open `http://127.0.0.1:8080/?key=<test publishable key>&room=<room id>` with your test-mode key and the channel's room id.
4. In OBS, add a **Browser** source with the same URL.

## Use it live

In live mode, origins must be `https`. Put `index.html`, `overlay.mjs` and `chat.mjs` on an HTTPS
site you control, add that site's origin to your app's origins in live mode (serve `.mjs` files as JavaScript), and use
`https://<your site>/?key=<live publishable key>&room=<room id>` as the browser source URL.

If the overlay stays empty with no message, check that the stream is not private: a publishable key never receives a private stream's chat, and those events are left out without an error.

## Tests

`node --test`

## More

- Credentials and publishable keys: https://developers.beamstream.gg/docs/reference/auth/credentials
- Events over SSE: https://developers.beamstream.gg/docs/reference/events/
- Questions and bug reports: developers@beamstream.gg.

## License

MIT. See `LICENSE`.

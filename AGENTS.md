# Instructions for coding assistants

This repository is a BEAM chat overlay for OBS: a web page that reads a channel's chat over SSE
with a publishable key. The logic is in `chat.mjs`, the page in `index.html` and `overlay.mjs`, a
local server for test mode in `serve.mjs`, and the tests in `test/`.

## Commands

- Run the tests: `node --test`
- Serve the page on this machine: `node serve.mjs`

## Rules

- Use only a publishable key (`beam_pk_...`). Never add a restricted key, an OAuth token or a
  client secret to the page, its URL, the code, tests, logs or commits.
- Keep the key check in `feedUrl`: anything that is not a publishable key is refused before any
  request is made.
- Show chat as text only. Use `textContent`, never `innerHTML`, and keep the limits on message
  count and length.
- Keep `serve.mjs` bound to `127.0.0.1` and serving only the listed files.
- Change the tests with the code.
- Add no dependency without a clear need. If you add one, list it and its license in
  `THIRD-PARTY.md`.

## Docs

- This sample's guide: https://developers.beamstream.gg/docs/guides/obs-chat-overlay
- Credentials: https://developers.beamstream.gg/docs/reference/auth/credentials
- Events and their fields: https://developers.beamstream.gg/docs/reference/events/

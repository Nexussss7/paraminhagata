# Voice from your phone

Lobster's voice bridge is a small HTTP server. Anything that can record audio
and POST it can talk to your assistant — no app store required. The two recipes
below cover **iOS Shortcuts** and **Android Tasker**, plus a "type instead of
talk" fallback that works on either OS.

## What you need

- Lobster running, with `voice` enabled (`lobster connect voice` if you skipped it).
- A local STT server. The default URL targets [whisper.cpp's `server`
  example](https://github.com/ggerganov/whisper.cpp/tree/master/examples/server)
  on `:8080`. Any service that takes a multipart `file` upload and returns
  `{ "text": "..." }` works.
- A local TTS server. Defaults target [Piper](https://github.com/rhasspy/piper)
  or Coqui-TTS (`text-plain` POST or `?text=` query → `audio/wav`).
- Your phone on the **same network** as the host running Lobster, **or** both
  on the same Tailscale tailnet (recommended — works from anywhere).
- The shared bearer token printed by `lobster connect voice`.

> Tip: use the host's Tailscale name (e.g. `http://kelp-bed:4567`) so it follows
> you off Wi-Fi. No port forwarding, no public exposure.

---

## iPhone — "Hey Siri, talk to Lobster"

1. Open **Shortcuts** → **+** → name it `Lobster`.
2. Add action **Dictate Text** (Settings: stop on tap).
3. Add **Get Contents of URL**:
   - URL: `http://YOUR-HOST:4567/v1/ask`
   - Method: `POST`
   - Headers: `Authorization: Bearer YOUR_TOKEN`
   - Request Body: `JSON` with one field `text` set to the dictated text.
4. Add **Get Dictionary Value** → `reply`.
5. Add **Speak Text** → that value (or **Show Result** for a glanceable card).
6. Toggle **Use with Siri** at the top, set the phrase to `talk to Lobster`.

Now: hold the side button → "Talk to Lobster" → say what you want → Siri
speaks the answer. Add the shortcut to your Lock Screen or AssistiveTouch
button for one-tap access.

If your STT model is better than Siri's, swap **Dictate Text** for **Record
Audio** and POST to `/v1/listen-speak` instead — Lobster will transcribe with
whisper, run the reply, synthesize with Piper, and stream the wav back. Then
add a **Play Sound** action.

---

## Android — Tasker recipe

1. Tasker → **Tasks** → **+** → name it `Lobster`.
2. Action 1: **Get Voice** (Misc) → store in `%LOBSTER_INPUT`.
3. Action 2: **HTTP Request** (Net):
   - Method: `POST`
   - URL: `http://YOUR-HOST:4567/v1/ask`
   - Headers:
     ```
     Authorization: Bearer YOUR_TOKEN
     Content-Type: application/json
     ```
   - Body: `{ "text": "%LOBSTER_INPUT" }`
   - Response Variable Prefix: `LR`
4. Action 3: **JavaScriptlet**:
   ```js
   var reply = JSON.parse(global('LRD')).reply;
   setLocal('REPLY', reply);
   ```
5. Action 4: **Say** → `%REPLY` (or **Notify** for silent reply).

Bind the task to a **Quick Tile**, **Assistant gesture**, or a **Bixby/Power
button long-press** depending on your phone.

---

## Cross-OS fallback: just type

If recording is overkill, any chat-style client works. From a terminal:

```bash
curl -s http://YOUR-HOST:4567/v1/ask \
  -H "Authorization: Bearer YOUR_TOKEN" \
  -H "Content-Type: application/json" \
  -d '{"text":"what'\''s on my list today?"}' | jq -r .reply
```

A bookmarked HTTP request app (HTTP Shortcuts on Android, HTTPBot on iOS) gives
you a one-tap home-screen button without writing a Shortcut.

---

## Endpoints reference

| Endpoint | Body | Returns |
| --- | --- | --- |
| `GET  /v1/health` | — | `{ ok: true, persona }` |
| `POST /v1/ask` | JSON `{ text, conversationId?, speak? }` | `{ reply, audio: base64 wav, audioFormat }` |
| `POST /v1/listen` | multipart `audio` | `{ transcript, reply }` |
| `POST /v1/listen-speak` | multipart `audio` | `audio/wav` (transcript and reply in `X-Lobster-*` headers) |

All routes require `Authorization: Bearer <token>`. Set `speak: false` on
`/v1/ask` when you don't need TTS — useful for text-only assistants and for
saving CPU.

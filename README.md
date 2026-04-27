# 🦞 Lobster

> Your private, local-first personal AI assistant.
> Lives on your devices, talks through your chat apps, answers when you call.

Lobster is a small Node program that turns a local LLM into a personal assistant
you can reach from **WhatsApp, Discord, Telegram, Slack**, and your **phone's
voice** (iPhone Shortcuts or Android Tasker). It's built around three rules:

1. **Local-first.** The brain runs on your machine (Ollama by default). Your
   messages don't leave your hardware unless you explicitly tell them to.
2. **Always-on, never noisy.** A long-running supervisor keeps every adapter
   alive in the background.
3. **One config, every surface.** Set Lobster up once with a guided wizard, then
   talk to it from whichever app you're already in.

## Quick start

```bash
# 1. Install Ollama and pull a model (or use any OpenAI-compatible local server)
#    https://ollama.com
ollama pull llama3.1:8b
ollama serve &

# 2. Install Lobster's deps
npm install

# 3. Walk through setup
npm run lobster:init       # or: npx lobster init

# 4. Wake it up
npm run lobster:start      # or: npx lobster start
```

Run `npx lobster help` for the full command list.

## Commands

| Command | What it does |
| --- | --- |
| `lobster init` | Guided wizard: pick a brain, pick chat apps, walk through tokens |
| `lobster connect <platform>` | Re-link or reconfigure one platform: `whatsapp`, `discord`, `telegram`, `slack`, `voice` |
| `lobster start [...names]` | Boot the assistant (default: every platform you've enabled) |
| `lobster doctor` | Check that the brain is reachable and each adapter has the credentials it needs |

Config lives at `~/.lobster/config.json` (mode 0600). Anything in `.env`
overrides what's in the file, so it's easy to swap secrets without re-running
the wizard.

## How it talks to your chat apps

Each platform is a thin adapter around a normalized message envelope:

```
{ platform, conversationId, userId, text, isOwner }  →  router  →  reply: string
```

| Platform | Library | Owner gating | Notes |
| --- | --- | --- | --- |
| WhatsApp | `whatsapp-web.js` | Match phone number (`adapters.whatsapp.owner`) | Scan the QR once; session persists in `.wwebjs_auth/`. Group chats are ignored by default |
| Discord  | `discord.js`      | Match user ID                 | DMs auto-respond; in servers respond only on `@mention` |
| Telegram | `node-telegram-bot-api` | Match numeric user ID    | Long-polling, no webhook needed |
| Slack    | `@slack/bolt` Socket Mode | Match Slack user ID    | No public URL needed |

Each adapter defaults to **single-owner mode** — leave the owner blank during
testing and Lobster will reply to anyone, set it to your ID for production.

## Voice (iPhone & Android)

`lobster start` raises a tiny authenticated HTTP bridge (default `:4567`) with
three endpoints:

| Endpoint | Body | Returns |
| --- | --- | --- |
| `POST /v1/ask` | `{ "text": "..." }` | `{ reply, audio (base64 wav) }` |
| `POST /v1/listen` | multipart `audio` | `{ transcript, reply }` |
| `POST /v1/listen-speak` | multipart `audio` | `audio/wav` of the spoken reply |

All routes require `Authorization: Bearer <your-token>`.

Speech recognition and synthesis are delegated to local services (defaults
target [`whisper.cpp` server](https://github.com/ggerganov/whisper.cpp/tree/master/examples/server)
and [Piper](https://github.com/rhasspy/piper)). See
[`docs/voice-mobile.md`](./docs/voice-mobile.md) for step-by-step iOS Shortcut
and Android Tasker recipes.

## Brain providers

Out of the box Lobster targets two server shapes:

- **Ollama** (`/api/chat`) — the default, just `ollama serve` on `:11434`.
- **OpenAI-compatible** (`/chat/completions`) — works with LM Studio,
  llama.cpp's `server`, vLLM, text-generation-webui, etc.

Both are configured in `lobster init`; switch later by editing
`~/.lobster/config.json` or exporting `LOBSTER_BRAIN_*` env vars.

## Personality

Lobster has a configurable vibe (`quirky` / `warm` / `deadpan`) and a system
prompt that keeps it concise, honest about uncertainty, and — in quirky mode —
pun-aware but not pun-incontinent. See [`src/core/persona.js`](./src/core/persona.js)
to tune it to your taste.

## Layout

```
bin/lobster.mjs              CLI entry
src/cli/                     init / connect / start / doctor + terminal UI
src/core/                    config, persona, brain, memory, router, logger
src/adapters/                whatsapp, discord, telegram, slack, voice
src/index.js                 Programmatic supervisor (startLobster())
```

## Privacy notes

- The model server, the supervisor, and every adapter run in your process. No
  third-party telemetry.
- WhatsApp / Discord / Telegram / Slack still see your messages — that's
  unavoidable, you're using their networks. The *brain* never does.
- Conversation memory is plaintext JSON under `~/.lobster/memory/`. Delete the
  folder to forget everything.

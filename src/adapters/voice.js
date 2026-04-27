// Voice bridge: an HTTP server your phone hits.
//   POST /v1/ask         body: text → JSON {reply, audio?: base64-wav}
//   POST /v1/listen      multipart audio file → JSON {transcript, reply}
//   POST /v1/listen-speak multipart audio file → audio/wav response (the spoken reply)
//
// STT and TTS are delegated to local HTTP services:
//   - whisper.cpp's `server` binary (OpenAI-shaped multipart endpoint)
//   - Piper or Coqui-TTS (HTTP, returns wav)
//
// Designed to live on your home network or behind Tailscale; the `Authorization: Bearer <token>`
// header is required so a wandering pod on the LAN can't ask you out for tea.
import express from 'express';
import multer from 'multer';
import { makeLogger } from '../core/logger.js';

const log = makeLogger('voice');

export async function startVoice(cfg, handle) {
  const a = cfg.adapters.voice;
  const port = a.port || 4567;
  if (!a.token) throw new Error('Voice bridge needs a shared secret — run `lobster connect voice`.');

  const app = express();
  app.use(express.json({ limit: '1mb' }));

  app.use((req, res, next) => {
    const auth = req.get('authorization') || '';
    if (auth !== `Bearer ${a.token}`) return res.status(401).json({ error: 'unauthorized' });
    next();
  });

  const upload = multer({ storage: multer.memoryStorage(), limits: { fileSize: 25 * 1024 * 1024 } });

  app.get('/v1/health', (_req, res) => res.json({ ok: true, persona: cfg.persona?.name || 'Lobster' }));

  app.post('/v1/ask', async (req, res) => {
    const text = req.body?.text;
    if (!text) return res.status(400).json({ error: 'missing text' });
    const conv = req.body?.conversationId || 'voice:default';
    const reply = await handle({
      platform: 'voice', conversationId: conv, userId: 'owner', text, isOwner: true,
    });
    if (req.body?.speak === false) return res.json({ reply });
    const audio = await speak(a, reply).catch((err) => { log.warn('TTS failed:', err.message); return null; });
    res.json({ reply, audio: audio ? audio.toString('base64') : null, audioFormat: audio ? 'wav' : null });
  });

  app.post('/v1/listen', upload.single('audio'), async (req, res) => {
    if (!req.file) return res.status(400).json({ error: 'missing audio' });
    const transcript = await transcribe(a, req.file.buffer, req.file.originalname || 'speech.wav');
    const conv = req.body?.conversationId || 'voice:default';
    const reply = await handle({
      platform: 'voice', conversationId: conv, userId: 'owner', text: transcript, isOwner: true,
    });
    res.json({ transcript, reply });
  });

  app.post('/v1/listen-speak', upload.single('audio'), async (req, res) => {
    if (!req.file) return res.status(400).json({ error: 'missing audio' });
    try {
      const transcript = await transcribe(a, req.file.buffer, req.file.originalname || 'speech.wav');
      const conv = req.body?.conversationId || 'voice:default';
      const reply = await handle({
        platform: 'voice', conversationId: conv, userId: 'owner', text: transcript, isOwner: true,
      });
      const audio = await speak(a, reply);
      res.set('content-type', 'audio/wav');
      res.set('x-lobster-transcript', encodeURIComponent(transcript));
      res.set('x-lobster-reply', encodeURIComponent(reply));
      res.send(audio);
    } catch (err) {
      log.error('listen-speak failed:', err.message);
      res.status(500).json({ error: err.message });
    }
  });

  const server = await new Promise((resolve) => {
    const s = app.listen(port, () => {
      log.info(`Voice bridge on :${port} (bearer ${a.token.slice(0, 4)}…${a.token.slice(-4)})`);
      resolve(s);
    });
  });

  return {
    name: 'voice',
    stop: () => new Promise((res) => server.close(() => res())),
  };
}

async function transcribe(a, buf, filename) {
  // whisper.cpp `server` expects multipart with field name "file"
  const fd = new FormData();
  fd.set('file', new Blob([buf]), filename);
  fd.set('temperature', '0');
  fd.set('response_format', 'json');
  const res = await fetch(a.sttUrl, { method: 'POST', body: fd });
  if (!res.ok) throw new Error(`STT ${res.status}: ${await res.text()}`);
  const data = await res.json();
  return (data.text || data.transcript || '').trim();
}

async function speak(a, text) {
  // Piper HTTP server takes raw text and returns wav. Coqui-TTS uses ?text= query.
  // We try POST first, fall back to GET with query.
  const post = await fetch(a.ttsUrl, {
    method: 'POST',
    headers: { 'content-type': 'text/plain' },
    body: text,
  }).catch(() => null);
  let res = post && post.ok ? post : null;
  if (!res) {
    const url = new URL(a.ttsUrl);
    url.searchParams.set('text', text);
    res = await fetch(url.toString());
  }
  if (!res.ok) throw new Error(`TTS ${res.status}`);
  return Buffer.from(await res.arrayBuffer());
}

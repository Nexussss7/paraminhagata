// The router is what every adapter calls when a message comes in.
// Adapter passes a normalized envelope; router returns a string reply.
import { chat } from './brain.js';
import { buildSystemPrompt } from './persona.js';
import { loadHistory, appendTurn } from './memory.js';
import { makeLogger } from './logger.js';

const log = makeLogger('router');

export function createRouter(cfg) {
  const inflight = new Map(); // conversationId -> AbortController, to coalesce rapid messages

  return async function handle(envelope) {
    const { platform, conversationId, userId, text, isOwner } = envelope;
    if (!text?.trim()) return null;

    if (inflight.has(conversationId)) {
      inflight.get(conversationId).abort();
    }
    const ac = new AbortController();
    inflight.set(conversationId, ac);

    try {
      const history = await loadHistory(platform, conversationId);
      const messages = [
        { role: 'system', content: buildSystemPrompt(cfg, { platform, isOwner }) },
        ...history,
        { role: 'user', content: text },
      ];

      log.info(`${platform}:${shorten(conversationId)} → "${shorten(text, 80)}"`);
      const reply = await chat(cfg.brain, messages, { signal: ac.signal });
      const cleaned = (reply || '').trim() || '...';
      await appendTurn(platform, conversationId, text, cleaned);
      log.info(`${platform}:${shorten(conversationId)} ← "${shorten(cleaned, 80)}"`);
      return cleaned;
    } catch (err) {
      if (err.name === 'AbortError') return null;
      log.error(`brain failed for ${platform}:${shorten(conversationId)}:`, err.message);
      const note = userId
        ? "I'm having a brain freeze — model server didn't answer. Try again in a sec?"
        : "Couldn't reach the brain. Make sure your local model server is running.";
      return note;
    } finally {
      if (inflight.get(conversationId) === ac) inflight.delete(conversationId);
    }
  };
}

function shorten(s, n = 12) {
  if (!s) return '';
  return s.length > n ? s.slice(0, n) + '…' : s;
}

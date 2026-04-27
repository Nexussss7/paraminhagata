// Per-conversation rolling history, persisted to disk so Lobster remembers
// you across restarts. One JSON file per (platform, conversationId).
import { readFile, writeFile, mkdir } from 'node:fs/promises';
import { existsSync } from 'node:fs';
import { createHash } from 'node:crypto';
import { join } from 'node:path';
import { paths } from './config.js';

const MAX_TURNS = 24;

function fileFor(platform, conversationId) {
  const safe = createHash('sha1').update(`${platform}:${conversationId}`).digest('hex').slice(0, 16);
  return join(paths.memoryDir, `${platform}-${safe}.json`);
}

export async function loadHistory(platform, conversationId) {
  const f = fileFor(platform, conversationId);
  if (!existsSync(f)) return [];
  try {
    return JSON.parse(await readFile(f, 'utf8'));
  } catch {
    return [];
  }
}

export async function appendTurn(platform, conversationId, userMsg, assistantMsg) {
  const f = fileFor(platform, conversationId);
  await mkdir(paths.memoryDir, { recursive: true });
  const history = await loadHistory(platform, conversationId);
  history.push({ role: 'user', content: userMsg });
  history.push({ role: 'assistant', content: assistantMsg });
  while (history.length > MAX_TURNS * 2) history.shift();
  await writeFile(f, JSON.stringify(history, null, 2));
}

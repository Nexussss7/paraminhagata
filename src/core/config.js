import { readFile, writeFile, mkdir } from 'node:fs/promises';
import { existsSync } from 'node:fs';
import { homedir } from 'node:os';
import { dirname, join } from 'node:path';

const CONFIG_DIR = process.env.LOBSTER_HOME || join(homedir(), '.lobster');
const CONFIG_PATH = join(CONFIG_DIR, 'config.json');

export const paths = {
  configDir: CONFIG_DIR,
  configFile: CONFIG_PATH,
  memoryDir: join(CONFIG_DIR, 'memory'),
};

export function defaultConfig() {
  return {
    version: 1,
    brain: {
      provider: 'ollama',
      baseUrl: 'http://127.0.0.1:11434',
      model: 'llama3.1:8b',
      apiKey: '',
    },
    persona: {
      name: 'Lobster',
      vibe: 'quirky',
    },
    adapters: {
      whatsapp: { enabled: false },
      discord: { enabled: false },
      telegram: { enabled: false },
      slack: { enabled: false },
      voice: { enabled: false },
    },
  };
}

export async function loadConfig() {
  if (!existsSync(CONFIG_PATH)) return defaultConfig();
  const raw = await readFile(CONFIG_PATH, 'utf8');
  const merged = mergeDeep(defaultConfig(), JSON.parse(raw));
  return applyEnvOverrides(merged);
}

export async function saveConfig(cfg) {
  await mkdir(dirname(CONFIG_PATH), { recursive: true });
  await writeFile(CONFIG_PATH, JSON.stringify(cfg, null, 2), { mode: 0o600 });
}

function mergeDeep(a, b) {
  if (Array.isArray(a) || Array.isArray(b)) return b ?? a;
  if (typeof a !== 'object' || a === null) return b ?? a;
  if (typeof b !== 'object' || b === null) return b ?? a;
  const out = { ...a };
  for (const k of Object.keys(b)) out[k] = mergeDeep(a[k], b[k]);
  return out;
}

function applyEnvOverrides(cfg) {
  const e = process.env;
  if (e.LOBSTER_BRAIN_PROVIDER) cfg.brain.provider = e.LOBSTER_BRAIN_PROVIDER;
  if (e.LOBSTER_BRAIN_BASE_URL) cfg.brain.baseUrl = e.LOBSTER_BRAIN_BASE_URL;
  if (e.LOBSTER_BRAIN_MODEL) cfg.brain.model = e.LOBSTER_BRAIN_MODEL;
  if (e.LOBSTER_BRAIN_API_KEY) cfg.brain.apiKey = e.LOBSTER_BRAIN_API_KEY;

  if (e.DISCORD_BOT_TOKEN) cfg.adapters.discord.token = e.DISCORD_BOT_TOKEN;
  if (e.LOBSTER_OWNER_DISCORD) cfg.adapters.discord.owner = e.LOBSTER_OWNER_DISCORD;

  if (e.TELEGRAM_BOT_TOKEN) cfg.adapters.telegram.token = e.TELEGRAM_BOT_TOKEN;
  if (e.LOBSTER_OWNER_TELEGRAM) cfg.adapters.telegram.owner = e.LOBSTER_OWNER_TELEGRAM;

  if (e.SLACK_BOT_TOKEN) cfg.adapters.slack.botToken = e.SLACK_BOT_TOKEN;
  if (e.SLACK_APP_TOKEN) cfg.adapters.slack.appToken = e.SLACK_APP_TOKEN;
  if (e.SLACK_SIGNING_SECRET) cfg.adapters.slack.signingSecret = e.SLACK_SIGNING_SECRET;
  if (e.LOBSTER_OWNER_SLACK) cfg.adapters.slack.owner = e.LOBSTER_OWNER_SLACK;

  if (e.LOBSTER_OWNER_WHATSAPP) cfg.adapters.whatsapp.owner = e.LOBSTER_OWNER_WHATSAPP;

  if (e.LOBSTER_VOICE_PORT) cfg.adapters.voice.port = Number(e.LOBSTER_VOICE_PORT);
  if (e.LOBSTER_VOICE_TOKEN) cfg.adapters.voice.token = e.LOBSTER_VOICE_TOKEN;
  if (e.LOBSTER_STT_URL) cfg.adapters.voice.sttUrl = e.LOBSTER_STT_URL;
  if (e.LOBSTER_TTS_URL) cfg.adapters.voice.ttsUrl = e.LOBSTER_TTS_URL;

  return cfg;
}

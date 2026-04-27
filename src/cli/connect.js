import { input, password, confirm } from '@inquirer/prompts';
import { randomBytes } from 'node:crypto';
import { loadConfig, saveConfig } from '../core/config.js';
import { ok, info, warn, dim, claw } from './ui.js';

const link = (label, url) => `${label}: ${dim(url)}`;

export async function runConnect(platform) {
  const cfg = await loadConfig();
  cfg.adapters = cfg.adapters || {};
  cfg.adapters[platform] = cfg.adapters[platform] || {};
  cfg.adapters[platform].enabled = true;

  switch (platform) {
    case 'whatsapp': await connectWhatsApp(cfg); break;
    case 'discord':  await connectDiscord(cfg);  break;
    case 'telegram': await connectTelegram(cfg); break;
    case 'slack':    await connectSlack(cfg);    break;
    case 'voice':    await connectVoice(cfg);    break;
    default: throw new Error(`Unknown platform: ${platform}`);
  }

  await saveConfig(cfg);
  ok(`${platform} ready.`);
}

async function connectWhatsApp(cfg) {
  console.log(`${claw()} WhatsApp uses ${dim('whatsapp-web.js')} — I'll open a QR code on first run.`);
  console.log('  ' + dim('You scan it from WhatsApp → Settings → Linked Devices → Link a device.'));
  cfg.adapters.whatsapp.owner = await input({
    message: 'Your WhatsApp number with country code (no + or spaces), e.g. 5511999999999. Leave blank to allow anyone:',
    default: cfg.adapters.whatsapp.owner || '',
  });
  cfg.adapters.whatsapp.sessionDir = cfg.adapters.whatsapp.sessionDir || '.wwebjs_auth';
  info('On first start I\'ll print a QR — scan it once and I stay logged in.');
}

async function connectDiscord(cfg) {
  console.log(`${claw()} Discord bot setup:`);
  console.log('  ' + link('1) Create an app', 'https://discord.com/developers/applications'));
  console.log('  ' + dim('2) Bot tab → Reset Token → copy it'));
  console.log('  ' + dim('3) Privileged Gateway Intents → enable MESSAGE CONTENT INTENT'));
  console.log('  ' + dim('4) OAuth2 → URL Generator → scopes: bot, applications.commands → permissions: Send Messages, Read Message History → invite to your server (or leave it for DMs only)'));

  cfg.adapters.discord.token = await password({
    message: 'Bot token:',
    mask: '•',
    default: cfg.adapters.discord.token || '',
  });
  cfg.adapters.discord.owner = await input({
    message: 'Your Discord user ID (Developer Mode → right-click your name → Copy ID). Blank = anyone can DM:',
    default: cfg.adapters.discord.owner || '',
  });
}

async function connectTelegram(cfg) {
  console.log(`${claw()} Telegram bot setup:`);
  console.log('  ' + dim('1) Open @BotFather in Telegram → /newbot → follow the prompts'));
  console.log('  ' + dim('2) Copy the HTTP API token it gives you'));
  console.log('  ' + dim('3) DM your new bot once so it can talk back'));

  cfg.adapters.telegram.token = await password({
    message: 'Bot token:',
    mask: '•',
    default: cfg.adapters.telegram.token || '',
  });
  cfg.adapters.telegram.owner = await input({
    message: 'Your Telegram user ID (DM @userinfobot to find it). Blank = anyone can message:',
    default: cfg.adapters.telegram.owner || '',
  });
}

async function connectSlack(cfg) {
  console.log(`${claw()} Slack app setup (Socket Mode — no public URL needed):`);
  console.log('  ' + link('1) Create app from manifest', 'https://api.slack.com/apps?new_app=1'));
  console.log('  ' + dim('2) Socket Mode → enable → generate App-Level Token with connections:write scope (xapp-...)'));
  console.log('  ' + dim('3) OAuth & Permissions → Bot scopes: chat:write, im:history, im:read, im:write, app_mentions:read'));
  console.log('  ' + dim('4) Install to workspace → copy Bot User OAuth Token (xoxb-...)'));
  console.log('  ' + dim('5) Event Subscriptions → enable → subscribe to bot events: message.im, app_mention'));

  cfg.adapters.slack.botToken = await password({
    message: 'Bot User OAuth Token (xoxb-…):',
    mask: '•',
    default: cfg.adapters.slack.botToken || '',
  });
  cfg.adapters.slack.appToken = await password({
    message: 'App-Level Token (xapp-…):',
    mask: '•',
    default: cfg.adapters.slack.appToken || '',
  });
  cfg.adapters.slack.signingSecret = await password({
    message: 'Signing Secret:',
    mask: '•',
    default: cfg.adapters.slack.signingSecret || '',
  });
  cfg.adapters.slack.owner = await input({
    message: 'Your Slack user ID (click your name → View profile → ⋯ → Copy member ID). Blank = anyone:',
    default: cfg.adapters.slack.owner || '',
  });
}

async function connectVoice(cfg) {
  console.log(`${claw()} Voice bridge: a tiny HTTP server your phone hits over your home network or Tailscale.`);
  cfg.adapters.voice.port = Number(await input({
    message: 'Port to listen on:',
    default: String(cfg.adapters.voice.port || 4567),
  }));
  const generate = await confirm({
    message: 'Generate a fresh shared secret? (recommended — your phone uses it as a bearer token)',
    default: !cfg.adapters.voice.token,
  });
  if (generate) cfg.adapters.voice.token = randomBytes(24).toString('base64url');
  console.log('  ' + dim(`Shared secret: ${cfg.adapters.voice.token}`));

  cfg.adapters.voice.sttUrl = await input({
    message: 'Speech-to-text endpoint (whisper.cpp server):',
    default: cfg.adapters.voice.sttUrl || 'http://127.0.0.1:8080/inference',
  });
  cfg.adapters.voice.ttsUrl = await input({
    message: 'Text-to-speech endpoint (Piper/Coqui-TTS, returns audio):',
    default: cfg.adapters.voice.ttsUrl || 'http://127.0.0.1:5002/api/tts',
  });

  warn('Mobile setup: see docs/voice-mobile.md for iPhone Shortcuts and Android Tasker recipes.');
}

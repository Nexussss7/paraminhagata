import { loadConfig } from '../core/config.js';
import { pingBrain } from '../core/brain.js';
import { banner, ok, warn, error, info, dim } from './ui.js';

export async function runDoctor() {
  banner();
  const cfg = await loadConfig();
  if (!cfg) {
    error('No config found. Run `lobster init` first.');
    return;
  }

  info(`Brain: ${cfg.brain.provider} → ${cfg.brain.baseUrl} (${cfg.brain.model})`);
  const reachable = await pingBrain(cfg.brain).catch((e) => e);
  if (reachable === true) ok('Model server reachable.');
  else error(`Model server unreachable: ${reachable?.message || reachable}`);

  const adapters = cfg.adapters || {};
  for (const [name, a] of Object.entries(adapters)) {
    if (!a.enabled) {
      console.log(`${dim('·')} ${name}: ${dim('disabled')}`);
      continue;
    }
    const missing = checkAdapter(name, a);
    if (missing.length === 0) ok(`${name}: configured`);
    else warn(`${name}: missing ${missing.join(', ')}`);
  }
}

function checkAdapter(name, a) {
  const need = {
    whatsapp: [],                        // QR-based, no creds needed
    discord: ['token'],
    telegram: ['token'],
    slack: ['botToken', 'appToken', 'signingSecret'],
    voice: ['port', 'token', 'sttUrl', 'ttsUrl'],
  }[name] || [];
  return need.filter((k) => !a[k]);
}

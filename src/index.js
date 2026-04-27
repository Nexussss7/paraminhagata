// Programmatic entry point. The CLI calls this; you can also import it directly:
//   import { startLobster } from './src/index.js';
//   const sup = await startLobster();
import { loadConfig } from './core/config.js';
import { createRouter } from './core/router.js';
import { makeLogger } from './core/logger.js';

const log = makeLogger('lobster');

const ADAPTERS = {
  whatsapp: () => import('./adapters/whatsapp.js').then((m) => m.startWhatsApp),
  discord:  () => import('./adapters/discord.js').then((m) => m.startDiscord),
  telegram: () => import('./adapters/telegram.js').then((m) => m.startTelegram),
  slack:    () => import('./adapters/slack.js').then((m) => m.startSlack),
  voice:    () => import('./adapters/voice.js').then((m) => m.startVoice),
};

export async function startLobster({ only } = {}) {
  const cfg = await loadConfig();
  const handle = createRouter(cfg);
  const enabled = Object.entries(cfg.adapters || {})
    .filter(([name, a]) => a?.enabled && (!only || only.includes(name)))
    .map(([name]) => name);

  if (enabled.length === 0) {
    log.warn('No adapters enabled. Run `lobster init` (or pass names: `lobster start discord`).');
  }

  const running = [];
  for (const name of enabled) {
    try {
      const start = await ADAPTERS[name]();
      const handle$ = (env) => handle(env);
      const adapter = await start(cfg, handle$);
      running.push(adapter);
      log.info(`${name} ✓`);
    } catch (err) {
      log.error(`${name} failed to start:`, err.message);
    }
  }

  return {
    config: cfg,
    running,
    stop: async () => {
      for (const a of running) {
        try { await a.stop(); } catch (e) { log.warn(`${a.name} stop failed:`, e.message); }
      }
    },
  };
}

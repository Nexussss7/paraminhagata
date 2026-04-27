import qrcode from 'qrcode-terminal';
import { makeLogger } from '../core/logger.js';

const log = makeLogger('whatsapp');

export async function startWhatsApp(cfg, handle) {
  const a = cfg.adapters.whatsapp;
  // Lazy import: heavy native deps shouldn't load unless this adapter is on.
  const { Client, LocalAuth } = await import('whatsapp-web.js');

  const client = new Client({
    authStrategy: new LocalAuth({ dataPath: a.sessionDir || '.wwebjs_auth' }),
    puppeteer: { args: ['--no-sandbox', '--disable-setuid-sandbox'] },
  });

  client.on('qr', (qr) => {
    log.info('Scan this QR in WhatsApp → Linked Devices:');
    qrcode.generate(qr, { small: true });
  });
  client.on('ready', () => log.info('WhatsApp linked.'));
  client.on('auth_failure', (m) => log.error('auth failure:', m));
  client.on('disconnected', (r) => log.warn('disconnected:', r));

  client.on('message', async (msg) => {
    try {
      if (msg.fromMe) return;
      if (msg.from.endsWith('@g.us')) return;          // ignore groups by default
      if (msg.type !== 'chat') return;                  // skip stickers/audio for now

      const fromNumber = msg.from.replace(/@c\.us$/, '');
      const isOwner = !a.owner || fromNumber === a.owner;
      if (!isOwner) return;                             // single-owner mode by default

      const reply = await handle({
        platform: 'whatsapp',
        conversationId: msg.from,
        userId: fromNumber,
        text: msg.body,
        isOwner: true,
      });
      if (reply) await msg.reply(reply);
    } catch (err) {
      log.error('handler failed:', err.message);
    }
  });

  await client.initialize();
  return {
    name: 'whatsapp',
    stop: async () => { try { await client.destroy(); } catch { /* ignore */ } },
  };
}

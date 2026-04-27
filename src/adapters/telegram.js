import { makeLogger } from '../core/logger.js';

const log = makeLogger('telegram');

export async function startTelegram(cfg, handle) {
  const a = cfg.adapters.telegram;
  if (!a.token) throw new Error('Telegram token missing — run `lobster connect telegram`.');

  const TelegramBot = (await import('node-telegram-bot-api')).default;
  const bot = new TelegramBot(a.token, { polling: true });

  const me = await bot.getMe();
  log.info(`Logged in as @${me.username}`);

  bot.on('polling_error', (err) => log.error('polling:', err.message));

  bot.on('message', async (msg) => {
    try {
      if (!msg.text) return;
      const userId = String(msg.from?.id || '');
      const isOwner = !a.owner || userId === a.owner;
      if (!isOwner) return;

      const reply = await handle({
        platform: 'telegram',
        conversationId: String(msg.chat.id),
        userId,
        text: msg.text,
        isOwner: true,
      });
      if (reply) await bot.sendMessage(msg.chat.id, reply, { reply_to_message_id: msg.message_id });
    } catch (err) {
      log.error('handler failed:', err.message);
    }
  });

  return {
    name: 'telegram',
    stop: async () => { try { await bot.stopPolling(); } catch { /* ignore */ } },
  };
}

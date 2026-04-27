import { makeLogger } from '../core/logger.js';

const log = makeLogger('slack');

export async function startSlack(cfg, handle) {
  const a = cfg.adapters.slack;
  if (!a.botToken || !a.appToken || !a.signingSecret) {
    throw new Error('Slack credentials missing — run `lobster connect slack`.');
  }

  const { App } = await import('@slack/bolt');
  const app = new App({
    token: a.botToken,
    appToken: a.appToken,
    signingSecret: a.signingSecret,
    socketMode: true,
  });

  const respond = async ({ event, say }) => {
    try {
      if (event.bot_id || event.subtype) return;
      const isOwner = !a.owner || event.user === a.owner;
      if (!isOwner) return;

      const text = (event.text || '').replace(/<@[^>]+>/g, '').trim();
      const reply = await handle({
        platform: 'slack',
        conversationId: event.channel,
        userId: event.user,
        text,
        isOwner: true,
      });
      if (reply) await say({ text: reply, thread_ts: event.thread_ts });
    } catch (err) {
      log.error('handler failed:', err.message);
    }
  };

  app.event('message', respond);
  app.event('app_mention', respond);

  await app.start();
  log.info('Slack Socket Mode connected.');
  return {
    name: 'slack',
    stop: async () => { try { await app.stop(); } catch { /* ignore */ } },
  };
}

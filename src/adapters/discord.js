import { makeLogger } from '../core/logger.js';

const log = makeLogger('discord');

export async function startDiscord(cfg, handle) {
  const a = cfg.adapters.discord;
  if (!a.token) throw new Error('Discord token missing — run `lobster connect discord`.');

  const { Client, GatewayIntentBits, Partials, Events } = await import('discord.js');
  const client = new Client({
    intents: [
      GatewayIntentBits.Guilds,
      GatewayIntentBits.GuildMessages,
      GatewayIntentBits.MessageContent,
      GatewayIntentBits.DirectMessages,
    ],
    partials: [Partials.Channel, Partials.Message],
  });

  client.once(Events.ClientReady, (c) => log.info(`Logged in as ${c.user.tag}`));

  client.on(Events.MessageCreate, async (msg) => {
    try {
      if (msg.author.bot) return;
      const isDM = !msg.guildId;
      const mentioned = msg.mentions?.has?.(client.user);
      // In DMs answer everything; in servers only on @-mention.
      if (!isDM && !mentioned) return;

      const isOwner = !a.owner || msg.author.id === a.owner;
      if (!isOwner) return;

      const text = mentioned
        ? msg.content.replace(new RegExp(`<@!?${client.user.id}>`, 'g'), '').trim()
        : msg.content;

      const reply = await handle({
        platform: 'discord',
        conversationId: msg.channelId,
        userId: msg.author.id,
        text,
        isOwner: true,
      });
      if (reply) await msg.reply(reply.slice(0, 1900));   // Discord 2k char hard cap
    } catch (err) {
      log.error('handler failed:', err.message);
    }
  });

  await client.login(a.token);
  return {
    name: 'discord',
    stop: async () => { try { await client.destroy(); } catch { /* ignore */ } },
  };
}

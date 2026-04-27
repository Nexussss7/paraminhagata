import { startLobster } from '../index.js';
import { banner, claw, dim, ok } from './ui.js';

export async function runStart({ only } = {}) {
  banner();
  console.log(`${claw()} Waking up...`);
  const supervisor = await startLobster({ only });

  const names = supervisor.running.map((a) => a.name).join(', ') || dim('(none — check your config)');
  ok(`Online via: ${names}`);
  console.log(`${dim('Press Ctrl+C to put me back in the tank.')}`);

  const shutdown = async (sig) => {
    console.log();
    console.log(`${claw()} ${sig} received — packing up.`);
    await supervisor.stop();
    process.exit(0);
  };
  process.on('SIGINT', () => shutdown('SIGINT'));
  process.on('SIGTERM', () => shutdown('SIGTERM'));
}

#!/usr/bin/env node
import { banner, claw, dim, error } from '../src/cli/ui.js';

const [, , cmd, ...rest] = process.argv;

const help = () => {
  banner();
  console.log(`${claw()} Usage:
  lobster init                Walk through first-time setup
  lobster connect <platform>  Re-link one chat platform (whatsapp|discord|telegram|slack|voice)
  lobster start [...names]    Boot the assistant (all configured adapters by default)
  lobster doctor              Check brain + adapter health
  lobster help                Show this message

${dim('Lobster is local-first. Your conversations never leave your machine unless you tell them to.')}
`);
};

try {
  switch (cmd) {
    case 'init': {
      const { runInit } = await import('../src/cli/init.js');
      await runInit();
      break;
    }
    case 'connect': {
      if (!rest[0]) {
        error('Tell me which one to connect: whatsapp | discord | telegram | slack | voice');
        process.exit(2);
      }
      const { runConnect } = await import('../src/cli/connect.js');
      await runConnect(rest[0]);
      break;
    }
    case 'start': {
      const { runStart } = await import('../src/cli/start.js');
      await runStart({ only: rest.length ? rest : null });
      break;
    }
    case 'doctor': {
      const { runDoctor } = await import('../src/cli/doctor.js');
      await runDoctor();
      break;
    }
    case undefined:
    case 'help':
    case '-h':
    case '--help':
      help();
      break;
    default:
      error(`Unknown command: ${cmd}`);
      help();
      process.exit(2);
  }
} catch (err) {
  error(err?.stack || String(err));
  process.exit(1);
}

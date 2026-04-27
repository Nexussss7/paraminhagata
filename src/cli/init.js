import { input, password, select, checkbox, confirm } from '@inquirer/prompts';
import ora from 'ora';
import { banner, claw, ok, info, warn, step, dim } from './ui.js';
import { loadConfig, saveConfig, defaultConfig } from '../core/config.js';
import { pingBrain } from '../core/brain.js';
import { runConnect } from './connect.js';

export async function runInit() {
  banner();
  console.log(`${claw()} Hi! I'm Lobster. Let's get you set up — pinch-promise it'll be quick.\n`);

  const cfg = { ...defaultConfig(), ...(await loadConfig()) };

  // ---- Step 1: brain ----
  step(1, 4, 'Pick a local brain.');
  const provider = await select({
    message: 'Which model server should I use?',
    default: cfg.brain.provider,
    choices: [
      { name: 'Ollama (recommended — runs locally on your Mac/PC)', value: 'ollama' },
      { name: 'OpenAI-compatible server (LM Studio, llama.cpp, vLLM, …)', value: 'openai-compatible' },
    ],
  });

  const baseUrl = await input({
    message: 'Base URL of the model server:',
    default: cfg.brain.baseUrl || (provider === 'ollama' ? 'http://127.0.0.1:11434' : 'http://127.0.0.1:1234/v1'),
  });

  const model = await input({
    message: 'Model name:',
    default: cfg.brain.model || (provider === 'ollama' ? 'llama3.1:8b' : 'local-model'),
  });

  let apiKey = '';
  if (provider === 'openai-compatible') {
    apiKey = await password({ message: 'API key (leave blank if your server doesn\'t need one):', mask: '•' });
  }

  cfg.brain = { provider, baseUrl, model, apiKey };

  const spinner = ora('Pinging the brain...').start();
  const reachable = await pingBrain(cfg.brain).catch(() => false);
  if (reachable) spinner.succeed('Brain is awake.');
  else spinner.warn('Couldn\'t reach the model server yet — that\'s fine, you can start it later.');

  // ---- Step 2: persona ----
  step(2, 4, 'Pick your assistant\'s name and vibe.');
  cfg.persona.name = await input({ message: 'Name:', default: cfg.persona.name || 'Lobster' });
  cfg.persona.vibe = await select({
    message: 'Personality dial:',
    default: cfg.persona.vibe || 'quirky',
    choices: [
      { name: 'Quirky (lobster puns encouraged)', value: 'quirky' },
      { name: 'Warm (friendly assistant, fewer puns)', value: 'warm' },
      { name: 'Deadpan (gets the job done)', value: 'deadpan' },
    ],
  });

  // ---- Step 3: platforms ----
  step(3, 4, 'Pick the chat apps to plug into.');
  const adapters = await checkbox({
    message: 'Where should I be reachable?',
    choices: [
      { name: 'WhatsApp (scan QR with your phone)', value: 'whatsapp', checked: !!cfg.adapters?.whatsapp?.enabled },
      { name: 'Discord (bot token)', value: 'discord', checked: !!cfg.adapters?.discord?.enabled },
      { name: 'Telegram (BotFather token)', value: 'telegram', checked: !!cfg.adapters?.telegram?.enabled },
      { name: 'Slack (Socket Mode app)', value: 'slack', checked: !!cfg.adapters?.slack?.enabled },
      { name: 'Voice bridge (iPhone Shortcuts / Android Tasker)', value: 'voice', checked: !!cfg.adapters?.voice?.enabled },
    ],
  });

  cfg.adapters = cfg.adapters || {};
  for (const name of ['whatsapp', 'discord', 'telegram', 'slack', 'voice']) {
    cfg.adapters[name] = cfg.adapters[name] || {};
    cfg.adapters[name].enabled = adapters.includes(name);
  }

  await saveConfig(cfg);
  ok('Config saved.');

  // ---- Step 4: per-platform connect ----
  step(4, 4, 'Wire up each platform.');
  for (const name of adapters) {
    info(`Setting up ${name}...`);
    await runConnect(name);
  }

  console.log();
  console.log(`${claw()} All set. Wake me up with ${dim('lobster start')} — I'll be in the kelp until then.`);
  if (!reachable) {
    warn(`Heads up: I couldn't reach your model server. Start it (e.g. ${dim('ollama serve')}) and pull a model (${dim(`ollama pull ${cfg.brain.model}`)}) before ${dim('lobster start')}.`);
  }

  const launch = await confirm({ message: 'Start me up now?', default: false });
  if (launch) {
    const { runStart } = await import('./start.js');
    await runStart({});
  }
}

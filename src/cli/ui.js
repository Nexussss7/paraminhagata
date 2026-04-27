import chalk from 'chalk';

const RED = chalk.hex('#ff5b6e');
const SHELL = chalk.hex('#ffd2c4');
const SEAFOAM = chalk.hex('#7fd1b9');
const DEEP = chalk.hex('#1f4068');

export const claw = () => RED('🦞');
export const dim = (s) => chalk.gray(s);
export const ok = (s) => console.log(`${SEAFOAM('✓')} ${s}`);
export const info = (s) => console.log(`${claw()} ${s}`);
export const warn = (s) => console.log(`${chalk.yellow('!')} ${s}`);
export const error = (s) => console.error(`${RED('✗')} ${s}`);
export const step = (n, total, s) => console.log(`${dim(`[${n}/${total}]`)} ${s}`);

export const banner = () => {
  console.log();
  console.log(RED('   ___          _         _            '));
  console.log(RED('  | _ \\___  ___| |__ ___| |_ ___ _ _  '));
  console.log(SHELL('  |   / _ \\/ -_) \'_ (_-<  _/ -_) \'_| '));
  console.log(SHELL('  |_|_\\___/\\___|_.__/__/\\__\\___|_|   '));
  console.log(`        ${DEEP('your private, local-first assistant')}`);
  console.log();
};

import chalk from 'chalk';

const stamp = () => chalk.gray(new Date().toISOString().slice(11, 19));
const tag = (name) => chalk.hex('#ff5b6e').bold(`[${name}]`);

export function makeLogger(name) {
  return {
    info: (...args) => console.log(stamp(), tag(name), ...args),
    warn: (...args) => console.warn(stamp(), tag(name), chalk.yellow('WARN'), ...args),
    error: (...args) => console.error(stamp(), tag(name), chalk.red('ERR '), ...args),
    debug: (...args) => process.env.LOBSTER_DEBUG && console.log(stamp(), tag(name), chalk.gray('dbg'), ...args),
  };
}

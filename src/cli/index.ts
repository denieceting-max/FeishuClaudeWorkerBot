import { Command } from 'commander';
import pkg from '../../package.json';
import {
  runServiceRestart,
  runServiceStart,
  runServiceStatus,
  runServiceStop,
} from './commands/service';
import { runStart } from './commands/start';

const program = new Command();

program
  .name('feishu-claude-worker-bot')
  .description('Bridge Feishu/Lark messenger with local Claude Code agent')
  .version(pkg.version, '-v, --version');

// === process-level commands (work directly on bridge processes) ===

program
  .command('run')
  .description('Run the bridge in the foreground (was `start` in older versions)')
  .option('-c, --config <path>', 'path to config file')
  .option('--skip-check-lark-cli', 'skip lark-cli pre-flight check (auto-install + bind)')
  .action(async (opts: { config?: string; skipCheckLarkCli?: boolean }) => {
    await runStart(opts);
  });

// === service-level commands (OS-managed daemon: launchd/systemd/schtasks) ===

program
  .command('start')
  .description('Install (if needed) and start the bridge as an OS-managed daemon')
  .option('--skip-check-lark-cli', 'skip lark-cli pre-flight check (auto-install + bind)')
  .action(async (opts: { skipCheckLarkCli?: boolean }) => {
    await runServiceStart(opts);
  });

program
  .command('stop')
  .description('Stop the OS-managed daemon (unload from launchd; plist stays)')
  .action(async () => {
    await runServiceStop();
  });

program
  .command('restart')
  .description('Restart the OS-managed daemon')
  .action(async () => {
    await runServiceRestart();
  });

program
  .command('status')
  .description('Show OS service status (pid, last exit, log paths)')
  .action(async () => {
    await runServiceStatus();
  });

program.parseAsync(process.argv).catch((err: unknown) => {
  console.error(err);
  process.exit(1);
});

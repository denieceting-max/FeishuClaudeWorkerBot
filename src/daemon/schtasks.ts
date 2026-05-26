import { spawnSync } from 'node:child_process';
import { existsSync } from 'node:fs';
import { mkdir, rm, writeFile } from 'node:fs/promises';
import { dirname } from 'node:path';
import {
  WINDOWS_TASK_NAME,
  daemonLogDir,
  daemonStderrPath,
  daemonStdoutPath,
  windowsLauncherCmdPath,
  windowsStartupCmdPath,
} from './paths';
import { readAndPrune } from '../runtime/registry';

export interface LauncherInputs {
  /** Absolute path to node.exe. */
  nodePath: string;
  /** Absolute path to the bridge CLI entry. */
  bridgeEntryPath: string;
  /** PATH for the child process; baked into the .cmd via `set PATH=`. */
  envPath: string;
}

/**
 * Generate the .cmd wrapper script that the scheduled task actually invokes.
 *
 * schtasks `/TR` can accept a direct command, but we need stdout/stderr
 * redirection + a PATH override so child tools (lark-cli, claude) resolve
 * correctly when the daemon runs under Task Scheduler. A `.cmd` script
 * is the natural place for both.
 *
 * `@echo off` keeps the script's own commands out of the daemon log.
 * `>>` / `2>>` append (not truncate) so log history is preserved across
 * daemon restarts.
 */
export function buildLauncherCmd(inputs: LauncherInputs): string {
  return [
    '@echo off',
    `set "PATH=${inputs.envPath}"`,
    `"${inputs.nodePath}" "${inputs.bridgeEntryPath}" run >> "${daemonStdoutPath()}" 2>> "${daemonStderrPath()}"`,
    '',
  ].join('\r\n');
}

function buildStartupCmd(): string {
  return [
    '@echo off',
    `start "" /min "${windowsLauncherCmdPath()}"`,
    '',
  ].join('\r\n');
}

async function writeLauncherCmd(): Promise<void> {
  const bridgeEntryPath = process.argv[1];
  if (!bridgeEntryPath) {
    throw new Error('cannot determine bridge entry path (process.argv[1] is empty)');
  }
  const content = buildLauncherCmd({
    nodePath: process.execPath,
    bridgeEntryPath,
    envPath: process.env.PATH ?? '',
  });
  const cmdPath = windowsLauncherCmdPath();
  await mkdir(dirname(cmdPath), { recursive: true });
  await mkdir(daemonLogDir(), { recursive: true });
  await writeFile(cmdPath, content, 'utf8');
}

async function writeStartupCmd(): Promise<void> {
  const startupPath = windowsStartupCmdPath();
  await mkdir(dirname(startupPath), { recursive: true });
  await writeFile(startupPath, buildStartupCmd(), 'utf8');
}

function runLauncherNow(): SchtasksResult {
  const r = spawnSync('cmd.exe', ['/c', 'start', '', '/min', windowsLauncherCmdPath()], {
    encoding: 'utf8',
  });
  return {
    ok: r.status === 0,
    stderr: r.stderr ?? '',
    stdout: r.stdout ?? '',
  };
}

function fallbackInstalled(): boolean {
  return existsSync(windowsStartupCmdPath());
}

interface SchtasksResult {
  ok: boolean;
  stderr: string;
  stdout: string;
}

function runSchtasks(args: string[]): SchtasksResult {
  const r = spawnSync('schtasks', args, { encoding: 'utf8' });
  return {
    ok: r.status === 0,
    stderr: r.stderr ?? '',
    stdout: r.stdout ?? '',
  };
}

/**
 * Create (or overwrite) the scheduled task. Trigger: ONLOGON.
 * `/RL LIMITED` runs as the current user without admin elevation.
 * `/F` overwrites if the task already exists.
 *
 * The /TR value is the .cmd wrapper path. Schtasks treats /TR as a command
 * line, so wrapping in quotes keeps spaces in the path intact.
 */
export async function installTask(): Promise<SchtasksResult> {
  await writeLauncherCmd();
  const result = runSchtasks([
    '/Create',
    '/F',
    '/SC',
    'ONLOGON',
    '/RL',
    'LIMITED',
    '/TN',
    WINDOWS_TASK_NAME,
    '/TR',
    `"${windowsLauncherCmdPath()}"`,
  ]);
  if (result.ok) return result;
  await writeStartupCmd();
  return {
    ok: true,
    stderr: `${result.stderr}\nFALLBACK: startup-folder`,
    stdout: 'Installed startup-folder fallback',
  };
}

/** Start the task now (regardless of trigger). */
export function runTask(): SchtasksResult {
  if (fallbackInstalled() && !isRealTaskRegistered()) {
    return runLauncherNow();
  }
  return runSchtasks(['/Run', '/TN', WINDOWS_TASK_NAME]);
}

/** End the running instance. Task stays registered for next logon. */
export function endTask(): SchtasksResult {
  if (fallbackInstalled() && !isRealTaskRegistered()) {
    const entries = readAndPrune();
    for (const entry of entries) {
      try {
        process.kill(entry.pid, 'SIGTERM');
      } catch {
      }
    }
    return { ok: true, stderr: '', stdout: 'Stopped fallback launcher processes' };
  }
  return runSchtasks(['/End', '/TN', WINDOWS_TASK_NAME]);
}

/** Disable autostart (task stays registered but ONLOGON trigger won't fire). */
export function disableTask(): SchtasksResult {
  if (fallbackInstalled() && !isRealTaskRegistered()) {
    return { ok: true, stderr: '', stdout: 'Startup-folder fallback disabled externally by file removal' };
  }
  return runSchtasks(['/Change', '/TN', WINDOWS_TASK_NAME, '/Disable']);
}

/** Re-enable autostart. Called from installTask is unnecessary — /Create /F
 * resets the enabled flag. Only needed if you Disabled and want it back. */
export function enableTask(): SchtasksResult {
  return runSchtasks(['/Change', '/TN', WINDOWS_TASK_NAME, '/Enable']);
}

/** End + disable. The cross-platform "stop = stay stopped" semantic. */
export function endAndDisable(): SchtasksResult {
  const ended = endTask();
  // If the task wasn't running, /End fails; we still want to disable.
  const disabled = disableTask();
  // Surface whichever signal is more informative — disable result wins
  // because the autostart prevention is the user-visible effect.
  return disabled.ok ? disabled : ended.ok ? disabled : ended;
}

/** Schtasks has no native restart — end, wait, run. */
export async function restartTask(): Promise<SchtasksResult> {
  if (fallbackInstalled() && !isRealTaskRegistered()) {
    endTask();
    await waitUntilStopped();
    return runLauncherNow();
  }
  endTask(); // best-effort; ignore if not running
  await waitUntilStopped();
  return runTask();
}

/**
 * `schtasks /Query` returns 0 iff the task is registered. We toss the
 * output (it's verbose); use describeTask for full state.
 */
export function isTaskRegistered(): boolean {
  return isRealTaskRegistered() || fallbackInstalled();
}

function isRealTaskRegistered(): boolean {
  const r = spawnSync('schtasks', ['/Query', '/TN', WINDOWS_TASK_NAME], {
    stdio: ['ignore', 'ignore', 'ignore'],
  });
  return r.status === 0;
}

/**
 * Parse `/Query /V /FO LIST` output for the current run state. Looks for
 * `Status: Running` in the verbose listing. Other states include
 * "Ready" (registered, not currently running) and "Disabled".
 */
export function isTaskRunning(): boolean {
  if (fallbackInstalled() && !isRealTaskRegistered()) {
    return readAndPrune().length > 0;
  }
  const r = runSchtasks(['/Query', '/V', '/FO', 'LIST', '/TN', WINDOWS_TASK_NAME]);
  if (!r.ok) return false;
  return /Status:\s+Running/i.test(r.stdout);
}

export function describeTask(): string {
  if (fallbackInstalled() && !isRealTaskRegistered()) {
    const running = isTaskRunning() ? 'Running' : 'Ready';
    return [
      'Provider: StartupFolder',
      `TaskName: ${WINDOWS_TASK_NAME}`,
      `Status: ${running}`,
      `Launcher: ${windowsLauncherCmdPath()}`,
      `StartupFile: ${windowsStartupCmdPath()}`,
    ].join('\n');
  }
  const r = runSchtasks(['/Query', '/V', '/FO', 'LIST', '/TN', WINDOWS_TASK_NAME]);
  return r.stdout || r.stderr || '';
}

export async function waitUntilStopped(timeoutMs = 5000): Promise<boolean> {
  const deadline = Date.now() + timeoutMs;
  while (Date.now() < deadline) {
    if (!isTaskRunning()) return true;
    await new Promise((r) => setTimeout(r, 200));
  }
  return false;
}

export async function deleteTask(): Promise<SchtasksResult> {
  const r = isRealTaskRegistered()
    ? runSchtasks(['/Delete', '/F', '/TN', WINDOWS_TASK_NAME])
    : { ok: true, stderr: '', stdout: 'No scheduled task registered' };
  // Remove the launcher script too; best-effort.
  if (existsSync(windowsLauncherCmdPath())) {
    await rm(windowsLauncherCmdPath(), { force: true });
  }
  if (existsSync(windowsStartupCmdPath())) {
    await rm(windowsStartupCmdPath(), { force: true });
  }
  return r;
}

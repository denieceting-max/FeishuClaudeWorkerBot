import { homedir } from 'node:os'
import type { LarkChannel, NormalizedMessage } from '@larksuiteoapi/node-sdk'
import type { AgentAdapter } from '../agent/types'
import type { ActiveRuns } from '../bot/active-runs'
import { helpCard, resumeCard, statusCard } from '../card/templates'
import type { AppConfig } from '../config/schema'
import { formatRelTime, listRecentSessions } from '../session/history'
import type { SessionStore } from '../session/store'
import type { WorkspaceStore } from '../workspace/store'

export interface Controls {
  cfg: AppConfig
  restart(): Promise<void>
  exit(): Promise<void>
  configPath: string
  processId: string
}

export interface CommandContext {
  channel: LarkChannel
  msg: NormalizedMessage
  scope: string
  chatMode: 'p2p' | 'group' | 'topic'
  sessions: SessionStore
  workspaces: WorkspaceStore
  agent: AgentAdapter
  activeRuns: ActiveRuns
  controls: Controls
  formValue?: Record<string, unknown>
  fromCardAction?: boolean
}

type Handler = (args: string, ctx: CommandContext) => Promise<void>

const handlers: Record<string, Handler> = {
  '/new': handleNew,
  '/reset': handleNew,
  '/resume': handleResume,
  '/cd': handleCd,
  '/status': handleStatus,
  '/help': handleHelp,
  '/stop': handleStop,
}

export async function tryHandleCommand(ctx: CommandContext): Promise<boolean> {
  const trimmed = ctx.msg.content.trim()
  if (!trimmed.startsWith('/')) return false

  const parts = trimmed.split(/\s+/)
  const cmd = parts[0] ?? ''
  const args = parts.slice(1).join(' ')
  const handler = handlers[cmd]
  if (!handler) return false

  await handler(args, ctx)
  return true
}

export async function runCommandHandler(
  name: string,
  args: string,
  ctx: CommandContext
): Promise<boolean> {
  const handler = handlers[`/${name}`]
  if (!handler) return false
  await handler(args, ctx)
  return true
}

async function reply(ctx: CommandContext, markdown: string): Promise<void> {
  await ctx.channel.send(ctx.msg.chatId, { markdown }, { replyTo: ctx.msg.messageId })
}

function expandTilde(path: string): string {
  if (path === '~') return homedir()
  if (path.startsWith('~/')) return `${homedir()}${path.slice(1)}`
  return path
}

async function handleNew(_args: string, ctx: CommandContext): Promise<void> {
  const interrupted = ctx.activeRuns.interrupt(ctx.scope)
  ctx.sessions.clear(ctx.scope)
  await reply(ctx, interrupted ? '已中断当前任务并开始新会话。' : '已开始新会话。')
}

async function handleCd(args: string, ctx: CommandContext): Promise<void> {
  const input = args.trim()
  if (!input) {
    await reply(ctx, '用法：`/cd <绝对路径>` 或 `/cd ~/xxx`')
    return
  }
  if (!input.startsWith('/') && !input.startsWith('~')) {
    await reply(ctx, '请使用绝对路径，或 `~/xxx` 表示 home 下的子路径。')
    return
  }
  const absolute = expandTilde(input)
  try {
    const stat = await import('node:fs/promises').then((m) => m.stat(absolute))
    if (!stat.isDirectory()) {
      await reply(ctx, `路径不是目录：\`${absolute}\``)
      return
    }
  } catch {
    await reply(ctx, `路径不存在：\`${absolute}\``)
    return
  }
  ctx.activeRuns.interrupt(ctx.scope)
  ctx.workspaces.setCwd(ctx.scope, absolute)
  ctx.sessions.clear(ctx.scope)
  await reply(ctx, `✓ 已切换 cwd 到 \`${absolute}\`\n（session 已重置）`)
}

async function handleResume(args: string, ctx: CommandContext): Promise<void> {
  const parts = args.trim().split(/\s+/).filter(Boolean)
  const sub = parts[0] ?? ''
  const rest = parts.slice(1).join(' ').trim()

  if (sub === 'use' && rest) {
    const cwd = ctx.workspaces.cwdFor(ctx.scope) ?? homedir()
    ctx.activeRuns.interrupt(ctx.scope)
    ctx.sessions.set(ctx.scope, rest, cwd)
    await reply(ctx, `✓ 已恢复会话 \`${rest.slice(0, 8)}…\`。接着发消息就行。`)
    return
  }

  const n = Number.parseInt(sub, 10)
  const limit = Number.isFinite(n) && n > 0 && n <= 20 ? n : 5
  const cwd = ctx.workspaces.cwdFor(ctx.scope) ?? homedir()
  const sessions = await listRecentSessions(cwd, limit)
  const currentSession = ctx.sessions.getRaw(ctx.scope)
  const entries = sessions.map((s) => ({
    sessionId: s.sessionId,
    preview: s.preview,
    relTime: formatRelTime(s.mtime),
    lineCount: s.lineCount,
    current: s.sessionId === currentSession?.sessionId,
  }))
  const card = resumeCard(cwd, entries)
  await ctx.channel.send(ctx.msg.chatId, { card }, { replyTo: ctx.msg.messageId })
}

async function handleStatus(_args: string, ctx: CommandContext): Promise<void> {
  const cwd = ctx.workspaces.cwdFor(ctx.scope) ?? homedir()
  const session = ctx.sessions.getRaw(ctx.scope)
  const card = statusCard({
    cwd,
    sessionId: session?.sessionId,
    sessionStale: Boolean(session && session.cwd !== cwd),
    agentName: ctx.agent.displayName,
    scope: ctx.scope,
    chatMode: ctx.chatMode,
  })
  await ctx.channel.send(ctx.msg.chatId, { card }, { replyTo: ctx.msg.messageId })
}

async function handleStop(_args: string, ctx: CommandContext): Promise<void> {
  ctx.activeRuns.interrupt(ctx.scope)
}

async function handleHelp(_args: string, ctx: CommandContext): Promise<void> {
  await ctx.channel.send(ctx.msg.chatId, { card: helpCard() }, { replyTo: ctx.msg.messageId })
}

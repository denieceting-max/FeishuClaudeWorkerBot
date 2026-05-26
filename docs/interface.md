# 接口说明

## 宿主 CLI 接口
- `feishu-claude-worker-bot run`
  前台运行 bridge
- `feishu-claude-worker-bot start`
  注册并启动本地守护进程
- `feishu-claude-worker-bot stop`
  停止守护进程
- `feishu-claude-worker-bot restart`
  重启守护进程
- `feishu-claude-worker-bot status`
  查看守护状态

## 飞书内命令接口
- `/new` `/reset`
- `/resume [N]`
- `/cd <path>`
- `/status`
- `/stop`
- `/help`

## 配置接口
- 本地配置文件：`~/.feishu-claude-worker-bot/config.json`
- 会话文件：`~/.feishu-claude-worker-bot/sessions.json`
- 工作空间文件：`~/.feishu-claude-worker-bot/workspaces.json`
- 日志目录：`~/.feishu-claude-worker-bot/logs/`

## 外部依赖接口
- 飞书 / Lark Open Platform 长连接消息通道
- 本地 `claude` CLI
- 可选的 `lark-cli` / OAuth / secret provider

# Mac 新电脑运行指南

## 目标
在一台全新的 Mac 上下载本仓库，安装必要工具，并让飞书 / Lark 消息稳定转发给本机 Claude Code。

## 需要满足的条件
- Mac 需要长期开机、联网，并尽量关闭自动睡眠。
- 本机需要安装 Node.js 20 或更高版本。
- 本机需要安装并登录 Claude Code CLI。
- 飞书 / Lark 机器人应用需要完成首次扫码绑定。
- 后台服务需要启动成功，不能只停留在前台调试模式。

## 推荐安装顺序

### 1. 安装 Homebrew
如果新 Mac 没有 Homebrew，先在终端执行：

```bash
/bin/bash -c "$(curl -fsSL https://raw.githubusercontent.com/Homebrew/install/HEAD/install.sh)"
```

安装结束后，按 Homebrew 终端提示把 `brew` 加到 `PATH`。

### 2. 安装 Node.js

```bash
brew install node
node -v
npm -v
```

确认 `node -v` 显示 `v20` 或更高版本。

### 3. 安装 Claude Code CLI
按 Anthropic 官方文档安装 Claude Code CLI。安装后执行：

```bash
claude
```

完成登录，并确认本机可以正常进入 Claude Code。

### 4. 下载本仓库
将下面地址替换成实际 GitHub 仓库地址：

```bash
git clone <你的 GitHub 仓库地址>
cd FeishuClaudeWorkerBot
```

### 5. 安装依赖并构建

```bash
npm install
npm run typecheck
npm run build
```

三条命令都通过后，说明代码包在这台 Mac 上可用。

### 6. 本地启动并完成飞书扫码

```bash
npm link
feishu-claude-worker-bot run
```

首次运行会进入飞书 / Lark 扫码向导。按终端提示扫码，选择或创建 PersonalAgent 应用。

看到类似输出说明接入成功：

```text
✓ 已连接  bot: Lark CLI (...)  agent: Claude Code (claude)
正在监听消息。按 Ctrl+C 退出。
```

### 7. 切换为后台常驻
确认前台模式能回复消息后，按 `Ctrl+C` 退出前台进程，然后执行：

```bash
feishu-claude-worker-bot start
feishu-claude-worker-bot status
```

Mac 会使用 `launchd` 托管后台进程。服务文件位置：

```text
~/Library/LaunchAgents/ai.lark-channel-bridge.bot.plist
```

日志位置：

```text
~/.feishu-claude-worker-bot/logs/
```

## Mac 电源设置建议
为了让 bot 持续可用：
- 系统设置里关闭接入电源时的自动睡眠。
- 不要退出当前 Mac 用户。
- 保持网络稳定。
- 如果使用代理或公司网络，确保终端里的 `claude` 和飞书连接都能访问外网。

## 常用命令

| 命令 | 作用 |
|---|---|
| `feishu-claude-worker-bot run` | 前台调试启动 |
| `feishu-claude-worker-bot start` | 后台启动并设置开机自启 |
| `feishu-claude-worker-bot status` | 查看后台状态和日志路径 |
| `feishu-claude-worker-bot restart` | 重启后台服务 |
| `feishu-claude-worker-bot stop` | 停止后台服务并关闭自启 |

## 迁移已有配置
如果想沿用旧电脑上的飞书应用绑定和会话记录，可以复制旧电脑用户目录下的：

```text
~/.feishu-claude-worker-bot/
```

到 Mac 的同名目录。

如果不复制，也可以在 Mac 上重新运行：

```bash
feishu-claude-worker-bot run
```

然后重新扫码绑定。

## 故障排查

### 飞书没有回复
先检查后台服务：

```bash
feishu-claude-worker-bot status
```

再看日志：

```bash
tail -f ~/.feishu-claude-worker-bot/logs/daemon-stderr.log
tail -f ~/.feishu-claude-worker-bot/logs/daemon-stdout.log
```

### Claude 无法回复
直接在终端执行：

```bash
claude
```

如果这里不能正常使用，飞书桥接也不会正常工作。

### 下载代码后命令不存在
在仓库根目录重新执行：

```bash
npm install
npm run build
npm link
```

再执行：

```bash
feishu-claude-worker-bot --help
```

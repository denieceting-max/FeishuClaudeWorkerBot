# Mac 端 Codex 提示词

## 首次打开仓库时使用
把下面这段直接发给 Mac 上的 Codex：

```text
请用中文工作。你现在在一个飞书接入 Claude Code 的本地桥接项目里。

我的目标是在这台全新的 Mac 上运行这个项目，让飞书 / Lark 消息可以转发给本机 Claude Code，并让它后台常驻。

请先阅读：
- README.zh.md
- docs/mac-new-machine.md
- docs/maintenance.md
- docs/architecture.md
- tasks/lessons.md

然后按顺序帮我检查并执行：
1. 确认当前目录是否是项目根目录。
2. 检查 Node.js 是否已安装且版本 >= 20。
3. 检查 npm 是否可用。
4. 检查 claude CLI 是否已安装并登录。
5. 执行 npm install。
6. 执行 npm run typecheck。
7. 执行 npm run build。
8. 执行 npm link。
9. 先用 feishu-claude-worker-bot run 前台启动，指导我完成飞书扫码。
10. 前台确认能回复后，停止前台进程，执行 feishu-claude-worker-bot start。
11. 执行 feishu-claude-worker-bot status，确认后台运行成功。

注意：
- 不要删除文件。
- 不要修改 package.json、.env、配置文件，除非先问我并得到明确同意。
- 如果命令失败，请先解释失败原因，再给出下一步修复方案。
- 最后请告诉我：当前是否已经能长期运行，以及如果 Mac 重启后是否会自动启动。
```

## 只想让 Codex 检查环境时使用

```text
请用中文工作。帮我检查这台 Mac 是否已经具备运行飞书 Claude 桥接 bot 的条件。

请检查：
1. Node.js 版本是否 >= 20。
2. npm 是否可用。
3. claude CLI 是否已安装并登录。
4. 当前仓库依赖是否已安装。
5. npm run typecheck 是否通过。
6. npm run build 是否通过。
7. feishu-claude-worker-bot 命令是否可用。

只做检查和必要的安装建议，不要删除文件，不要修改核心配置文件。
```

## 已经安装完，只想启动服务时使用

```text
请用中文工作。我已经在 Mac 上安装好项目依赖和 Claude Code CLI。

请帮我启动飞书 Claude 桥接 bot：
1. 先运行 feishu-claude-worker-bot status 看当前状态。
2. 如果没有运行，先用 feishu-claude-worker-bot run 前台启动，让我完成扫码或确认能回复。
3. 前台成功后，帮我切换到后台：feishu-claude-worker-bot start。
4. 再运行 feishu-claude-worker-bot status 确认后台常驻成功。
5. 如果失败，读取 ~/.feishu-claude-worker-bot/logs/ 下的日志并定位原因。

不要删除文件，不要执行 git push，不要修改核心配置文件，除非先得到我的明确同意。
```

## 后续维护时使用

```text
请用中文工作。这个项目是飞书 / Lark 接入本机 Claude Code 的桥接 bot。

请帮我排查它为什么没有回复：
1. 检查 feishu-claude-worker-bot status。
2. 检查 ~/.feishu-claude-worker-bot/logs/daemon-stderr.log 和 daemon-stdout.log。
3. 检查 claude CLI 是否能在终端正常运行。
4. 如果是后台服务问题，优先尝试 feishu-claude-worker-bot restart。
5. 如果是登录或权限问题，请告诉我需要我手动完成哪一步。

不要删除文件，不要修改核心配置文件，除非先得到我的明确同意。
```

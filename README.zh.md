# FeishuClaudeWorkerBot

把飞书 / Lark 消息和本地 Claude Code CLI 打通的轻量 bot，用一条命令起服务，在飞书里和 Claude 对话、让它读图 / 改代码。

[English README](./README.md)

关于能实现的效果，详情可以阅读[飞书文档](https://larkcommunity.feishu.cn/docx/OaRIdFIRFoLM3xxTmKwcetHqn5e)

## 当前定位

- 在飞书（私聊直接发；群里 `@bot`）把消息转给本地的 `claude` CLI，Claude 在你指定的工作目录里工作
- **流式卡片**：Claude 的文本和工具调用实时出现在同一张卡片上，不用傻等
- **会话延续**：每个 chat 独立 session，对话能接着上次说
- **抢占 + 批处理**：中途发新消息会打断旧任务；快速连发几条会合并成一次请求
- **图片 / 文件**：直接发给 bot，Claude 会读本地下载的文件路径
- **卡片按钮**：`/help` `/status` 返回交互卡片，点按钮直接操作

## 前置条件

- Node.js **≥ 20**
- `claude` CLI 已安装并登录：https://docs.anthropic.com/en/docs/claude-code/quickstart
- 一个飞书 / Lark PersonalAgent 应用（首次启动的扫码向导能帮你创建）

## 安装

```bash
npm i -g feishu-claude-worker-bot
```

## 首次启动

```bash
feishu-claude-worker-bot run
```

第一次跑会检测到没配置应用，自动进入扫码向导：

1. 终端渲染一个二维码
2. 用飞书 App 扫码
3. 选择 / 创建 PersonalAgent 应用
4. 成功后凭据写入 `~/.feishu-claude-worker-bot/config.json`

## 命令速查

### 宿主 CLI

**进程层**（在你自己的 shell 里直接跑 bridge）:

```
feishu-claude-worker-bot run [-c <config>]     前台启动 bot
feishu-claude-worker-bot --help                列所有命令
```

**服务层**（让 OS 在后台托管 bridge）:

> ⚠️ 服务层命令必须先全局安装，不能直接用 `npx`。

```
feishu-claude-worker-bot start                 注册（如需）+ 启动后台 daemon
feishu-claude-worker-bot stop                  停止 daemon 并关闭开机自启
feishu-claude-worker-bot restart               重启 daemon
feishu-claude-worker-bot status                查看 daemon 状态
```

daemon 崩溃会被自动拉起，用户登录时也会自动启动。

daemon 的 stdout / stderr 写到 `~/.feishu-claude-worker-bot/logs/daemon-stdout.log` 和 `daemon-stderr.log`。

### 在飞书里用的斜杠命令

| 命令 | 作用 |
|---|---|
| `/new` `/reset` | 清空当前 chat 的会话 |
| `/resume [N]` | 列出并恢复历史会话 |
| `/cd <path>` | 切换工作目录（会重置 session） |
| `/status` | 当前 cwd / session / agent（卡片 + 按钮） |
| `/stop` | 终止当前正在跑的 run（也可点卡片底部 ⏹ 终止 按钮） |
| `/help` | 帮助卡片 |
| 其它 `/xxx` | 原样交给 Claude |

**消息策略**：私聊 = 不需要 @，任何消息都回；群（含话题群）= 默认要 `@bot` 才回；`@all` 永远不响应；云文档评论必须 `@bot`。

## 数据目录

| 路径 | 内容 |
|---|---|
| `~/.feishu-claude-worker-bot/config.json` | 应用凭据 |
| `~/.feishu-claude-worker-bot/sessions.json` | 会话 id + cwd |
| `~/.feishu-claude-worker-bot/workspaces.json` | 工作目录状态 |
| `~/.feishu-claude-worker-bot/media/<chatId>/` | 下载的图片 / 文件 |
| `~/.feishu-claude-worker-bot/logs/YYYY-MM-DD.log` | 结构化运行日志 |
## 说明

当前版本先保留最小可用命令集合：
- 宿主 CLI：`run`、`start`、`stop`、`restart`、`status`
- 飞书命令：`/new`、`/reset`、`/resume`、`/cd`、`/status`、`/stop`、`/help`

以下能力已从主入口裁掉：
- `/account`、`/config`、`/timeout`、`/ps`、`/exit`、`/reconnect`、`/doctor`
- CLI `ps`、`kill`、`unregister`、`secrets`、`migrate`
- 多工作空间命令 `/ws`

**只让我自己用**

`/config` 表单里：
- "用户白名单"：填你自己的 `open_id`
- 其它两栏留空

之后非你发的消息会被 bot 静默丢弃——bot 不会回"你没权限"之类的话，免得暴露它存在。

**只让一小群同事用**

- "用户白名单"：填同事们的 `open_id`，英文逗号分隔
- 其它两栏留空

**bot 只在指定工作群里干活**

私聊不受影响；群里只有名单上的群才触发响应：
- "群白名单"：填想让 bot 工作的群 `chat_id`，英文逗号分隔
- 私聊**永远**不受此约束——意味着你随时能 DM bot 调配置

**谁都能跟 bot 聊，但只有我能改设置**

- "管理员"：填你自己的 `open_id`
- 其它两栏留空

下次别人发 `/account` `/config` `/exit` `/reconnect` `/doctor` `/cd` `/ws` 这些敏感命令，会收到 `❌ 此命令仅管理员可用`。普通对话（让 bot 帮忙做事）不受影响。

**完全收紧**

三栏全填。`/config` 表单会拦下常见误配——比如管理员名单里没把你自己加进去、群白名单里没包含当前会话，提交时会被拒绝并提示原因，不会让你不小心把自己锁在外面。

### 怎么找 `open_id` 和 `chat_id`

最快的办法：让目标用户给 bot 发一条任意消息（群的话就 @bot 一下），然后在终端：

```bash
grep '"event":"enter"' ~/.lark-channel/logs/$(date +%Y-%m-%d).log | tail -5
```

每一行都带 `chatId`（= 群或私聊 ID）和 `senderId`（= 用户 `open_id`），照着复制就行。

也可以查飞书开放平台的"获取用户信息"API，但要先给你的应用加 `contact:user` scope，没必要为了几个 ID 折腾。

### 几点提醒

- 改完 `/config` **下一条消息**就生效，不用重启
- 把任何一栏设成**空字符串** = 不限制（不是"一个都不允许"）
- 想从某种受限状态回到"完全开放"，把对应栏目清空再提交即可
- 私聊不受"群白名单"约束——这是设计上故意的：万一你不小心把所有群都锁死了，**回到 bot 的私聊里发 `/config` 就能解锁**

### 高级：直接改配置文件

不太想登飞书也可以，`/config` 表单背后写的是 `~/.lark-channel/config.json` 的 `preferences.access`：

```json
{
  "preferences": {
    "access": {
      "allowedUsers": ["ou_xxxxxxxxxxxxx"],
      "allowedChats": ["oc_xxxxxxxxxxxxx"],
      "admins":       ["ou_xxxxxxxxxxxxx"]
    }
  }
}
```

手改完之后**重启 bridge** 或者**找一个被允许的会话发 `/reconnect`** 让新配置生效。日常调整还是用 `/config` 表单更省事，直接改文件主要用在"部署脚本里预填"之类的场景。

## 常见问题

**Claude 挂住不回复**：通常是 `claude` CLI 本身没登录，或者 session 指向了不存在的 cwd。发 `/status` 看当前状态；`/new` 重开会话往往就好。

**Claude 子进程假死（卡片停在最后一帧不动）**：从 0.1.20 起支持 idle 探活：claude 一段时间没输出就被 SIGTERM kill，卡片末尾会标 "⏱ N 分钟无响应，已自动终止"。默认关闭。开启方式：`/config` 设全局值（分钟），或 `/timeout 10` 只对当前 session 生效；`/timeout off` 关掉某个 session 的探活；`/timeout default` 清掉 session 覆盖回退到全局。

**图片发过去 Claude 说看不到**：升级到最新版，0.1.0 之前的版本有文件名去重 bug。

## 许可

[MIT](./LICENSE)

# 维护说明

## 运行前提
- Node.js >= 20
- 本地已安装并登录 `claude` CLI
- 已有飞书 / Lark PersonalAgent 应用

## 本地状态目录
- `~/.feishu-claude-worker-bot/config.json`
- `~/.feishu-claude-worker-bot/sessions.json`
- `~/.feishu-claude-worker-bot/workspaces.json`
- `~/.feishu-claude-worker-bot/media/`
- `~/.feishu-claude-worker-bot/logs/`

## 常见维护动作
- 前台调试：`feishu-claude-worker-bot run`
- 后台托管：`feishu-claude-worker-bot start`
- 查看状态：`feishu-claude-worker-bot status`

## Windows 说明
- Windows 当前优先采用“启动文件夹 + 后台启动脚本”的方式实现开机自启
- 不依赖管理员权限
- `start` 会确保自启脚本存在；如果 bot 已在运行，不会强行重启
- 重启系统后会自动在后台拉起 bridge

## 风险点
- 本机退出或网络异常会直接影响服务可用性
- `claude` CLI 登录失效会导致桥接不可用

## 建议
- Windows 场景优先使用守护进程方式运行
- 将 access 控制、管理员和工作空间规则纳入初始配置
- 日志问题优先查 `~/.lark-channel/logs/`

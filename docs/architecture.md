# 系统结构

## 总体架构
新项目采用“飞书长连接通道 + 本地 Claude CLI + 本地状态存储”的架构。

核心链路：
1. 飞书 / Lark 事件进入本地 bridge 通道
2. bridge 解析消息、附件、群聊上下文和命令
3. bridge 调用本地 `claude` CLI
4. Claude 的流式输出和工具调用被渲染成飞书卡片或文本
5. 会话、工作空间、媒体缓存和进程状态保存在本地目录

## 主要模块
- `src/cli/`：命令行入口、前台运行、后台服务控制
- `src/bot/`：飞书消息接入、批处理、并发控制、消息调度
- `src/agent/`：本地 `claude` CLI 适配
- `src/card/`：流式卡片与文本渲染
- `src/commands/`：飞书内斜杠命令
- `src/config/`：配置、密钥解析、偏好设置
- `src/session/`：会话恢复与持久化
- `src/workspace/`：工作空间管理
- `src/media/`：图片 / 文件缓存
- `src/daemon/`：Windows / macOS / Linux 常驻托管

## 关键数据流
- 消息数据流：飞书消息 -> `bot/channel.ts` -> 命令处理或 agent 执行 -> 卡片/文本回发
- 状态数据流：chat scope -> session store -> workspace store -> local files
- 媒体数据流：飞书资源 -> 本地缓存 -> Claude prompt 本地路径

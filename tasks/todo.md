# 当前执行计划

## 目标
将 `E:\MyWebProject\FeishuClaudeWorkerBot` 重新定义为基于 `feishu-claude-code-bridge-main` 的飞书 Claude Code 桥接项目，彻底放弃原有 Cloudflare Workers 方案。

## 检查项
- [x] 重新确认项目主线目标
- [x] 确认 `feishu-claude-code-bridge-main` 已在仓库内可用
- [x] 删除旧 Worker 方案代码与资料
- [x] 补齐复杂项目文档
- [x] 明确新项目目录边界和后续迁移顺序
- [x] 将 bridge 文件提升为仓库根实现
- [x] 完成依赖安装与构建验证
- [x] 清理迁移残留并同步文档
- [x] 输出阶段总结与下一步实施建议
- [ ] 第二轮物理删除裁掉的入口与说明
- [ ] 再次跑构建验证并修正文档残留
- [x] 第二轮物理删除裁掉的入口与说明
- [x] 再次跑构建验证并修正文档残留
- [x] 继续优化 Windows 后台常驻为启动文件夹模式
- [x] 验证 `start/status` 的新行为
- [x] 整理 GitHub 代码包交付计划
- [x] 补充 Mac 新机安装与迁移说明
- [x] 补充给 Mac 端 Codex 使用的提示词
- [x] 检查敏感文件不会进入代码包
- [x] 完成本地构建验证
- [x] 初始化本地 Git 仓库并提交
- [x] 等待网络可用后推送到 GitHub

## 当前说明
- 新主线项目目标：飞书 / Lark 消息桥接到本地 `claude` CLI，而不是 Cloudflare Workers 云端问答机器人。
- 新主线实现来源：仓库内的 `feishu-claude-code-bridge-main`。
- 旧方案目录包括 `src/`、`.wrangler/`、旧依赖和旧资料文件。
- 当前进入正式代码迁移阶段，目标是让仓库根目录直接成为 bridge 项目。

## 结果复盘
- 旧 Cloudflare Workers 方案目录和资料已从仓库中删除。
- 当前仓库只保留三类内容：bridge 主实现副本、项目文档、任务文档。
- 后续主线不再围绕旧 `src/` 目录修修补补，而是把 bridge 代码提升为仓库主实现。
- bridge 代码已经从子目录提升到仓库根目录。
- 已完成 `npm install --include=dev`、`npm run typecheck`、`npm run build` 验证，当前仓库根已是可构建项目。
- 已完成第一轮品牌化与命令面裁剪，主入口已切换为 `feishu-claude-worker-bot`。
- 第二轮开始做物理删除，优先清理入口层和说明层残留，再考虑更深层的命令实现。
- 已删除纯入口型旧 CLI 文件和旧卡片文件。
- `npm run typecheck` 与 `npm run build` 仍然通过，说明当前裁剪没有破坏主链路。
- Windows 后台常驻已收敛为启动文件夹方案，`start` 现在用于确认自启配置并报告当前后台状态。

## 2026-05-26 GitHub 交付计划
- 目标：把当前飞书接入 Claude 的本地桥接项目整理成可在 Mac 新电脑下载、阅读、安装、运行的 GitHub 代码包。
- 执行步骤：先补充 Mac 新机说明与 Codex 提示词，再检查 `.gitignore` 和敏感文件，随后运行验证命令，最后初始化 Git 本地提交。
- 推送限制：`git push` 必须等用户明确回复 `Y` 或 `同意` 后执行。

## 2026-05-26 验证记录
- 已运行 `npm run typecheck`，结果通过。
- 已运行 `npm run build`，结果通过。
- 已运行 `npm test`，Vitest 因当前仓库没有测试文件返回 `No test files found`，不是业务用例失败。
- 已检查敏感字段，仓库内未发现真实 access token、app secret 或 API key。
- 已初始化本地 Git 仓库，当前分支为 `main`。
- 已完成本地提交：`6b9aee1 Initial Feishu Claude bridge package`。
- 已配置 GitHub 远程地址：`https://github.com/denieceting-max/FeishuClaudeWorkerBot.git`。
- 用户已明确授权执行 `git push`。
- 已尝试执行 `git push -u origin main`，失败原因是当前环境无法连接 `github.com:443`，本地提交和远程配置仍然保留。
- 第二次执行 `git push -u origin main` 已成功，`main` 当前跟踪 `origin/main`。

---
title: "术语表"
num: "C"
part: "附录"
order: 29
---
| 英文 | 中文说明 |
|---|---|
| Token | 模型处理文字的单位，约等于“字块” |
| Context window | 上下文窗口：模型一次能看到的全部内容 |
| Context rot | 上下文越长，表现越差 |
| Tool | 模型能请求程序执行的动作 |
| Agent | 模型在循环里自己决定下一步的系统 |
| Agent loop | 调模型 → 执行工具 → 回填结果 → 判断是否继续 |
| Harness | 模型外的程序：循环、工具、上下文、状态、权限 |
| Skill | 按需加载的说明书文件夹 |
| MCP | 把外部系统接给 AI 的标准接口 |
| Subagent | 有独立上下文的子 agent，只带回结论 |
| Agent team | 可以互相通信的一组 agent |
| Hook | 固定事件上自动执行的处理器 |
| Plugin | 把 skills、hooks 等打包分发 |
| Workflow | 由代码决定执行路径、LLM 只负责其中步骤的流程 |
| Rubric | 评分标准清单：逐条写明怎样算合格 |
| Permission mode | 权限模式：manual、auto、plan 等 |
| Plan mode | 以读为主、先出方案，批准后再改文件（不是严格只读，见 8.1） |
| CLAUDE.md / AGENTS.md | 每次会话自动读入的项目说明 |
| Sandbox | 沙箱：限制命令能写的目录和能连的网站 |
| Worktree | git worktree：同一仓库的多个独立工作目录 |
| Effort | 控制模型思考和输出投入程度的参数 |
| Checkpoint | 可以回退到的保存点 |
| Headless / `-p` | 非交互运行，适合脚本和 CI |
| Memory | 跨对话保存、由 agent 读写的笔记 |
| Prompt injection | 外部内容里藏着写给 AI 的恶意指令 |
| Loop engineering | 设计带验证和退出条件的自动循环 |
| Context engineering | 管理每轮进入上下文窗口的内容 |
| Progressive disclosure | 渐进式披露：先给摘要，需要时再展开 |
| Compaction | 压缩：总结历史，在新窗口中继续 |
| Context editing | 删掉陈旧的工具结果等内容 |
| Goal drift | 目标漂移：多轮后偏离原始目标 |
| Agentic laziness | 做到一半就宣布完成 |
| Self-preferential bias | 偏向自己：自评偏宽 |
| Early victory | 过早放行：verifier 检查太少就通过 |
| Verifier | 运行时在独立上下文中判定任务是否完成 |
| Grader | eval 中给结果打分的评分器 |
| Outcomes / `/goal` | 按 rubric 或条件循环，直到达标 |
| Stop hook | Agent 准备结束时运行的脚本，可阻止结束 |
| Fan-out / Synthesize | 扇出并行，全部完成后合并 |
| Session | 只追加的运行记录 |
| Durable execution | 持久化执行：崩溃后从最后完成的步骤继续 |
| Idempotency | 幂等：重复执行结果不变 |
| Human in / on the loop | 人逐步审批 / 人只处理例外 |
| Dreaming | 离线整理记忆 |
| Legibility | 环境对 agent 可见、可观察 |
| Eval | 固定的测试题 + 评分方法 |
| pass@k / pass^k | k 次中至少一次成功 / k 次全部成功 |
| Shadow mode | 与现有流程并跑、不执行动作，对比打分 |
| Hill-climb | 针对冻结的 eval 反复迭代改进 |
| SDD | Spec-driven development，以规格为事实来源 |
| Lethal trifecta | 私有数据 + 不可信内容 + 对外通信 |
| AAIF | Linux 基金会下的 Agentic AI Foundation |
| Prompt caching | 缓存请求的固定前缀，后续请求按低价读取 |
| Tool search | 工具定义按需搜索加载，不必全部放进上下文 |
| A2A | agent 之间通信的开放协议 |
| Context anxiety | 模型以为上下文快满了，提前收尾 |
| Advisor | 执行模型在中途向更强模型请教的角色 |
| Task budget | 给整个 agent 循环的建议性 token 预算 |

整理于 2026-12-10。文中的产品状态以这一天为准，beta 和 research preview 功能变化最快。

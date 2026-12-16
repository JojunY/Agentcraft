---
title: "时间线"
num: "A"
part: "附录"
order: 27
---
- 2024-12：Anthropic《Building effective agents》区分 workflow 和 agent，给出 5 种 workflow 模式。
- 2025-06：Anthropic 多 agent 研究系统的工程总结（多 agent 比单 agent 高 90.2%，token 约为对话的 15 倍）；Cognition《Don't Build Multi-Agents》持相反立场。
- 2025 年中：Manus 发表上下文工程经验；Geoffrey Huntley 发表 Ralph 循环。
- 2025-08：AGENTS.md 推出。
- 2025-09：Anthropic《Effective context engineering for AI agents》《Writing effective tools for agents》；Claude Code SDK 更名为 Claude Agent SDK（09-29）。
- 2025-10：Agent Skills 随 Claude 推出；Claude Code 推出 plugins。
- 2025-11：《Code execution with MCP》；《Effective harnesses for long-running agents》；“Don't Build Agents, Build Skills Instead” 演讲。
- 2025-12：AAIF 成立（MCP、goose、AGENTS.md）；Agent Skills 作为开放标准发布（12-18）。
- 2026-01：《Demystifying evals for AI agents》；《Building multi-agent systems: when and how to use them》。
- 2026-02：OpenAI《Harness engineering》；Claude Code agent teams（实验性）。
- 2026-03：A2A 1.0；《Harness design for long-running application development》。
- 2026-04：《Agent harness design: 3 patterns for harnessing Claude's intelligence》；《Scaling Managed Agents》；Managed Agents 公开 beta（04-08）。
- 2026-05：Code with Claude（05-06）：dreaming（research preview），outcomes 和多 agent 编排公开 beta；Claude Code `/goal`。
- 2026-06：Claude Code dynamic workflows；《Loop engineering: Getting started with loops》（06-30）。
- 2026-07：MCP 2026-07-28 规范；《The new rules of context engineering for Claude 5 generation models》（07-24）；AI Engineer World's Fair（6 月底至 7 月初）上 Lance Martin、Katelyn Lesse 和 Angela Jiang 的演讲。
- 2026-08：A2A 加入 AAIF（08-17）；Claude Code v2.1.233 起新模型上默认不提供 todo 工具。
- 2026-09：Anthropic《Agentic coding is straining CI》（09-14）。
- 2026-10：Managed Agents dynamic workflows（beta）；Agent Skills 捐给 AAIF（10-22）；《Building agents: When to fold subagents into your main agent loop》（10-22）；CJ Avilla 和 Harrison Stall 关于 Flows 和 UltraCode 的演讲（二手）。
- 2026-11：《The components of agent memory》（11-06）。
- 2026-12：FDE 13 步落地手册（12-07）；async tools（12-09）。

作者的概括：每个阶段都把一类原本由人做的工作写进系统。2024 年是写指令，2025 年是组织上下文、搭 harness，2026 年是设计带退出条件的验证循环。同时，早期为弥补模型不足而加的机制正在被删掉（16.4）。

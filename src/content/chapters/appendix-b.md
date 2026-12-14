---
title: "阅读清单（按部分）"
num: "B"
part: "附录"
order: 28
---
第一部分相关

- Claude Academy（Anthropic 的课程站，有 Claude Code 入门、Agent Skills、subagents 等课程）：https://academy.claude.com
- Building effective agents（2024-12，前半部分讲概念，很好读）
  https://www.anthropic.com/engineering/building-effective-agents
- Equipping agents for the real world with Agent Skills（2025-10）
  https://www.anthropic.com/engineering/equipping-agents-for-the-real-world-with-agent-skills
- Loop engineering: Getting started with loops（2026-06）
  https://claude.com/resources/articles/getting-started-with-loops

第二部分相关

- Claude Code 文档：
  - `/goal`：https://code.claude.com/docs/en/goal
  - Hooks：https://code.claude.com/docs/en/hooks
  - CLAUDE.md / AGENTS.md / auto memory：https://code.claude.com/docs/en/memory
  - Auto 模式配置：https://code.claude.com/docs/en/auto-mode-config
  - Plugin evals：https://code.claude.com/docs/en/plugin-evals
  - 非交互运行（`-p`、`--bare`）：https://code.claude.com/docs/en/headless
- Agent Skills 规范：https://agentskills.io/specification
- Anthropic 的示例 skills：https://github.com/anthropics/skills
- AGENTS.md：https://agents.md
- A harness for every task: dynamic workflows in Claude Code（2026-06）
  https://claude.com/blog/a-harness-for-every-task-dynamic-workflows-in-claude-code
- The new rules of context engineering for Claude 5 generation models（2026-07）
  https://claude.com/blog/the-new-rules-of-context-engineering-for-claude-5-generation-models

第三部分相关（建议按顺序）

1. Effective context engineering for AI agents（2025-09）
   https://www.anthropic.com/engineering/effective-context-engineering-for-ai-agents
2. Writing effective tools for agents — with agents（2025-09）
   https://www.anthropic.com/engineering/writing-tools-for-agents
3. Code execution with MCP（2025-11）
   https://www.anthropic.com/engineering/code-execution-with-mcp
4. Effective harnesses for long-running agents（2025-11）
   https://www.anthropic.com/engineering/effective-harnesses-for-long-running-agents
5. How we built our multi-agent research system（2025-06）
   https://www.anthropic.com/engineering/multi-agent-research-system
6. Demystifying evals for AI agents（2026-01）
   https://www.anthropic.com/engineering/demystifying-evals-for-ai-agents
7. Building multi-agent systems: when and how to use them（2026-01）
   https://claude.com/blog/building-multi-agent-systems-when-and-how-to-use-them
8. Harness design for long-running application development（2026-03）
   https://www.anthropic.com/engineering/harness-design-long-running-apps
9. Agent harness design: 3 patterns for harnessing Claude's intelligence（2026-04）
   https://claude.com/resources/articles/harnessing-claudes-intelligence
10. Multi-agent coordination patterns（2026-04）
    https://claude.com/blog/multi-agent-coordination-patterns
11. Scaling Managed Agents: Decoupling the brain from the hands（2026-04）
    https://www.anthropic.com/engineering/managed-agents
12. New in Claude Managed Agents: dreaming, outcomes, and multiagent orchestration（2026-05）
    https://claude.com/blog/new-in-claude-managed-agents
13. Building agents: When to fold subagents into your main agent loop（2026-10）
    https://claude.com/resources/articles/building-agents-when-to-fold-subagents-into-your-main-agent-loop
    迁移工具包：https://github.com/anthropics/single-agent-loop-kit
14. The components of agent memory（2026-11）
    https://www.anthropic.com/engineering/components-of-agent-memory
15. How Anthropic's engineers turn ideas into AI agents（2026-12，即 11.2 的 FDE 手册）
    https://claude.com/blog/how-anthropics-engineers-turn-ideas-into-ai-agents

Claude API 与 Managed Agents 文档

- 价格：https://platform.claude.com/docs/en/about-claude/pricing
- Effort：https://platform.claude.com/docs/en/build-with-claude/effort
- 结构化输出：https://platform.claude.com/docs/en/build-with-claude/structured-outputs
- Outcomes：https://platform.claude.com/docs/en/managed-agents/define-outcomes
- Dynamic workflows（workflow runs）：https://platform.claude.com/docs/en/managed-agents/workflow-runs
- Agent SDK sessions：https://code.claude.com/docs/en/agent-sdk/sessions
- Task budgets：https://platform.claude.com/docs/en/build-with-claude/task-budgets
- 中途 system 消息和工具切换：https://platform.claude.com/docs/en/build-with-claude/mid-conversation-system-messages
- Advisor tool：https://platform.claude.com/docs/en/agents-and-tools/tool-use/advisor-tool
- Async tools：https://platform.claude.com/docs/en/agents-and-tools/tool-use/async-tools
- Workload Identity Federation：https://platform.claude.com/docs/en/manage-claude/workload-identity-federation
- 模型退役：https://platform.claude.com/docs/en/about-claude/model-deprecations
- Claude Code dynamic workflows：https://code.claude.com/docs/en/workflows

演讲（YouTube 的 AI Engineer 频道）

- Don't Build Agents, Build Skills Instead — Barry Zhang、Mahesh Murag（2025-11，AI Engineer Code Summit）
- Claude for Long-Horizon Tasks — Lance Martin（2026-07，World's Fair）
- Tokens Should Have Jobs — Katelyn Lesse、Angela Jiang（2026-07，World's Fair）
- Your Old Prompts Are Making Claude Worse — Lance Martin（2026）
- Why One Agent Isn't Enough: Flows, UltraCode and Running 1,000 Agents — CJ Avilla、Harrison Stall（2026-10）

其他来源

- OpenAI：Harness engineering（2026-02）
  https://openai.com/index/harness-engineering/
- HumanLayer：12-Factor Agents
  https://github.com/humanlayer/12-factor-agents
- Manus：Context Engineering for AI Agents: Lessons from Building Manus（2025-07）
  https://manus.im/blog/Context-Engineering-for-AI-Agents-Lessons-from-Building-Manus
- Cognition：Don't Build Multi-Agents（2025-06）
  https://cognition.ai/blog/dont-build-multi-agents
- Simon Willison：The lethal trifecta（2025-06）
  https://simonwillison.net/2025/Jun/16/the-lethal-trifecta/
- Geoffrey Huntley：Ralph Wiggum as a “software engineer”
  https://ghuntley.com/ralph/
- GitHub Spec Kit：https://github.github.com/spec-kit/
- MCP 2026-07-28 变更说明：https://modelcontextprotocol.io/specification/2026-07-28/changelog
- A2A：https://a2a-protocol.org ，https://github.com/a2aproject/A2A
- A2A 加入 AAIF：https://aaif.io/blog/a2a-joins-aaif
- Donating Agent Skills to the Agentic AI Foundation：https://www.anthropic.com/news/donating-agent-skills-to-the-agentic-ai-foundation
- Temporal 的 AI 文档：https://docs.temporal.io/ai
- IBM：What is loop engineering?（2026-07）：https://www.ibm.com/think/topics/loop-engineering
- Agentic coding is straining CI（Anthropic，2026-09）：https://claude.com/resources/articles/agentic-coding-is-straining-ci-heres-how-we-scaled-test-impact-analysis-at-anthropic
- Building agents with the Claude Agent SDK（2025-09）：https://claude.com/blog/building-agents-with-the-claude-agent-sdk
- OWASP Top 10 for Agentic Applications（2025-12）：https://genai.owasp.org/resource/owasp-top-10-for-agentic-applications-for-2026/
- Design Patterns for Securing LLM Agents against Prompt Injections（Beurer-Kellner 等，2025-06）：https://arxiv.org/abs/2506.08837

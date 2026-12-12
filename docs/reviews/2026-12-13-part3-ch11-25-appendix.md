# 第三部分 + 附录 审校报告（guide.md 第 749–2023 行）

审校日期：2026-12-13。对照来源：platform.claude.com 和 code.claude.com 的官方文档（用 .md 版本逐页核对）、anthropic.com/engineering、claude.com 博客、modelcontextprotocol.io、aaif.io、openai.com、IBM、Thoughtworks、Temporal。

## 总评

1. 整体质量很高：数字、日期、API 名称大部分能在一手来源里逐条对上。价格表、Haiku 5.5 分档、outcomes 的五种结果和迭代上限、workflow run 的各项限制、MCP 2026-07-28 的变更、`--bare` 和 SIGTERM 退出码 143、plugin eval 的版本号、todo 工具从 v2.1.233 起默认不提供、记忆文章的各项数字、FDE 手册的 13 步，都核对无误。
2. 主要问题是过时：2026 年下半年 API 和 Claude Code 新增或改动的几项没有跟上。包括：mid-conversation system messages（已正式发布）和 `tool_addition` / `tool_removal`（beta），这两项直接改变 13.4 的缓存规则；`output_format` 旧参数现在不带 header 会报 400；ultracode 不再自动把 effort 设成 xhigh；effort 的“从 xhigh 起步”是 4.7/4.8 的建议，不适用于 5.5 代；task budget 已有官方文档。
3. 有几处出处标错：13.3 表里“全大写/CRITICAL”一行不在所引文章里；12.2 的循环组成被写得像 IBM 的原话；OpenAI 团队的规模；“Google 把 A2A 移交 AAIF”的说法。
4. 遗漏：安全一章缺少 MCP 工具描述投毒和 rug pull、记忆投毒、经外链和图片的数据外泄；没有提模型退役；API 上已有的 programmatic tool calling、advisor tool、Workload Identity Federation 没有对应到正文里已经讲到的做法；21.2 没给上下文窗口，也没说新 tokenizer 会多出约 30% 的 token。
5. 可读性好，基本没有 AI 腔的套话（“值得注意的是”“至关重要”“赋能”等全文没有出现）。需要动的是术语约定有一处破例（15.4 用了 evaluator），15.9 的单位不统一，15.1 第三条太长。
6. 中文排版：范围内没有直排引号，中英文之间的空格和全角标点都一致，没有需要改的地方。

---

## 必须修改（事实错误 / 过时）

### M1（L961）13.4 缓存读取价格：漏了 Fable 5.1，“打折”容易误读
- 原文：
```text
- 缓存读取按基础输入价打折：Fable 5.2 是 2.5%，Opus 5.5 和 Sonnet 5.5 是 5%，其他模型（包括 Haiku 5.5）是 10%。
```
- 建议改为：
```text
- 缓存读取的价格是基础输入价的一个比例：Fable 5.2 和 Fable 5.1 是 2.5%，Opus 5.5 和 Sonnet 5.5 是 5%，其他模型（包括 Haiku 5.5）是 10%。
```
- 理由：pricing 页脚注 1 写明 Fable 5.2、Mythos 5.2、Fable 5.1、Mythos 5.1 都是 0.025x，原文把 Fable 5.1 归进了“其他模型（10%）”。另外，中文读者看到“打折……2.5%”，可能读成“打 2.5 折”（即 25%）。
- 来源：https://platform.claude.com/docs/en/about-claude/pricing （Model pricing 表脚注 1、2）

### M2（L872）12.2 循环的组成写得像 IBM 的说法
- 原文：
```text
一个循环包括：目标、动作、观察、评估、状态、护栏、停止规则。四种触发方式见第 8.5 节。
```
- 建议改为：
```text
IBM 把一次循环分成目标、动作、观察、调整四步。工程上还要补上评估、状态、护栏和停止规则（本文补充）。四种触发方式见第 8.5 节。
```
- 理由：这句紧跟在“IBM 的定义”后面，读者会以为七个组成部分出自 IBM。IBM 原文（2026-07-17，Ivan Belcic、Cole Stryker）的四阶段是 Goal、Action、Observation、Adjustment，列出的组件是 automations、hooks、context engineering、tool access、worktrees、skills、subagents、spine，里面没有护栏和停止规则。建议同时把 IBM 链接加进附录 B（见 S27）。
- 来源：https://www.ibm.com/think/topics/loop-engineering

### M3（L951）13.3 表格里“全大写/CRITICAL”一行不在所引文章里
- 原文：
```text
| 全大写、CRITICAL、MUST | 平实表述，新模型会过度执行强调 |
```
- 建议改为：
```text
| 全大写、CRITICAL、MUST | 平实表述，新模型会过度执行强调（这一条出自官方 prompting best practices，Opus 4.5 起适用） |
```
- 理由：表头写的出处是《The new rules of context engineering for Claude 5 generation models》，但那篇文章没有讲全大写或 CRITICAL 会导致过度触发。这条建议出自官方 prompting best practices：“Where you might have said ‘CRITICAL: You MUST use this tool when...’, you can use more normal prompting”，针对的是 Opus 4.5/4.6。
- 来源：https://platform.claude.com/docs/en/build-with-claude/prompt-engineering/claude-prompting-best-practices ；对照 https://claude.com/blog/the-new-rules-of-context-engineering-for-claude-5-generation-models

### M4（L975）13.4 规则 2：API 已有正式的“中途 system 消息”
- 原文：
```text
2. 要改指令时追加一条 `<system-reminder>` 消息，不要改 system prompt。
```
- 建议改为：
```text
2. 要改指令时不要改顶层 system prompt，而是在 messages 里追加一条 `role: "system"` 的消息（mid-conversation system messages，已正式发布；支持 Opus 4.8 和 5 代模型，Sonnet 5 除外）。缓存前缀不变，新指令仍按 system 指令处理。不支持的模型上，照 Claude Code 的做法，在 user 消息里追加 `<system-reminder>`。
```
- 理由：`<system-reminder>` 是 Claude Code 内部的写法。Messages API 现在原生支持在对话中途插入 system 消息，状态为 stable，prompt caching 文档也直接推荐这样做。Managed Agents 对应的是 `system.message` 事件。
- 来源：https://platform.claude.com/docs/en/build-with-claude/mid-conversation-system-messages ；https://platform.claude.com/docs/en/build-with-claude/prompt-caching （What invalidates the cache 一节）

### M5（L977、L981）13.4 规则 4 和 Manus 补充：工具可以中途切换而不让缓存失效
- 原文 1：
```text
4. 谨慎增删工具，会让缓存前缀失效；需要动态发现工具时用 tool search。
```
- 建议改为：
```text
4. 不要改 `tools` 数组，一改整个缓存都失效。需要动态发现工具时用 tool search；需要中途开放或收回某个工具时，一开始就把全部工具声明好，再在 system 消息里用 `tool_addition` / `tool_removal` 块切换（beta），`tools` 本身不变，缓存前缀也不变。
```
- 原文 2：
```text
Manus 的补充：不要动态删除工具，改为在解码时屏蔽（mask）；序列化要确定（JSON key 顺序固定）；不要在 system prompt 开头放精确到秒的时间戳。
```
- 建议改为：
```text
Manus 的补充：不要动态删除工具，改为在解码时屏蔽（mask），Claude API 上对应的做法就是上面的 `tool_removal`；序列化要确定（JSON key 顺序固定）；不要在 system prompt 开头放精确到秒的时间戳。
```
- 理由：2026 年新增的 mid-conversation tool changes（beta header `inline-tools-2026-09-15` 或 `mid-conversation-tool-changes-2026-07-01`）专门解决“增删工具破坏缓存”的问题。工具既可以声明 `defer_loading: true` 先不提供，之后再用 `tool_addition` 放出来。
- 来源：https://platform.claude.com/docs/en/build-with-claude/mid-conversation-system-messages （Mid-conversation tool changes 一节）

### M6（L1032）14.4 旧参数 `output_format` 已不能直接用
- 原文：
```text
beta 阶段的 `output_format` 参数和 beta header 已迁移到 `output_config.format`，过渡期内旧写法仍可用；Python SDK 的 `client.messages.parse()` 会自动转换并返回解析好的对象。
```
- 建议改为：
```text
beta 阶段的 `output_format` 参数已迁移到 `output_config.format`，不再需要 beta header。旧参数已弃用：请求里不带 `structured-outputs-2025-11-13` header 会返回 400。Python SDK（v1.0 起）的 `client.messages.parse()` 接受 Pydantic 模型，自动按 `output_config.format` 发送，并返回解析好的对象；直接传 `output_format={...}` 字典会抛 `TypeError`。
```
- 理由：文档“Migrating from the beta”一节说：“The `output_format` parameter is deprecated. To use it anyway, add the `structured-outputs-2025-11-13` beta header. Without it, the API returns a 400 error.”原文的“过渡期内旧写法仍可用”会让人直接照旧写法用，结果拿到 400。
- 来源：https://platform.claude.com/docs/en/build-with-claude/structured-outputs （Migrating from the beta）

### M7（L1123）15.7 ultracode 的行为已经变了
- 原文：
```text
开启 `ultracode` 设置时，effort 设为 xhigh，并允许 Claude 自己决定何时用 workflow。
```
- 建议改为：
```text
在 prompt 里写关键词 `ultracode`，这一个任务就会用 workflow；用 `/effort ultracode` 打开后，Claude 在整个会话里自己决定何时用 workflow，effort 保持当前档位（v2.1.284 之前会改成 xhigh；用 `claude --effort ultracode` 启动时仍会设成 xhigh）。本地默认最多 16 个 agent 同时运行。
```
- 理由：文档原话：“Ultracode is a Claude Code setting that turns on automatic workflow orchestration for the session, at whichever effort level the session runs at”，“Before v2.1.284, `/effort ultracode` set the session to `xhigh`”。另外，关键词触发和会话级开关是两种不同用法。并发上限见文档的 limits 表，可以用 `CLAUDE_CODE_WORKFLOW_MAX_CONCURRENT_AGENTS` 调整。
- 来源：https://code.claude.com/docs/en/workflows

### M8（L1179）16.1 OpenAI 团队规模
- 原文：
```text
团队刻意规定不手写代码，3 名工程师用 5 个月、约 1500 个 PR，做出了约 100 万行代码的产品。
```
- 建议改为：
```text
团队刻意规定不手写代码，起初 3 名、后来 7 名工程师，用约 5 个月、约 1500 个 PR，做出了约 100 万行代码的产品。
```
- 理由：原文说团队“started with three engineers driving Codex, now seven”，平均每人每天 3.5 个 PR。只写“3 名工程师”会夸大人均产出。
- 来源：https://openai.com/index/harness-engineering/ （2026-02-11，Ryan Lopopolo）

### M9（L1584）21.2 “从 xhigh 起步”是旧模型的建议
- 原文：
```text
- 官方建议：编码和 agent 类任务从 xhigh 起步；常规或对延迟敏感的工作，在 eval 证明质量不降之后，降到 medium 或 low；max 只在 eval 显示还有提升空间时使用。在 high 及以上要设足够大的 `max_tokens`。
```
- 建议改为：
```text
- 官方建议因模型而异（“编码和 agent 任务从 xhigh 起步”是 Opus 4.7 和 4.8 的建议）：Fable 5.2 从 high 起步，最难的长时编码和 agent 任务测到收益后再升到 xhigh；Sonnet 5.5 做 agent 编码时，需求清楚的任务从 medium 起步，更难或更长的任务用 high；Haiku 5.5 多数工作（包括 agent 编码）从 medium 起步；Opus 5.5 没有给起步档位，要求在自己的 eval 上做一遍 effort 扫描，不要沿用旧模型的设置。xhigh 面向 30 分钟以上、token 预算以百万计的长任务；max 只在 eval 显示还有提升空间时使用。用 xhigh 和 max 时要把 `max_tokens` 设得足够大（Fable 5.2 是 high 及以上），它是思考加回复的硬上限。
```
- 理由：effort 文档的“Recommended effort levels”一节对每个模型分别给了建议，“Start with `xhigh` for coding and agentic use cases”只出现在 Opus 4.7 和 4.8 下面。按原文去做，在 5.5 代模型上会多花 token。
- 来源：https://platform.claude.com/docs/en/build-with-claude/effort

### M10（L1589）21.2 Task budget 已有官方文档
- 原文：
```text
- Task budget：Messages API 的一个 beta 功能，给整个 agent 循环设 token 预算（据第三方整理，未在官方文档核实）。硬上限仍然靠 `max_tokens` 和 harness 自己计数。
```
- 建议改为：
```text
- Task budget（beta，header `task-budgets-2026-03-13`）：在 `output_config.task_budget` 里给整个 agent 循环（思考、工具调用、工具结果、输出）设一个 token 预算。模型能看到倒计时，接近预算时会主动收尾。它只是建议，不强制执行，响应里也不返回剩余额度。如果你自己做 compaction，要用 `remaining` 把已经用掉的额度带过去。硬上限仍然靠 `max_tokens` 和 harness 自己计数。
```
- 理由：官方文档页面已经存在（“Task budgets are advisory, not enforced”），支持 Opus 5.5、Sonnet 5.5、Haiku 5.5、Fable 5.2 等模型。
- 来源：https://platform.claude.com/docs/en/build-with-claude/task-budgets

### M11（L1644、L1855）A2A 不是 Google “移交”的
- 原文 1：
```text
- 2026-08-17：Google 把 A2A 移交 AAIF。
```
- 建议改为：
```text
- 2026-08-17：A2A 作为托管项目加入 AAIF（A2A 由 Google 在 2025-04 发起，之前已捐给 Linux 基金会）。
```
- 原文 2：
```text
A2A 移交 AAIF（08-17）
```
- 建议改为：
```text
A2A 加入 AAIF（08-17）
```
- 理由：AAIF 公告的原话是 A2A “is joining the Agentic AI Foundation (AAIF) as a hosted project”，同时说 “Google launched A2A in April 2025 and donated it to the Linux Foundation”。项目从 Linux 基金会内部转入 AAIF，并不是 Google 直接移交。
- 来源：https://aaif.io/blog/a2a-joins-aaif

### M12（L1671）23.4 Managed Agents 的沙箱可以自托管
- 原文：
```text
| Claude Managed Agents | Anthropic 托管循环、harness、沙箱 | 不想运维 harness |
```
- 建议改为：
```text
| Claude Managed Agents | Anthropic 托管循环和 harness；沙箱可以用 Anthropic 云端的，也可以放在自己的基础设施上 | 不想运维 harness |
```
- 理由：概览文档写明 Environment 可以是 “an Anthropic-managed cloud sandbox, or a self-hosted sandbox on your own infrastructure”，整套服务也可以自托管（self-hosted Claude Managed Agents）。这对有合规或数据驻留要求的团队（包括 25.3 的 GCP 案例）是关键信息。
- 来源：https://platform.claude.com/docs/en/managed-agents/overview

### M13（L1813）25.3 CI 数据已有一手来源，“据第三方摘要”应删掉
- 原文：
```text
- 只跑受影响的流程：Anthropic 2026-09-14 的工程文章提到，coding agent 让他们的 CI 任务量半年内涨了 25 倍；测试选择服务先后打了三次补丁，分别撑了 70 天、29 天和不到 1 天，最后不得不重新设计（据第三方摘要）。测试 agent 本身也会制造大量 CI 负载，测试选择要从一开始就考虑。
```
- 建议改为：
```text
- 只跑受影响的流程：Anthropic 2026-09-14 的文章《Agentic coding is straining CI》提到，半年里 CI 任务量涨了 25 倍、测试数量涨了 10 倍；测试选择服务先后打了三次补丁（加机器、分片、每天重启），分别撑了 70 天、29 天和不到 1 天，最后改成无状态的分布式设计。作者的建议是按两个季度涨 25 倍来做规划。测试 agent 本身也会制造大量 CI 负载，测试选择要从一开始就考虑。
```
- 理由：原文找到了（作者 Sachin Malhotra），数字全部对得上，可以去掉“二手”的标注，并补上对设计有用的细节。附录 A 第 1856 行的条目也可以加上文章标题。
- 来源：https://claude.com/resources/articles/agentic-coding-is-straining-ci-heres-how-we-scaled-test-impact-analysis-at-anthropic

### M14（L1815）25.3 MCP Tasks 是轮询，不是回调
- 原文：
```text
返回 task handle，挂起，收到回调后用 session_id 唤醒。
```
- 建议改为：
```text
返回 task handle 后挂起，由持久化 workflow 定时用 `tasks/get` 查询（或等调度系统的回调），完成后用 session_id 唤醒 agent。
```
- 理由：MCP 2026-07-28 的 Tasks 扩展去掉了阻塞的 `tasks/result`，改为用 `tasks/get` 轮询，协议里没有服务端回调。原文会让人以为 MCP server 会主动通知客户端。
- 来源：https://modelcontextprotocol.io/specification/2026-07-28/changelog （Major changes 第 6 条）

---

## 建议修改（遗漏 / 可读性 / 废话）

### S1（L803）11.2 第 01 步缺了“是否适合做成 agent”的检查
- 原文：
```text
“可以开始构建”的检查点包括五方面：
```
- 建议改为：
```text
然后过两道检查。第一道看任务是不是适合做成 agent：技术上，看是否需要编排多个步骤、需要判断、能被引导、产出可以验证、需求能定义清楚；商业上，看业务价值、处理量、对错误的容忍度、有没有兜底控制、这个需求能不能长期存在。第二道是“可以开始构建”的检查点，包括五方面：
```
- 理由：原文第 01 步有两道检查。第一道“agent-shaped checklist”正好回答第 11 章标题“要不要用 agent”的问题，指南漏掉了，只写了第二道 readiness 检查。
- 来源：https://claude.com/blog/how-anthropics-engineers-turn-ideas-into-ai-agents

### S2（L820、L823、L832）11.2 第 07、10、13 步各漏了一个要点
- 原文 1：
```text
冻结 agent 看到的输入、保持生产数据比例、保留标注理由、做版本管理、留出 hold-out 集。
```
- 建议改为：
```text
冻结 agent 看到的输入、保持生产数据比例、保留标注理由、做版本管理、留出 hold-out 集，并事先约定敏感数据怎么处理。评分用代码检查，或由模型按专家的 rubric 打分，按错误代价加权。除了最早的原型，不要依赖合成数据。
```
- 原文 2：
```text
发现的错误加入 eval 集。越早开始越好。
```
- 建议改为：
```text
发现的错误加入 eval 集，同时记录成本和延迟。越早开始越好。
```
- 原文 3：
```text
有 eval 的话，模型升级就是一次例行变更。
```
- 建议改为：
```text
上线后做抽样质检，设漂移和成本告警。有 eval 的话，模型升级就是一次例行变更。
```
- 理由：这三点原文都有，而且都是工程上容易漏的，特别是“不要依赖合成数据”和“漂移、成本告警”。
- 来源：同 S1

### S3（L841–856）12.1 最小循环没有预算出口，和 12.3 的“四个出口”对不上
- 原文：
```text
while True:
```
- 建议改为：
```text
for step in range(MAX_STEPS):  # 超预算出口，见 12.3
```
- 理由：最小示例是读者最常照抄的代码。用 `while True` 照抄下去，正是 12.3 表里“同一个失败命令无限重试”的根源。改成 `for` 只多几个字符，循环体不用动。
- 来源：本文 12.3 节

### S4（L864）12.1 `refusal` 的官方处理方式
- 原文：
```text
`refusal` 是模型拒绝。
```
- 建议改为：
```text
`refusal` 是模型拒绝（官方建议先看 `stop_details`，再换一个模型重试，可以在服务端配置 fallback）。
```
- 理由：stop reasons 文档对 refusal 的建议是 “Read `stop_details` and retry on a fallback model”，Haiku 5.5 没有服务端 fallback，要在客户端自己重试。这和 17.6 的错误分类也有关系。
- 来源：https://platform.claude.com/docs/en/build-with-claude/handling-stop-reasons

### S5（L902）12.4 outcomes 的 `failed` 容易误解
- 原文：
```text
结果有五种：`satisfied`、`needs_revision`、`max_iterations_reached`、`failed`、`interrupted`。
```
- 建议改为：
```text
结果有五种：`satisfied`、`needs_revision`、`max_iterations_reached`、`failed`、`interrupted`。注意 `failed` 不是“没做好”，而是 rubric 和交付物对不上（例如描述和 rubric 互相矛盾）；没做好的情况，会在轮次用完后得到 `max_iterations_reached`。
```
- 理由：harness 按枚举值分支时（14.4），这两个值很容易弄反。
- 来源：https://platform.claude.com/docs/en/managed-agents/define-outcomes

### S6（L930）13.2 数据点缺出处
- 原文：
```text
数据点：在 BrowseComp 上让 Opus 4.6 自己过滤工具输出，准确率从 45.3% 升到 61.6%。Subagent 隔离在子任务会读进大量（超过约 1000 token）与主任务无关的内容、而交回去的只需要一个明确结论时效果最好。
```
- 建议改为：
```text
数据点：在 BrowseComp 上让 Opus 4.6 自己过滤工具输出，准确率从 45.3% 升到 61.6%（2026-04《Agent harness design》）。Subagent 隔离在子任务会读进大量（超过约 1000 token）与主任务无关的内容、而交回去的只需要一个明确结论时效果最好（Claude 博客 2026-01-23）。
```
- 理由：两个数字都已核实。全章其他数据都标了出处，只有这两处没有。第二句和 15.2 第 1 条几乎相同，标出处后，读者能看出两处引用的是同一个来源。
- 来源：https://claude.com/resources/articles/harnessing-claudes-intelligence ；https://claude.com/blog/building-multi-agent-systems-when-and-how-to-use-them

### S7（L978）13.4 规则 5：自动缓存的写法和 20 块回看限制
- 原文：
```text
5. 多轮 agent 把 cache breakpoint 放在最新一条消息上，或者用自动缓存。
```
- 建议改为：
```text
5. 多轮 agent 把 cache breakpoint 放在最新一条消息上，或者用自动缓存（在请求顶层加一个 `cache_control`）。系统从 breakpoint 往回最多找 20 个块（连续的 tool_use 或 tool_result 块算一个）：一轮新增的块超过 20 个时，要在中间再加一个 breakpoint，否则读不到上一轮写的缓存。
```
- 理由：并行调用工具很多、或者一次插入大量内容块的 agent，会在这里悄悄丢掉缓存命中，而且很难排查。
- 来源：https://platform.claude.com/docs/en/build-with-claude/prompt-caching （Automatic caching；lookback window 一节）

### S8（L1025）14.3 补上 API 里现成的 programmatic tool calling
- 原文：
```text
- Code execution with MCP：把 MCP server 暴露成代码 API（一个文件树），模型写代码调用，中间结果不进上下文。Anthropic 的示例中，token 从 15 万降到 2000。
```
- 建议改为：
```text
- Code execution with MCP：把 MCP server 暴露成代码 API（一个文件树），模型写代码调用，中间结果不进上下文。Anthropic 的示例中，token 从 15 万降到 2000。
- Programmatic tool calling（Claude API，已正式发布）：模型在代码执行容器里写代码调用你的工具，中间结果留在容器里，只把最终输出交回上下文。这是 13.2 “用代码过滤”在 API 上的现成实现。
```
- 理由：原文只讲了思路，没指出 API 已经有这个功能、而且已经稳定。
- 来源：https://platform.claude.com/docs/en/agents-and-tools/tool-use/programmatic-tool-calling

### S9（L1058）15.1 第三条太长，建议拆开
- 原文：
```text
- Claude 2026-10-22《Building agents: When to fold subagents into your main agent loop》：目标设计是单 agent 循环，配上渐进加载的 skills 和工具；Anthropic 发布了迁移工具包 single-agent-loop-kit。一位客户对比后，单 agent 循环快了约一倍。合并也要靠 eval 验证：在一个示例客服 agent 上，合并后延迟降了，却跳过了“向物流 subagent 询问送达日期”这一步，而且这个问题只在两次运行里出现了一次，所以每个任务都要多跑几次。仍应保留 subagent 的情况：单循环出现可测的上下文膨胀导致表现下降；需要并行、用完即弃的新上下文；工具太多选不准，或者指令互相冲突。
```
- 建议改为：
```text
- Claude 2026-10-22《Building agents: When to fold subagents into your main agent loop》：
  - 目标设计：单 agent 循环，配上渐进加载的 skills 和工具，轮次、费用预算和写操作的闸门放在 harness 里。迁移工具包是 single-agent-loop-kit。
  - 效果：一位客户对比后，单 agent 循环快了约一倍。
  - 风险：在一个示例客服 agent 上，合并后延迟降了，却跳过了“向物流 subagent 询问送达日期”这一步，而且两次运行里只出现了一次。所以合并要靠 eval 验证，每个任务多跑几次。
  - 仍应保留 subagent 的情况：单循环出现可测的上下文膨胀、表现下降；需要并行、用完即弃的新上下文；工具太多选不准，或者指令互相冲突。
```
- 理由：一段里塞了 6 件事。拆开以后，“风险”和“保留条件”一眼就能找到。“轮次、费用预算和写操作闸门放在 harness 里”是原文目标设计的一部分，原来漏掉了。
- 来源：https://claude.com/resources/articles/building-agents-when-to-fold-subagents-into-your-main-agent-loop

### S10（L1098）15.4 术语约定被打破
- 原文：
```text
但把一个独立 evaluator 调得更严格
```
- 建议改为：
```text
但把一个独立的 verifier 调得更严格
```
- 理由：第 768 行约定 evaluator 只在引用 planner / generator / evaluator 原文时使用，这里说的是运行时的判定角色。

### S11（L1142）15.7 第二句来得突然
- 原文：
```text
这些模式 token 消耗大，不适合日常编码。读取不可信公开内容的 agent 不应执行高权限动作。
```
- 建议改为：
```text
这些模式 token 消耗大，不适合日常编码，可以给 workflow 设 token 预算。原文还建议“隔离”（quarantine）：读取不可信公开内容的 agent 不执行高权限动作，这类动作交给另一个 agent。
```
- 理由：原句前后没有衔接，读者不知道为什么在这里讲安全。补上出处和做法后，意思就完整了。
- 来源：https://claude.com/blog/a-harness-for-every-task-dynamic-workflows-in-claude-code

### S12（L1157、L1159）15.9 单位不统一；grader 和术语约定冲突；没提官方 advisor tool
- 原文 1：
```text
| grader 按 rubric 打分，不通过就重做 | 80 多分到 90 分 |
```
- 建议改为：
```text
| grader 按 rubric 打分，不通过就重做 | 80% 多到约 90% |
```
- 原文 2：
```text
含义：与其加预算或换更贵的模型，可以先给 token 分配不同角色：advisor、grader、dreamer（离线整理记忆，第 18 章）。
```
- 建议改为：
```text
含义：与其加预算或换更贵的模型，可以先给 token 分配不同角色：advisor、grader（演讲原词，按本文术语就是 verifier）、dreamer（离线整理记忆，第 18 章）。Claude API 有现成的 advisor tool（beta，`advisor_20260301`）：便宜的执行模型在生成中途向更强的模型请教计划或纠偏；Managed Agents 里在 `multiagent` 配置中设 `advisor`。
```
- 理由：表格上面两行用的是百分比，第三行却用“分”。grader 在第 768 行被约定为 eval 的评分角色。advisor 已经是可以直接用的 API 功能。
- 来源：https://platform.claude.com/docs/en/agents-and-tools/tool-use/advisor-tool

### S13（L1276）16.7 Claude API 已支持 Workload Identity Federation
- 原文：
```text
- 优先用 OIDC 身份联邦，不要把长期 API key 存进 CI secret。
```
- 建议改为：
```text
- 优先用 OIDC 身份联邦，不要把长期 API key 存进 CI secret。直连 Claude API 时用 Workload Identity Federation：拿 GitHub Actions、Google Cloud、Kubernetes 等签发的 OIDC 令牌，换一个几分钟内过期、绑定到 service account 的 Anthropic 访问令牌。迁移时要删掉环境里残留的 `ANTHROPIC_API_KEY`，它的优先级比联邦凭证高，会悄悄生效。
```
- 理由：原文只说了要用 OIDC，没说直连 API 时具体怎么做。`ANTHROPIC_API_KEY` 会覆盖联邦凭证，这是文档专门警告过的坑。
- 来源：https://platform.claude.com/docs/en/manage-claude/workload-identity-federation

### S14（L1346）17.5 Temporal 的 Claude Agent SDK 集成还是预发布版
- 原文：
```text
已有和 Claude Agent SDK、Google ADK、LangGraph、OpenAI Agents SDK 等的集成。
```
- 建议改为：
```text
已有和 Claude Agent SDK（目前只有 Python，还是 pre-release）、Google ADK、LangGraph、OpenAI Agents SDK 等的集成。
```
- 理由：Temporal 文档写明这项集成是 “Pre-release”，API 可能变。25.3 的读者用 Java，需要知道这一点。
- 来源：https://docs.temporal.io/develop/python/integrations/claude-agent-sdk

### S15（L1447）18.3 遗漏记忆投毒
- 原文：
```text
- 离线整理需要额外算力，先在自己的 eval 上验证有效再推广。
```
- 建议改为：
```text
- 离线整理需要额外算力，先在自己的 eval 上验证有效再推广。
- 记忆也是攻击面。agent 读过不可信内容后写进记忆的东西，以后每个 session 都会当作可信背景读回来（memory poisoning），一次注入就变成了长期的。读过不可信内容的 session 写记忆时，先隔离或人工审阅（dreaming 可以设成先审阅再生效，18.2）。记忆里不要存凭证和不必要的个人数据，要能按条删除。
```
- 理由：第 18 章只讲了效果，没讲风险。持久化的注入比单次注入危害大得多，OWASP 的 agentic Top 10 也把记忆和上下文投毒单独列为一项。
- 来源：https://genai.owasp.org/resource/owasp-top-10-for-agentic-applications-for-2026/

### S16（L1493 之后）19.4 遗漏模型退役
- 原文：
```text
- 每次运行都记录模型版本、prompt 版本、skill 版本，出问题时才能定位是哪个改动引起的。
```
- 建议改为：
```text
- 每次运行都记录模型版本、prompt 版本、skill 版本，出问题时才能定位是哪个改动引起的。
- 固定模型版本的同时，要关注官方的 model deprecations 页面。旧模型会退役（例如 Claude API 上的 Opus 4.1 和 Sonnet 4.5 已经退役），要在退役前用 eval 完成迁移，不要等请求报错才发现。
```
- 理由：19.6 建议“在 CI 里固定被测模型”。固定以后最常见的生产事故就是模型退役。pricing 页显示 Opus 4、Opus 4.1、Sonnet 4、Sonnet 4.5 在 Claude API 上都已退役。
- 来源：https://platform.claude.com/docs/en/about-claude/model-deprecations ；https://platform.claude.com/docs/en/about-claude/pricing

### S17（L1500）19.5 trace 的说明可以具体一些
- 原文：
```text
trace 的支持情况以官方 monitoring 文档为准。
```
- 建议改为：
```text
trace 还是 beta：要另外设 `CLAUDE_CODE_ENHANCED_TELEMETRY_BETA=1` 和 `OTEL_TRACES_EXPORTER`。在 `-p` 和 Agent SDK 里，Claude Code 会读取环境变量 `TRACEPARENT`，把自己的 span 挂到调用方的 trace 下面，CI 和后端服务的 trace 可以连起来。
```
- 理由：已经核实过，不必再推给读者自己去查。`TRACEPARENT` 透传对 16.7 的 CI 场景特别有用。
- 来源：https://code.claude.com/docs/en/monitoring-usage （Traces (beta)）

### S18（L1502）19.5 OTel GenAI 约定已迁到独立仓库
- 原文：
```text
- OpenTelemetry 的 GenAI 语义约定仍处于 Development 阶段，字段名可能还会变，自己打点时把这一层封装起来。
```
- 建议改为：
```text
- OpenTelemetry 的 GenAI 语义约定还没有稳定，已经从主 semconv 仓库迁到独立的 semantic-conventions-genai 仓库，字段名可能还会变，自己打点时把这一层封装起来。
```
- 理由：opentelemetry.io 上的原页面已经写明 “have moved to the OpenTelemetry GenAI semantic conventions repository”。照旧地址去查的读者会看到一个空页面。
- 来源：https://opentelemetry.io/docs/specs/semconv/gen-ai/ ；https://github.com/open-telemetry/semantic-conventions-genai

### S19（L1511 一带）19.6 补一句默认运行次数
- 原文：
```text
- 每个 case 在一个全新的、隔离的非交互会话里运行，只加载被测的 plugin；
```
- 建议改为：
```text
- 每个 case 在一个全新的、隔离的非交互会话里运行，只加载被测的 plugin，默认跑 3 次，再和不装 plugin 的基线各跑 3 次；
```
- 理由：这和下文“每个 case 跑多次”直接相关，也让读者能估算费用（一个 case 就是 6 次运行）。
- 来源：https://code.claude.com/docs/en/plugin-evals

### S20（L1578 之后）21.2 缺上下文窗口、tokenizer 和 Managed Agents 计费
- 原文：
```text
Haiku 5.5 的 prompt 超过 10 万 token 时，整次请求按高价计费，prompt 长度包括缓存读写的部分。它适合分类、抽取、路由；长上下文的 agent 循环很容易越过这条线。缓存价格见 13.4。
```
- 建议改为：
```text
Haiku 5.5 的 prompt 超过 10 万 token 时，整次请求按高价计费，prompt 长度包括缓存读写的部分。它适合分类、抽取、路由；长上下文的 agent 循环很容易越过这条线。缓存价格见 13.4。

四个模型的上下文窗口都是 1M token，单次最大输出 128K。官方建议多数工作先用 Opus 5.5，最难的长时任务、或者 Opus 5.5 调高 effort 后仍然不够时，再用 Fable 5.2。从 Claude 4.7 起换了新的 tokenizer，同样的文本大约多出 30% 的 token，和旧模型比成本时要算上这一点。

Managed Agents 按 token 加运行时长计费：session 处于 running 状态时，每小时 $0.08（idle 不计）；Batch 折扣不适用。
```
- 理由：这一节标题是“价格与参数”，却没有上下文窗口。新 tokenizer 会让“按旧模型估的成本”偏低约三成。25.1 推荐 Managed Agents，却没给它的计费方式。
- 来源：https://platform.claude.com/docs/en/about-claude/models/overview ；https://platform.claude.com/docs/en/about-claude/pricing （Claude Managed Agents pricing）

### S21（L1601、L1611）22.1 补几条常见攻击路径
- 原文 1：
```text
3. Lethal trifecta（Simon Willison 的说法）：同时能访问私有数据、会接触不可信内容、能对外通信的 agent 风险最高，三者至少切断一个。
```
- 建议改为：
```text
3. Lethal trifecta（Simon Willison 的说法）：同时能访问私有数据、会接触不可信内容、能对外通信的 agent 风险最高，三者至少切断一个。“对外通信”不只是发消息的工具，也包括抓取任意 URL（参数里可以带数据）和在回复里渲染外链图片。
```
- 原文 2：
```text
6. 第三方 skill 和 MCP server 是依赖，安装前要审查。
```
- 建议改为：
```text
6. 第三方 skill 和 MCP server 是依赖，安装前要审查，并固定版本。工具描述本身可能藏着注入指令（tool poisoning）；MCP server 也可能在你批准之后改掉工具定义（rug pull）。升级时，像审代码一样审工具定义的 diff。
```
- 理由：这两类是 agent 最常见的实际攻击路径。正文讲了原则，但没讲具体从哪里漏。
- 来源：https://simonwillison.net/2025/Jun/16/the-lethal-trifecta/ ；https://genai.owasp.org/resource/owasp-top-10-for-agentic-applications-for-2026/ ；https://arxiv.org/abs/2506.08837

### S22（L1634）22.3 直连 API 的联邦认证
- 原文：
```text
- 通过 Google Cloud 调用 Claude 时，认证用 Application Default Credentials 加 IAM，不需要另外管理 API key，可以直接配合 Workload Identity。
```
- 建议改为：
```text
- 通过 Google Cloud 调用 Claude 时，认证用 Application Default Credentials 加 IAM，不需要另外管理 API key，可以直接配合 Workload Identity。直连 Claude API 时，也可以拿元数据服务器签发的 Google 身份令牌走 Workload Identity Federation（16.7）。这时只有 harness 进程需要访问元数据服务器，执行命令的沙箱仍然要屏蔽它。
```
- 理由：补上直连 API 的做法，同时和本节第一条“元数据服务器是主要泄露路径”保持一致。
- 来源：https://platform.claude.com/docs/en/manage-claude/workload-identity-federation

### S23（L1645）23.1 补全 10 个项目
- 原文：
```text
- 2026-10-22：新增 Agent Skills（Anthropic）、Open Responses（OpenAI）、OpenEnv（Hugging Face）、OpenSandbox 四个项目，总数达到 10 个。
```
- 建议改为：
```text
- 2026-10-22：新增 Agent Skills（Anthropic）、Open Responses（OpenAI）、OpenEnv（Hugging Face）、OpenSandbox（阿里巴巴）四个项目，总数达到 10 个（另外 6 个是 MCP、goose、AGENTS.md、A2A、agentgateway、Agent Router）。
```
- 理由：前三个项目都注明了贡献方，只有 OpenSandbox 没有。另外，读者按上文数只能数到 8 个，会对“10 个”产生疑问。
- 来源：https://aaif.io/news/agentic-ai-foundation-announces-four-new-projects

### S24（L1664 之后）23.3 补两条和本书主题直接相关的变化
- 原文：
```text
- Roots、Sampling、Logging 被标为 deprecated。
```
- 建议改为：
```text
- Roots、Sampling、Logging 被标为 deprecated。
- 授权：OAuth 动态客户端注册（DCR）被标为 deprecated，改用 Client ID Metadata Documents；客户端必须校验授权响应里的 `iss`。
- server 应该让 `tools/list` 按固定顺序返回，这样客户端的 prompt cache 不会因为工具顺序变化而失效（13.4）。
```
- 理由：一条关系到 22 章的凭证安全，一条关系到 13.4 的缓存，两条都在官方 changelog 里。
- 来源：https://modelcontextprotocol.io/specification/2026-07-28/changelog

### S25（L1821）25.3 Java SDK 已覆盖 Managed Agents
- 原文：
```text
Anthropic 也有官方 Java SDK，可以直接调用 Messages API（Managed Agents 等 beta API 的支持情况见 SDK 文档）。
```
- 建议改为：
```text
Anthropic 也有官方 Java SDK，可以直接调用 Messages API，也覆盖 Managed Agents 的 beta API（官方 outcomes 文档里就有 Java 示例）。
  - 托管：Managed Agents 也能通过 Claude Models on Google Cloud（Anthropic managed）使用（beta），沙箱可以放在自己的基础设施上，满足数据不出环境的要求。
```
- 理由：define-outcomes 文档的 Java 示例用的是 `com.anthropic.models.beta.agents` 等包，已经核实。对 GCP 团队来说，“能不能在 Google Cloud 上用、沙箱能不能自托管”是选型时的首要问题。
- 来源：https://platform.claude.com/docs/en/managed-agents/define-outcomes ；https://platform.claude.com/docs/en/managed-agents/overview

### S26（L1745 之后）24 清单补三条
- 原文：
```text
- [ ] 读过 PR 评论或 issue（不可信内容）的 agent 有 push 或 merge 权限吗？
```
- 建议改为：
```text
- [ ] 读过 PR 评论或 issue（不可信内容）的 agent 有 push 或 merge 权限吗？
- [ ] 第三方 MCP server 和 skill 固定版本了吗？升级时审过工具描述的变化吗？
- [ ] 读过不可信内容的 session 能直接写长期记忆吗？
- [ ] 所用模型有退役日期吗？迁移的 eval 准备好了吗？
```
- 理由：清单要和 S15、S16、S21 补的内容对应。

### S27 附录 A、B 的补充和对齐
- L1844 原文：
```text
- 2025-09：Anthropic《Effective context engineering for AI agents》《Writing effective tools for agents》。
```
  建议改为：
```text
- 2025-09：Anthropic《Effective context engineering for AI agents》《Writing effective tools for agents》；Claude Code SDK 更名为 Claude Agent SDK（09-29）。
```
  理由：全书大量使用 Agent SDK，时间线里却没有它。日期已核实（https://claude.com/blog/building-agents-with-the-claude-agent-sdk ，2025-09-29）。
- L1941 原文：
```text
（2026 下半年）
```
  建议改为：
```text
（2026-10，二手）
```
  理由：第 1857 行时间线把这场演讲放在 2026-10，阅读清单却写“2026 下半年”。两处要统一，以作者掌握的确切日期为准。
- 附录 B “其他来源”在 L1962 之后建议追加：
```text
- IBM：What is loop engineering?（2026-07）
  https://www.ibm.com/think/topics/loop-engineering
- Agentic coding is straining CI（Anthropic，2026-09）
  https://claude.com/resources/articles/agentic-coding-is-straining-ci-heres-how-we-scaled-test-impact-analysis-at-anthropic
- Building agents with the Claude Agent SDK（2025-09）
  https://claude.com/blog/building-agents-with-the-claude-agent-sdk
- OWASP Top 10 for Agentic Applications（2025-12）
  https://genai.owasp.org/resource/owasp-top-10-for-agentic-applications-for-2026/
- Design Patterns for Securing LLM Agents against Prompt Injections（Beurer-Kellner 等，2025-06）
  https://arxiv.org/abs/2506.08837
```
- 附录 B “Claude API 与 Managed Agents 文档”在 L1933 之后建议追加：
```text
- Task budgets：https://platform.claude.com/docs/en/build-with-claude/task-budgets
- 中途 system 消息和工具切换：https://platform.claude.com/docs/en/build-with-claude/mid-conversation-system-messages
- Advisor tool：https://platform.claude.com/docs/en/agents-and-tools/tool-use/advisor-tool
- Workload Identity Federation：https://platform.claude.com/docs/en/manage-claude/workload-identity-federation
- 模型退役：https://platform.claude.com/docs/en/about-claude/model-deprecations
- Claude Code dynamic workflows：https://code.claude.com/docs/en/workflows
```
  理由：正文引用了或按本报告应该引用这些页面，但附录里没有。上面所有 URL 都已确认可以访问（HTTP 200）。

### S28 附录 C 术语表补几条正文用到的词
- 原文：
```text
| AAIF | Linux 基金会下的 Agentic AI Foundation |
```
- 建议改为：
```text
| AAIF | Linux 基金会下的 Agentic AI Foundation |
| Prompt caching | 缓存请求的固定前缀，后续请求按低价读取 |
| Tool search | 工具定义按需搜索加载，不必全部放进上下文 |
| A2A | agent 之间通信的开放协议 |
| Context anxiety | 模型以为上下文快满了，提前收尾 |
| Advisor | 执行模型在中途向更强模型请教的角色 |
| Task budget | 给整个 agent 循环的建议性 token 预算 |
```
- 理由：这些词在第三部分反复出现（13.4、14.3、16.4、15.9、21.2、23），术语表里没有收。

---

## 不建议改（考虑过，保留）

1. 价格表（L1570–1576）、Haiku 5.5 的 10 万 token 分档和“prompt 长度包括缓存读写”：和 pricing 页一字不差。
2. 13.4 规则 6 关于按消息设置 effort 的 beta：已核实（header `mid-conversation-output-config-2026-07-01`，不破坏缓存），写法够用。
3. 算术：pass@3 和 pass^3 的表（99.9% / 72.9% / 97.3% / 34.3%）正确；16.5 的“约 18 倍、20 多倍”（6 小时对 20 分钟，200 美元对 9 美元）正确。
4. outcomes 的五种结果、`max_iterations` 默认 3 最多 20；workflow run 的 64 线程、1000 个 agent、24 小时、10 个 run、不能嵌套：都和官方文档一致。
5. MCP 2026-07-28 的无状态、`resultType`、Tasks 扩展（`tasks/get`、`tasks/update`、`tasks/cancel`）、Roots/Sampling/Logging 弃用、`_meta` 里的 traceparent：都已核实，2026-07-28 仍是最新版。A2A 的最新规范仍是 1.0，A2A Java SDK 1.0.0.Final 和 groupId `org.a2aproject.sdk` 也已核实。
6. 16.7 的 `--bare`、Manual 默认模式（v2.1.302 起）、`--permission-prompts none`、SIGTERM 退出码 143、`plugin_errors` 和 `mcp_server_errors`；17.8 的 `/rewind` 和不跟踪 Bash 改动的文件：都和 headless 及 checkpointing 文档一致。
7. 16.4 表里“Claude Code 在新模型上默认不提供清单工具”和附录 A 的 v2.1.233：changelog 里 2.1.233 一条写明 Opus 4.8、Sonnet 5、Fable 5、Mythos 5 及更新的模型不再提供，正确。
8. 18.2 的记忆数据（Pokémon 的 225 个文件夹和 413 个文件、CL-Bench 0.364 到 0.641、“只记录失败”带来的三个降幅、wiki 13% 到 48% 等）：都和原文一致。可以考虑补上 Opus 5.5 的 0.655 到 0.838，不补也行。
9. 第 24 章清单和正文有重复：这是自查清单的形式，重复是有意的，不算废话。
10. L1959 “https://a2a-protocol.org ，https://…” 里全角逗号前面的空格：这个空格防止自动链接把逗号吞进 URL，应该保留。
11. 英文标题里的直撇号（Don't、Claude's 等）在书名号或英文语境中，不受“只用中文引号”规则约束。
12. 17.5 “GCP Cloud Workflows：思路相同”：Cloud Workflows 没有 Temporal 那样的重放机制，“思路相同”说得略宽。但我没找到一手资料确认它在这个场景下的具体差异，所以没列为修改项。作者可以考虑改成“能做步骤编排和回调等待”。
13. 11.2 代码块里的“阶段 3 构建与验证”和小标题“构建、评测、在生产中验证”不完全一致：代码块要对齐列宽，用简称可以接受。
14. （二手）标注（15.6、15.9、18.1、21.1、25.4、演讲列表）：这些演讲找不到文字稿，保留标注是对的。

---

统计：必须修改 14 条；建议修改 28 条；不建议改 14 条。

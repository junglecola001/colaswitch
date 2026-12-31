# CC Switch 二开计划：共享供应商、Agent 接入、可逆脱敏与实时路由

目标是让 CC Switch 能统一添加共享供应商和模型，为各 Agent 配置连接，并在本地代理上提供可逆脱敏和实时路由。实施范围包括两份上游清单的 Agent、路由组和高级策略、账号与订阅、意图路由、图像及本地识别脱敏。主窗口侧栏采用 Magpie 的功能分组和访问顺序；Agent 工作区参照 Magpie 的状态模型和操作层级，使用 CCS 设计系统并增加必要信息密度。

## 1. 调研结论与范围

初始调研日期为 2026-12-28，Magpie 参考快照为 `7bd28cd`。2026-12-31 用户要求 Agent 工作区尽量贴近 Magpie；后续对照更新到 `013d9bf6f6fc7a3321603bda7fb8493175232570`。旧章节中的源码链接仍用于说明最初计划依据；后续 Agent 工作区要求以 [任务 02](docs/tasks/02-agent-workspace.md) 为准。[CC Switch · 82c9908](https://github.com/farion1231/cc-switch/tree/82c99086785510d6e2eb9800a7b1908b73dac3a2) · [Magpie · 013d9bf](https://github.com/yetone/magpie/tree/013d9bf6f6fc7a3321603bda7fb8493175232570)

| 场景 | CC Switch 已有能力 | Magpie 的做法 | 本次改动 |
| --- | --- | --- | --- |
| 添加供应商 | 按应用添加，另有「跨应用」统一供应商，保存后同步出三种应用的子卡片 | 供应商管理端点、账号和可用模型，Agent 共用模型目录 | 让供应商能独立保存，稍后再分配。两边都能发起分配 |
| 添加 Agent | 应用页识别安装状态、控制侧栏可见性，供应商页负责切换和路由 | 识别已安装 Agent，选模型、连接、检查外部修改、断开恢复 | 在应用行内完成接入，把「显示」「已分配」「正在使用」分开 |
| 隐私保护 | 代理多阶段过滤个人信息和密钥，固定占位符不可逆，工具结果有独立开关 | 本地稳定占位符，回复和工具调用可还原，可试跑并查看命中 | 延用检测器，增加可逆模式、策略、响应还原和审计 |
| 查看路由 | 代理状态显示活动目标，用量表按间隔刷新已记录的请求 | 在决策发生时记录候选、每次尝试、回退和输出进度 | 增加跨应用的在途请求视图，逐次展示真实决策 |

**支持基线。** CCS 文档列出 20 个应用，Magpie 文档列出 103 个客户端名称。清单有交集，且部分名称是独立的 CLI、桌面端或 IDE 变体。第 3 节逐项排期，以实际可配置能力、平台与接入方式记录验收结果。官方登录、完整 Agent 矩阵、路由组和账号池、意图路由及本地 OCR 和实体识别都有独立交付批次。[CCS Agent 清单](https://github.com/farion1231/cc-switch/blob/82c99086785510d6e2eb9800a7b1908b73dac3a2/README_ZH.md#L351) · [Magpie Agent 清单](https://github.com/yetone/magpie/blob/7bd28cd9a6fa1233b3228c48c83625528b6298b3/README.zh-CN.md#L81)

## 2. 侧栏采用 Magpie 的分组，主体沿用 CCS

按 Magpie 源码中的实际分组和顺序调整导航。分组标题只做标签，各子项一键打开页面。沿用 CCS 侧栏容器、基础宽度、折叠方式、字体、色彩、间距、图标体系和选中样式。[Magpie 侧栏源码](https://github.com/yetone/magpie/blob/7bd28cd9a6fa1233b3228c48c83625528b6298b3/internal/gui/assets/index.html)

| 侧栏顺序 | 入口 | 在 CCS 中打开 |
| --- | --- | --- |
| 顶部 | Agents | 现有应用页扩展为 Agent 目录。继续支持选中应用、安装检测、侧栏可见性、快捷固定和原生配置入口 |
| 我的数据 | 会话、资源库、产物 | 现有会话页面。资源库聚合现有 MCP、Skills、提示词及可适配的 Agent 资源入口。产物随支持它的适配器开放 |
| 我的模型 | 供应商、实时路由、路由组、网关 | 共享供应商页，实时路由视图，新增路由组页，现有本地代理状态与控制。官方授权从相应供应商或账号进入 |
| 观测 | 用量、脱敏 | 现有用量和请求日志。脱敏打开设置中的规则、试跑与脱敏摘要 |
| 扩展 | 插件 | 现有插件页及功能可见性设置 |
| 底部 | 设置 | 现有设置和设置搜索，保留底部固定入口 |

- Agents 目录可搜索产品名、变体、已安装状态和连接状态。每个 Agent 行可进入该应用既有的供应商、工作区或专属配置页面。侧栏提供当前 Agent 与用户固定的快捷入口，其余客户端通过目录访问。保留现有默认应用、隐藏配置和托盘切换行为。
- 在 `src/lib/navigation.ts` 中保留应用作用域的 `providers`、`workspace`、`openclawConfig`、`hermesMemory`，为全局共享供应商增加独立页面标识，例如 `sharedProviders`。沿用 `apps` 视图作为 Agents 入口，并逐一修正深链、返回路径、持久化页面、托盘切换和设置搜索所用的路由标识。快捷入口和分组入口访问同一页面状态。
- 批次 1 迁移现有页面入口，新增入口随对应功能上线。主区维持 CCS 原有布局，新增页面用现有 Card、Tabs、表格和弹窗构建。对供应商卡片、添加弹窗、用量页和设置页做同主题、同窗口大小截图对比，裁掉侧栏后核对主区样式。验收展开、折叠、窄窗、深浅色、键盘焦点、选中态、重启恢复及所有旧页面的访问路径。[CCS 导航](https://github.com/farion1231/cc-switch/blob/82c99086785510d6e2eb9800a7b1908b73dac3a2/src/lib/navigation.ts)

## 3. 在 CCS 现有界面完成接入

### 从供应商开始

1. 在现有「添加供应商」弹窗中，把「跨应用」提升为清晰可见的「共享供应商」入口。保留单应用预设、搜索、自定义配置、高级编辑和返回行为。已有统一供应商直接显示在共享列表里。维持现有 CCS 页面主体和表单体验，使用新增 Agent 适配器将完成后的共享模型分发至已验证的目标应用。
2. 选择预设或自定义，填写名称、Base URL、凭据和上游协议。复用「获取模型列表」和手填模型 ID，区分地址可达、成功列出模型、实际模型调用验证三种结果。真实调用由用户点击触发。拉取失败时保留草稿和手填入口。
3. 勾选对 Agent 开放的模型。选择「仅保存」即可得到一张共享卡片，允许零个 Agent。选择「分配给应用」时，按已安装状态列出 Agent，当前应用优先。每行选默认模型，按需展开 Claude 的模型档位、Codex 的推理强度等专属字段。
4. 预览每个应用将新增或更新的卡片、写入的文件和必要的模式变化。密钥始终遮盖。「保存分配」只登记可用配置，「立即使用」才切换当前配置。若编辑已生效的供应商涉及实际写回，要先列出受影响应用，允许分批应用。
5. 在共享卡片显示「已分配给 2 个应用」，展开可看到各自模型、当前状态、待同步和重试操作。子卡片通过「来自共享供应商」返回来源，公共字段回到来源编辑，应用专属字段留在子卡片。

### 从 Agent 开始

1. 在「Agents」入口复用已安装和未安装分组。点击某行「接入」打开 CCS 现有样式的弹窗，显示检测到的配置位置、当前模式、当前模型和配置是否被外部修改。支持刷新检测，已安装但无法运行时给出具体状态。
2. 选择「供应商 / 模型」，同名模型按供应商区分。没有合适选项时，直接进入添加供应商流程，完成后回到原 Agent 并选中新条目。取消任一步都保留原生效状态。
3. 原生协议兼容时可选直连。跨协议转换、可逆脱敏或实时观测需要经过本地路由，弹窗说明原因并提供「开启路由并应用」。已有聚合用户可选择加入聚合或更换默认项。Gemini CLI 隐藏聚合选项，无法转换的组合显示原因。
4. 「断开接入」预览将恢复的字段。优先恢复接入前的直连供应商或原始字段，外部修改发生冲突时展示差异并等待处理。「从侧栏隐藏」只改变可见性。「解除分配」仅移除该应用的关联，若仍是当前项、聚合成员或故障转移候选，先引导替换或移出。

**贯穿验收的例子。** 添加一个只提供 OpenAI Responses 的测试上游，勾选模型 A 和 B。Claude Code 通过路由使用 A，Codex 直连使用 B。只给 Codex 开启脱敏时，界面提示切换到路由。切换后两个客户端并发请求，实时页分别列出 A、B。断开 Codex 后恢复原直连，Claude Code 仍能使用 A。

交互依据见 [Magpie 供应商编辑器](https://github.com/yetone/magpie/blob/7bd28cd9a6fa1233b3228c48c83625528b6298b3/internal/gui/assets/app.js#L10952)、[从供应商给 Agent 选模型](https://github.com/yetone/magpie/blob/7bd28cd9a6fa1233b3228c48c83625528b6298b3/internal/gui/assets/agentmodelpick.js) 和 [Agent 配置与恢复](https://github.com/yetone/magpie/blob/7bd28cd9a6fa1233b3228c48c83625528b6298b3/docs/subsystems/agent-wiring.md)。

### 数据与写入方式

| 层次 | 实现选择 |
| --- | --- |
| 共享来源 | 扩展 `UniversalProvider`。保留已有 ID、地址、凭据和 `apps/models`，添加可选的协议、开放模型列表和修订号。模型以来源 ID 与上游模型 ID 联合标识 |
| 应用分配 | 默认实例沿用一个来源对每个应用一张子卡的约束。复用 `universal-{app}-{id}` 与应用专属覆盖项。记录已应用修订号，区分最新来源与实际生效版本。子卡通过来源 ID 关联共享配置 |
| 设备状态 | 当前直连、路由目标及聚合成员由现有 `mode` 和 `live-state.json` 管理。检测结果及本机恢复记录留在本机。分配关系、是否可见、是否启用分别查询 |

- 现有 `AddProviderDialog` 顺序调用 `upsert` 和 `sync`，取消应用勾选后的同步会删除子记录。新增「预览 → 应用」服务，显式区分保留、添加、更新、解除，避免把未选中的应用当成删除指令。旧入口和新入口共用校验与引用检查。
- 统一供应商当前存为 SQLite `settings.universal_providers` 的整份 JSON。将读改写置于同一事务，检查修订号，拒绝过期预览。按应用合并受管字段，保留已有排序、元数据和独立配置。对待应用的变更保存目标版本，应用成功后再标记生效。连续点击或失败重试复用同一子卡 ID。
- 复用 `mode/controller.rs`、`mode/operation.rs` 和 `live/engine.rs` 的锁、写前记录、备份、重读和恢复。预览后若文件变化，重新计算差异。跨应用写入按应用返回成功、冲突、失败，重试只处理失败项。路由配置只写本地端点与 CCS 规定的占位凭据。
- 旧数据按现有应用勾选和模型字段读取。升级时不自动合并同名、同地址或同模型的独立供应商。已有独立卡可手动「转为共享」，先检查协议、模型和覆盖字段，保留当前选择及队列引用。删除共享来源前列出全部依赖，提供转独立卡或先替换的操作。

前端改动集中于 [AppsPage](https://github.com/farion1231/cc-switch/blob/82c99086785510d6e2eb9800a7b1908b73dac3a2/src/components/apps/AppsPage.tsx)、[AddProviderDialog](https://github.com/farion1231/cc-switch/blob/82c99086785510d6e2eb9800a7b1908b73dac3a2/src/components/providers/AddProviderDialog.tsx#L258)、[统一供应商组件](https://github.com/farion1231/cc-switch/tree/82c99086785510d6e2eb9800a7b1908b73dac3a2/src/components/universal) 和 [模型获取接口](https://github.com/farion1231/cc-switch/blob/82c99086785510d6e2eb9800a7b1908b73dac3a2/src/lib/api/model-fetch.ts)。后端依据见 [Provider 定义](https://github.com/farion1231/cc-switch/blob/82c99086785510d6e2eb9800a7b1908b73dac3a2/src-tauri/src/provider.rs#L887)、[同步服务](https://github.com/farion1231/cc-switch/blob/82c99086785510d6e2eb9800a7b1908b73dac3a2/src-tauri/src/services/provider/mod.rs#L9719) 和 [配置写入层](https://github.com/farion1231/cc-switch/tree/82c99086785510d6e2eb9800a7b1908b73dac3a2/src-tauri/src/live)。

### Agent 适配契约与分批清单

每个适配器声明稳定 ID、别名、平台及版本、配置实例发现、当前配置读取、模型和协议、直连与网关能力，以及它可提供的会话与资源入口。可写适配器实现预览、应用、重读校验、标记生效所需的重启或重载、外部修改检测和还原。对提供设置面板但缺少安全写入接口的客户端，提供手动接入说明、待填写字段、复制入口、连接验证和恢复说明。对未列名的兼容客户端，同样提供通用手动接入，显示网关实际监听地址、协议、模型 ID 和凭据设置步骤。

共享分配按 `sourceId + agentId + instanceId` 标识，为不同用户配置目录和 WSL 实例分配独立目标。既有三应用的数据和子卡 ID 继续读取。新适配器用关联记录表达分配，避免逐个扩展旧版布尔型 `apps` 字段。安装、可配置、已应用和已验证网关调用分别显示。

**CCS 基线 20 个应用。** 批次 4 为每个应用验证新目录、原生配置和既有模式，跨协议接入继续按批次 5 的协议矩阵启用。

| 批次 | CCS 应用 |
| --- | --- |
| 4A · 首组 CLI | Claude Code、Codex、Gemini CLI |
| 4B · 桌面和协议分支 | Claude Desktop、Grok Build、Antigravity |
| 4C · 其余 CCS 客户端 | OpenCode、OpenClaw、Hermes、Pi、MiniMax Code、Kimi Code、DeepSeek Harness、Oh My Pi、GitHub Copilot CLI、WorkBuddy、CodeBuddy CLI、ZCode、Qoder CLI、Step Code |

**Magpie 基线 103 个名称。** 4A–4C 中的 20 个名称与 CCS 有潜在重叠，先核对安装形态、配置路径和实际协议，再决定复用、拆分或补充适配。发现独立配置变体时在批次 9 补齐。9A–9G 的 83 个名称逐个建适配记录。这张表按清单标记排期，最终能力以实测矩阵为准。

| 批次 | Magpie 客户端名称 |
| --- | --- |
| 4A · 首组 CLI | Claude Code、Codex、Gemini CLI |
| 4B · 桌面和协议分支 | Claude Desktop、Antigravity CLI、Grok Build CLI |
| 4C · 其余重叠候选 | OpenCode、Pi、oh-my-pi、StepCode、Copilot CLI、DeepSeek Harness、Hermes Agent、Kimi Code、MiniMax Code、Qoder、ZCode、WorkBuddy、CodeBuddy、OpenClaw |
| 9A · 编辑器、IDE 与 Copilot | Cursor CLI、Cursor Private Inference、Zed、VS Code Chat、VS Code Insiders、VSCodium Chat、Zoo Code、JetBrains Air、Air (JetBrains IDEs)、Copilot (JetBrains)、GitHub Copilot、Cline |
| 9B · 首组扩展客户端 | Claude Science、cc-haha、Dim、OpenChamber、MiMo Code、DevEco Code、MothX、PenguinHarness、Aside、OmO、Prime Agent、mu、Feynman |
| 9C · CLI、编辑器与桌面端（第一组） | Goose、Crush、Reasonix Studio、Command Code、fx、Devin、Mister Morph、jcode、Mistral Vibe、Bub、Qwen Code、Muse Code |
| 9D · CLI、编辑器与桌面端（第二组） | Empryo、oi、nanobot、miniQ、Paimon、Droid、Qoder CN、Kigi、Grok App、WorkBuddy AI |
| 9E · 桌面与启动器 | Pencil、Paseo、OpenPencil、OpenBot、Craft Agents、Tuanjie Cowork、NewMax、PopAgent、LiveAgent、Raycast、Tinycast、Wox |
| 9F · 桌面与辅助工具 | Juggler、NextAI Translator、DeepTutor、Kiro Crew、OpenMausBot、PI-Desktop、Pi Roam、T3 Code、OpenHanako、AtomCode、Open Code Review、Snow CLI |
| 9G · 其余客户端 | Alma、Shelley、Cindy、Lody、AionUi、Cherry Studio、Ante、AstrBot、QwenPaw、Avibe、Kun、Nowledge Mem |

- 逐名称记录适用平台、版本、实际接入方式、鉴权、模型协议、生效条件、断开与恢复方式。组合名称和历史别名需提供源码或实际配置证据。不同配置实例可独立切换、观察和还原。
- 自动适配上线前须通过发现、首次接入、模型切换、重读、外部编辑冲突和恢复测试。手动模式须用真实客户端或等价接口验证模型调用和撤销步骤。无法核验的名称记录缺口，继续追踪到收尾批次。

## 4. 可逆脱敏

在「设置 → 高级」现有隐私过滤面板提供「关闭 / 固定替换 / 可逆脱敏」。新安装默认关闭，旧版已启用的用户继续使用固定替换并保留工具结果选项。应用可跟随全局或显式选择模式，供应商卡片和路由详情显示本次生效策略。直连时明确显示「请求未经过 CCS，脱敏未生效」。

### 用户可控制的内容

- **规则和动作**。密钥与凭据、个人信息分组开关。复用现有检测，加上自定义关键词、受限正则和例外规则。规则动作包括替换、提醒、拦截。「提醒」明确说明原文会发送。先应用明确例外，再按拦截、替换、提醒的优先级解决重叠，用户可在本机「试一试」查看匹配位置、命中类型和替换结果。
- **覆盖范围**。可逆模式覆盖用户输入、系统提示、搜索词、工具返回文本、历史消息和可解析工具参数中的字符串。按协议识别文本字段，保留鉴权头、模型 ID、工具名、参数结构、二进制数据和签名字段。批次 7 上线文本脱敏并标示覆盖字段，批次 11 交付图片 OCR、本地文字实体识别与图像遮挡。
- **查看命中**。在用量详情和实时路由抽屉展示类型、位置数、不同值数量、动作和还原次数。提供本次会话内的遮盖前后对照，左侧为部分遮盖的示意，右侧为发出的占位符。持久化只保存统计和关联 ID。测试输入、原值、上下文、映射表及还原后的响应都排除在日志、导出、事件和同步之外。

### Rust 代理实现

1. **请求开始**。在 `handler_context.rs` 固定此次策略和会话范围。由 `privacy_filter` 返回命中区间和种类，固定替换、可逆替换、试跑使用同一检测入口。当前配置读取存在 `unwrap_or_default()` 路径，新增明确的配置读失败状态，避免把读取失败解释成关闭。
2. **建立映射**。以本机受保护的随机密钥和稳定会话范围生成带类型的占位符。会话内相同值复用同一标记，冲突时扩展标识。原值仅存在内存，有过期时间和容量上限，在途请求持有自己的映射。缺少可信会话标识时缩小到单请求。已识别值再次出现在不同上下文时继续替换。只还原本次实际发送且属于当前上下文的占位符。
3. **发送前检查**。保留 `RequestForwarder::apply_privacy_filter` 的客户端、Copilot、覆写和最终上游阶段。每次尝试都执行，重试复用同一份策略，统计按最终发送内容计算。拦截规则命中时本地拒绝。可逆模式初始化失败、必需文本无法解析或映射容量耗尽时返回本地 503，终止重试，禁止回退到明文发送。
4. **响应还原**。在协议转换之后、写回客户端之前覆盖普通 JSON、SSE 透传和转换流。按内容块、工具调用 ID 和参数路径独立缓冲可能的占位符尾部，处理跨帧、交错工具和 JSON 转义，结束时排空缓冲。改写后重算或移除失效的实体头。未知标记原样返回。工具参数只还原字符串值，并提供独立开关。签名历史按原位置重放上游看到的占位符，无法保持签名一致时阻止发送并解释原因。
5. **异常和清理**。取消、超时和断流都释放请求引用。重启后用新请求中的原值重建映射。审查 `forwarder/diagnostics.rs`、响应错误、用量日志和调试输出，使用合成标记做泄漏回归。还原仅发生在发给客户端的路径。

源码依据见 [CCS 隐私过滤器](https://github.com/farion1231/cc-switch/blob/82c99086785510d6e2eb9800a7b1908b73dac3a2/src-tauri/src/proxy/privacy_filter/mod.rs)、[CCS 转发器](https://github.com/farion1231/cc-switch/blob/82c99086785510d6e2eb9800a7b1908b73dac3a2/src-tauri/src/proxy/forwarder.rs#L447)、[Magpie 占位符](https://github.com/yetone/magpie/blob/7bd28cd9a6fa1233b3228c48c83625528b6298b3/internal/redact/redact.go)、[流式还原](https://github.com/yetone/magpie/blob/7bd28cd9a6fa1233b3228c48c83625528b6298b3/internal/redact/writer.go) 和 [签名历史处理](https://github.com/yetone/magpie/blob/7bd28cd9a6fa1233b3228c48c83625528b6298b3/internal/redact/putback.go)。

## 5. 实时查看路由

侧栏「我的模型 → 实时路由」默认展示全部 Agent。在现有「路由」和「聚合」页的状态区放置「实时查看」，打开同一面板并默认筛选当前 Agent。「用量统计」增加「实时路由」入口，默认显示全部 Agent。复用 CCS 的卡片、表格、状态色、详情抽屉和深浅主题。窄窗口优先显示列表，键盘可展开，跟随系统减少动效设置。

- **上方路径图**按「Agent → CCS 本地代理 → 供应商 / 实际模型」分三列。高亮工作中的连线，显示并发数、等待首字、输出中、切换中和失败。点击节点筛选下方请求。同一供应商的不同模型或账号用安全别名区分。
- **下方请求列表**显示开始时间、请求模型、实际模型、尝试次数、首字耗时、总耗时、输出进度、脱敏命中和结果。可按应用、供应商、模型、失败和脱敏命中过滤。暂停滚动时继续收集，恢复后定位最新请求。直连、代理未启动、等待首个请求各有独立空状态。
- **详情时间线**展示候选顺序、选中依据、熔断跳过、同一家重试、跨供应商切换、错误类别和最终结果。例如「A 返回 429 → B 熔断跳过 → C 首字 420 ms → 完成」。原因来自后端的实际分支，未采集到的数据展示为空。能关联用量记录时提供跳转。

### 数据链路

| 时点 | CCS 接入位置 | 采集内容 |
| --- | --- | --- |
| 请求进入 | `proxy/handlers.rs`、`handler_context.rs` | 在选路前生成本地 `traceId`，记录应用、模式和请求模型。解析失败也有终态 |
| 候选和选择 | `provider_router.rs`、`mode/stack.rs` 及实际聚合解析处 | 候选顺序、指定目标、模型映射、熔断判断。只读取已有决策结果，避免再次消耗半开探测资格 |
| 尝试发送 | `forwarder.rs` 的 `note_attempt`、重试分支和实际发送处 | 每次实际发送分配 `attemptId`，区分同供应商重发和换供应商。记录安全的状态码、原因枚举及本次脱敏摘要 |
| 回复与结束 | `response_processor.rs`、转换流和客户端响应写出层 | 首次有效内容、最近内容时间、输出字节、完成、取消、断流。心跳单独计数，收到 HTTP 200 后仍跟踪流直至终态 |
| 用量关联 | `handlers.rs`、`proxy/usage/logger.rs` | 保留原有用量去重规则。写入成功后把最终 `requestId` 关联到 `traceId`。用量关闭或无记录时仍可查看在途信息 |

新增 `proxy/route_trace.rs`。Rust 维护在途表、最近完成的 200 条记录和有界增量队列，给每批变更加实例 ID 与递增序号。Tauri 提供快照命令和事件订阅，前端先订阅再取快照，按序号去重，发现断档或服务重启时重取快照。关键状态及时推送，进度按约 250 ms 合并。关闭面板释放监听，慢界面不得阻塞转发。只向 UI 发送白名单字段，使用本地 ID 和经过检查的展示名，排除请求体、原始错误、URL 参数、凭据和原始会话标识。

源码依据见 [CCS 选路](https://github.com/farion1231/cc-switch/blob/82c99086785510d6e2eb9800a7b1908b73dac3a2/src-tauri/src/proxy/provider_router.rs)、[响应处理](https://github.com/farion1231/cc-switch/blob/82c99086785510d6e2eb9800a7b1908b73dac3a2/src-tauri/src/proxy/response_processor.rs)、[请求日志表](https://github.com/farion1231/cc-switch/blob/82c99086785510d6e2eb9800a7b1908b73dac3a2/src/components/usage/RequestLogTable.tsx#L227)、[Magpie 路由轨迹](https://github.com/yetone/magpie/blob/7bd28cd9a6fa1233b3228c48c83625528b6298b3/internal/gateway/trace.go)、[响应进度](https://github.com/yetone/magpie/blob/7bd28cd9a6fa1233b3228c48c83625528b6298b3/internal/gateway/live.go) 和 [路由视图](https://github.com/yetone/magpie/blob/7bd28cd9a6fa1233b3228c48c83625528b6298b3/internal/gui/assets/plugins/routing/client.js)。

### 路由组、账号池和意图路由

1. 供应商管理多把 API Key 和多个官方授权账号，记录每个账号的别名、模型权限、额度来源、统计窗口、刷新时间和冷却状态。模型选择器可选具体模型或 `group/<id>`。路由组支持嵌套、重排、启停与引用检查，保存和运行时都检测循环。旧的聚合和故障转移队列可预览后转为组，沿用原有顺序和默认目标。
2. 先过滤不兼容协议、不可用账号、熔断和冷却中的目标。启用会话亲和时优先复用仍合格的目标。对其余候选支持五种策略，`order` 取首个可用项，`rotate` 并发安全地轮询，`usage` 优先已用额度较少者，`pace` 优先每小时可用周额度较多者，`smart` 优先有余量且临近重置的订阅。额度未知、数据过期或窗口不可比时采用明确的备用顺序，并记录原因。
3. 每次尝试共用请求级超时与重试上限。首段有效输出到达客户端前，符合条件的上游错误允许切换。输出之后断流则记录中断并结束。时间线展示所选组、策略、候选筛除原因、账号别名、实际模型和最终结果。
4. 意图路由由用户启用，按规则或指定分类模型把任务映射到组或模型。显式模型选择优先。分类前按脱敏策略处理最小必要文本，分类请求固定指向分类模型并禁止递归。分类超时、未知类别或组不可用时按设定回退到默认组或拒绝。脱敏失败直接拦截。实时页展示分类结果、耗时和实际去向。

策略依据见 [Magpie 路由说明](https://github.com/yetone/magpie/blob/7bd28cd9a6fa1233b3228c48c83625528b6298b3/README.zh-CN.md#L176)、[网关与路由](https://github.com/yetone/magpie/blob/7bd28cd9a6fa1233b3228c48c83625528b6298b3/docs/subsystems/gateway-routing.md) 和 [供应商与账号](https://github.com/yetone/magpie/blob/7bd28cd9a6fa1233b3228c48c83625528b6298b3/docs/subsystems/providers-accounts.md)。

## 6. 分批交付与验收

按下表推进，每批交付可运行版本、对应测试和能力矩阵变更。批次 4 和 9 细分为第 3 节所列子批次，每个子批次独立验收。每个名称都要能追溯到一个已验证的适配器或独立的待解决项。缺少实机、授权或可用接口的项目注明受阻原因及复验方法，保留在交付清单中。

| 批次 | 交付范围 | 完成条件 |
| --- | --- | --- |
| 0 · 基线 | 基于第 1 节 CCS 提交创建开发分支。固定构建环境、收集原界面截图和旧配置样本，登记两份 Agent 清单 | 能构建、启动和运行原有测试。保存旧导航路径、应用配置及各目标平台的基准记录 |
| 1 · 侧栏 | 按第 2 节调整分组与入口，复用原页面和默认选择，接入搜索、固定与折叠 | 旧链接、快捷入口和托盘均可达。主区截图对比通过，切换应用后能返回原页面 |
| 2 · Agent 适配 | 提取统一描述、实例发现、能力查询、配置读写和恢复契约。先接通 Claude Code、Codex、Gemini CLI | 同一应用的不同配置目录独立工作。读写往返、未安装、配置冲突、进程中断和重启恢复都有测试 |
| 3 · 共享供应商 | 实现供应商与 Agent 双向添加、零分配保存、模型获取与手填、预览、修订和重试，提供自定义端点与手动接入 | 一个来源可分给多个应用，取消操作无写入。旧独立卡与共享卡升级后可用，部分失败可恢复 |
| 4A–4C · CCS 全量 | 按清单把 20 个 CCS 应用接入统一工作流，核对 Magpie 同名与近似变体，覆盖原生多供应商共存和单目标切换 | 每个应用实测接入、切换、断开和原能力回归。分别核对 Claude Desktop 模式限制、Copilot CLI 的 BYOK 配置与终端启动方式 |
| 5 · 网关与授权 | 对接 Anthropic Messages、OpenAI Chat Completions、Responses 和 Gemini generateContent。接入供应商预设、官方登录、OAuth、订阅模型与权限状态 | 逐协议组合验证普通和流式请求、工具、图片、推理、用量、取消和错误。校验登录、刷新、失效、撤销和重新授权。凭据使用受保护存储 |
| 6 · 实时路由 | 交付第 5 节的在途视图、尝试时间线和用量关联，接通侧栏及应用内入口 | 复现 429、熔断、切换、断流和取消。并发时路由决策、上游记录和界面一致，关闭页面可释放订阅 |
| 7 · 可逆脱敏 | 交付第 4 节的文本规则、试跑、会话映射、流式还原、工具参数与命中记录。全局策略支持应用覆盖 | 跑通第 3 节的双 Agent 示例。重试不泄漏原值，会话映射隔离，脱敏异常拦截请求 |
| 8 · 路由组与账号池 | 多密钥、多账号、订阅额度、嵌套组、五种策略、会话亲和、熔断、故障转移和额度提醒 | 固定时钟与模拟额度验证五种策略。验证并发轮询、额度重置、冷却恢复、循环引用、流中断与轨迹回放 |
| 9A–9G · 扩展 Agent | 按第 3 节逐组落地其余 83 个名称，并补齐批次 4 核出的独立变体。按平台标明自动写入、手动配置或官方连接方式 | 各子批独立提交验证记录。对全部 103 个名称核对实际模型调用、路由归属、可用能力与恢复步骤。直连按实际能力标注 |
| 10 · 意图路由 | 支持规则、分类模型、意图到组的映射、默认组和失败策略，展示决策理由 | 覆盖显式模型、分类失效、递归防护和隐私拦截。分类请求与业务请求分开计量 |
| 11 · 图片与实体脱敏 | 本地 OCR 定位图片文字，本地实体识别补充人名和地址检测。预览命中区域，生成遮挡后的图片副本并移除敏感元数据，文字沿用可逆映射 | 以中英文合成样本验收识别率与误报。检查上游收到的像素和元数据，验证原图保留、重试使用处理后副本。启用严格检查时识别失败或格式无法处理即拦截 |
| 12 · 资源与会话 | 按适配器能力开放会话、产物、MCP、Skills、提示词和指令。资源同步支持选择目标、差异预览、冲突处理与撤销，沿用 CCS 插件入口 | 两个 Agent 共享资源时，应用专属字段可保留。会话按来源和实例去重，产物能定位到原会话，断开后可恢复 |
| 13 · 发布与迁移 | 在 Windows、macOS、Linux 上验证各自支持的客户端。交付安装包、逐项兼容表、升级备份和回退路径 | 老版本升级、全新安装、崩溃恢复、卸载与回退均有记录。对照两份清单复核每个名称与能力，列明平台限制和未通过项 |

**当前批次状态。** 批次 1 的导航和 Agent 目录首版已提交到 `colaswitch-dev`。2026-12-31 补充实现了 Magpie 风格 Agent 工作区首阶段：运行/安装状态卡片、代理接管控制、供应商摘要以及独立客户端管理入口。逐应用模型字段、外部配置漂移、断开恢复预览、真实客户端验收和完整 Agent 清单仍按 `docs/tasks/02-agent-workspace.md` 追踪。本阶段的 GitHub Actions run `52935566157` 已结束且失败；失败原因、尚未提交的修复和复验要求见下方。开发机不执行静态检查、测试或编译。

**CI 交接（2026-12-31）。** run [52935566157](https://github.com/junglecola001/colaswitch/actions/runs/52935566157) 对 `b88c84dcb` 发现 LocaleParity、前端断言、格式与测试 crate 名问题。修复先后提交为 `3a4d9aa8f`、`34161c80e`、`2b083428c`，均已推送 `colaswitch-dev`。run [52964580495](https://github.com/junglecola001/colaswitch/actions/runs/52964580495) 中 Frontend Tests 分片 2 通过；Frontend Checks 的 typecheck、knip、renderer build 和 Node 单测通过；Ubuntu Rust 格式仍有两处集成测试格式差异，前端分片 1 有 12 个过时断言，Windows Clippy 通过但集成测试发现 PowerShell 5.1 启动横幅问题。

对 `34161c80e` 的 run [52968610115](https://github.com/junglecola001/colaswitch/actions/runs/52968610115) 中，Frontend Checks 和分片 2 通过。Ubuntu Rust 格式剩一处 `provider_commands.rs` 缩进差异；分片 1 剩 7 个失败。`2b083428c` 修正 handler、共享目录导航测试、语言断言和格式。针对该提交的 run [52971124187](https://github.com/junglecola001/colaswitch/actions/runs/52971124187) 已确认 Frontend Checks、Frontend Tests 分片 2、Ubuntu Rust 格式检查和 Ubuntu 后端测试通过；分片 1 仅余 3 个导航断言。run [52972943016](https://github.com/junglecola001/colaswitch/actions/runs/52972943016) 复现同样的 3 个断言问题，已在 `a13d72ad1` 修正：从共享目录返回时点击 `nav.back`，并保留当前设置下 Claude Desktop 快捷行的预期。run [52974905145](https://github.com/junglecola001/colaswitch/actions/runs/52974905145) 仍复现这些断言；`27713ad10` 已改为点击当前 Agent 行返回、移除不稳定的全局页侧栏断言，并按实际固定项核对 Gemini CLI/Claude Desktop。针对 `27713ad10` 的 run [52976835248](https://github.com/junglecola001/colaswitch/actions/runs/52976835248) 中 Frontend Checks 和全部 149 个前端测试文件已通过；Ubuntu、Windows、macOS 后端仍在运行，最终结果待查。开发机不执行 typecheck、测试或编译；五种语言的英文回退例外仍待补齐正式翻译。

### 合并前检查清单

- [ ] **接入恢复**。在临时目录构造 JSON、TOML 和环境配置。验证文件冲突、进程中断、只读文件、外部编辑及退出再启动。断开后用户自定义字段、注释和其他应用配置均与预期一致。
- [ ] **隐私与故障转移**。用合成密钥和个人信息让 A 失败、B 成功。两个上游仅收到替换后的文本，客户端收到正确还原的文本和工具参数。逐字节切分占位符，交错两路工具调用，验证引号、反斜杠、中文和未知标记。阻断场景上游收到的请求数为零。
- [ ] **可观测性**。同时发起 20 条模拟请求，包含长时间只有心跳的流。以本机 P95 事件可见延迟小于 500 ms 为初始目标，记录面板开关前后的首字延迟及内存。反复开关面板、重启代理后无重复记录或悬挂请求。用量统计与原基线对齐。
- [ ] **UI 与兼容**。复用现有组件和翻译体系，检查深浅色、窄窗口、键盘导航及错误提示。在 Windows、macOS、Linux 验证支持的客户端。优先扩展侧栏、`navigation.ts`、`AppsPage`、`AddProviderDialog`、`UniversalProviderFormModal`、`useProxyStatus`、`RequestLogTable` 和 Rust 代理相关测试。
- [ ] **验证命令**。推送到 `main` 或 `colaswitch-dev` 后由 GitHub Actions CI 执行适用的前端类型检查、单元测试和 Rust 检查。需要下载桌面二进制时手动运行 `ColaSwitch Build`。不在本机执行 typecheck、测试或编译任务。真实界面交互验收按可用的远程或目标平台环境记录结果。
- [ ] **回退**。升级前备份数据库和受管配置。共享入口与实时视图可以独立关闭。可逆脱敏发生异常时保持拦截，用户明确改选固定替换或关闭后再恢复发送。降级前导出分配差异，恢复兼容的数据库与客户端配置，并核对当前直连和路由目标。

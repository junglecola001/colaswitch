# 任务 02 · Magpie 风格 Agent 工作区

## 目标与对照版本

用户确认 Agent 工作区尽量贴近 Magpie，视觉沿用 ColaSwitch 的设计系统并补足页面信息层次。对照版本固定为 `yetone/magpie` `013d9bf6f6fc7a3321603bda7fb8493175232570`（2026-12-31）。Magpie 仓库采用 MIT License。

Magpie 的 Agent 页把已连接客户端放在前面，在同一行呈现 Agent、当前模型/连接状态和接入开关；展开后编辑 Agent 专属字段。配置偏离时给出重新应用入口；断开前预览并恢复原配置。未接入和隐藏项通过折叠分组管理。其 Agent 注册表覆盖 README 中列出的约百种客户端。

## 这次已落地

- `AppsPage` 默认打开 Agent 工作区；安装、升级、卸载、诊断和安装排序保留在独立的「客户端管理」入口。
- 按「正在使用本地路由 / 已安装 / 已停用 / 未安装」组织卡片，加入总览、搜索和连接状态筛选。
- 卡片显示实际接管状态、当前可识别的供应商；当选中供应商配置明确声明时，也展示其默认模型和模型 ID 列表。模型信息来自 ColaSwitch 保存的供应商配置，尚不代表客户端实时读取到的选择。各 Agent 支持的路由/聚合/Skills/MCP/提示词能力以及连接设置、应用专属配置和侧栏固定入口均保留。
- 复用 Rust/Tauri 的模式状态与现有连接切换服务。模式已保存但客户端未接管时可重新应用；缺少本地代理供应商时阻止启用并说明原因。
- 安装状态尚未完成探测时显示加载状态，避免把未解析状态误报成未安装。

## 当前交接与 CI

- 修复提交 `3a4d9aa8f`、`34161c80e`、`2b083428c` 已推送 `colaswitch-dev`。run [52964580495](https://github.com/junglecola001/colaswitch/actions/runs/52964580495) 的前端 typecheck、knip、renderer build 和 Node 单测通过；Frontend Tests 分片 2 通过。该轮仍有前端分片 1 断言和 Ubuntu Rust 格式失败。
- run [52968610115](https://github.com/junglecola001/colaswitch/actions/runs/52968610115) 中 Frontend Checks 和分片 2 通过。分片 1 的 7 个失败定位为 MSW 缺少 `get_universal_providers` handler、Pi 的旧行为断言、Qoder 旧式 AddProviderDialog 断言及快捷 Agent 持久化状态残留；Rust 只剩 `provider_commands.rs` 一处格式差异。提交 `2b083428c` 增加 handler、更新导航流程断言、纠正错误文案断言并修复格式。该 run 的 macOS/Windows 后端结果没有完成汇总。
- run [52985473417](https://github.com/junglecola001/colaswitch/actions/runs/52985473417) 中前端检查、两个前端分片与 Ubuntu 后端通过；Windows 唯一失败为 Grok Desktop usage hook 测试，PowerShell wrapper 预读 stdin 导致队列文件未生成。提交 `b7e5409f0` 已让 hook 脚本直接读取 stdin。run [52989045740](https://github.com/junglecola001/colaswitch/actions/runs/52989045740) 的 Windows Clippy 与 6,560 个测试通过，WSL2 步骤因旧测试二进制匹配名失败。提交 `107872585` 将匹配名改为 `colaswitch_lib-*.exe`。针对该提交的 run [53082931188](https://github.com/junglecola001/colaswitch/actions/runs/53082931188) 全部通过。五种语言翻译改动提交 `69ec3c52e` 的 run [53105138899](https://github.com/junglecola001/colaswitch/actions/runs/53105138899) 也全部通过，Frontend Checks、两个前端测试分片、Ubuntu/Windows/macOS 后端和 CI gate 均成功；LocaleParity 通过且相关英文回退豁免已移除。开发机不运行 typecheck、测试或编译。
- 德、日、韩、俄、土语已补齐 `agentDirectory`、`agentWorkspace`、`sharedCatalog` 和 Agent 导航分组翻译；LocaleParity 不再豁免这些键，后续变更需保持全语言键与插值变量一致。
- 继续按最新 CI 日志修复并复验；开发机不运行 typecheck、测试或编译。

## 后续对齐清单

- [ ] 把当前模型和模型列表作为 Agent 状态的一等字段。当前卡片已显示已配置的供应商默认模型和配置中显式声明的模型 ID；客户端实际生效模型、未显式列出的上游模型，以及各适配器的实时读回仍待实现，不能把供应商保存配置当作客户端当前状态。
- [ ] 为每个适配器提供配置读回、外部变更检测、重新应用结果和重启提示；`get_app_mode.attached` 只能表达已保存模式是否接管，不能判断所有外部配置漂移。
- [ ] 提供「断开并恢复」的文件差异预览，并在冲突时保留用户的外部修改。
- [ ] 把 Agent 专属设置移入行内详情或侧边面板，包括 Claude 模型档位、Codex 子代理模型和其他应用的专属选项。
- [ ] 核对 Magpie 最新 Agent 注册表与 ColaSwitch 支持清单；为每个新增客户端记录安装发现、配置协议、连接/恢复方式和可验证状态。
- [ ] 增加多选管理、隐藏项恢复、配置目录/WSL 实例和未安装状态的细分展示。
- [ ] 补齐前端行为测试和 Rust 模式状态测试；通过 GitHub Actions CI 与桌面构建工作流验收。开发机不安装工具链、不运行 typecheck/测试/编译。

## 实现边界

这次没有直接复制 Magpie 的 Go Agent 引擎。该引擎和 Magpie 自身的 provider、gateway、设置文件及状态存储互相依赖；直接在 ColaSwitch 旁启动它会形成第二份 provider/Agent 状态，并可能与 Rust 配置写入器争写客户端文件。当前页面先复用现有 Rust 接口。后续若要接入 Go，需要先定义单一状态源、读写责任、Tauri 与 Go 进程协议，以及 Windows/macOS/Linux 的 Actions 打包方式。

Magpie 源码可按 MIT 条款复制和修改；若后续搬运源码文件或实质代码段，应在仓库保留作者与许可证声明，并记录来源文件和 commit。

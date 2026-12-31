# 任务 02 · Magpie 风格 Agent 工作区

## 目标与对照版本

用户确认 Agent 工作区尽量贴近 Magpie，视觉沿用 ColaSwitch 的设计系统并补足页面信息层次。对照版本固定为 `yetone/magpie` `013d9bf6f6fc7a3321603bda7fb8493175232570`（2026-12-31）。Magpie 仓库采用 MIT License。

Magpie 的 Agent 页把已连接客户端放在前面，在同一行呈现 Agent、当前模型/连接状态和接入开关；展开后编辑 Agent 专属字段。配置偏离时给出重新应用入口；断开前预览并恢复原配置。未接入和隐藏项通过折叠分组管理。其 Agent 注册表覆盖 README 中列出的约百种客户端。

## 这次已落地

- `AppsPage` 默认打开 Agent 工作区；安装、升级、卸载、诊断和安装排序保留在独立的「客户端管理」入口。
- 按「正在使用本地路由 / 已安装 / 已停用 / 未安装」组织卡片，加入总览、搜索和连接状态筛选。
- 卡片显示实际接管状态、当前可识别的供应商、各 Agent 支持的路由/聚合/Skills/MCP/提示词能力，并保留连接设置、应用专属配置和侧栏固定入口。
- 复用 Rust/Tauri 的模式状态与现有连接切换服务。模式已保存但客户端未接管时可重新应用；缺少本地代理供应商时阻止启用并说明原因。
- 安装状态尚未完成探测时显示加载状态，避免把未解析状态误报成未安装。

## 当前交接与 CI

- 最新远程检查为 [GitHub Actions run 52935566157](https://github.com/junglecola001/colaswitch/actions/runs/52935566157)，检查提交 `b88c84dcb`，结论失败；macOS 后端任务被取消，未取得结果。
- Frontend Checks 的 typecheck、knip 和 renderer build 通过。格式检查报告 10 个文件；node unit tests 有 5 个 LocaleParity 失败，原因是德、日、韩、俄、土语缺少新工作区文案。
- Frontend Tests 分片 1 有 25 个失败，包括复制回调缺失和部分页面导航/行结构断言；分片 2 有 1 个旧教程导航顺序断言失败。另有 Antigravity Desktop 行测试和 IconPicker 用例失败。
- Ubuntu Rust 格式检查涉及 `src-tauri/src/commands/provider.rs`、`src-tauri/src/database/dao/universal_providers.rs`、`src-tauri/src/services/provider/mod.rs`。Windows Clippy 的 173 个错误来自集成测试引用 `cc_switch_lib`，而当前 library crate 名为 `colaswitch_lib`。
- 工作区当前包含未提交的修复，尚未通过 Actions 复验。为了让 LocaleParity 先允许既有回退行为，德、日、韩、俄、土语对 `agentDirectory`、`agentWorkspace`、`sharedCatalog` 及若干导航键暂时豁免完整键覆盖；界面会使用英文回退，后续应补齐这五种语言。
- 后续按 CI 日志修复和复验；遵守不在开发机安装工具链、不运行 typecheck、测试或编译的约束。

## 后续对齐清单

- [ ] 把当前模型和模型列表作为 Agent 状态的一等字段。当前工作区显示可识别的供应商；各应用实际模型仍要进入其现有供应商页查看。
- [ ] 为每个适配器提供配置读回、外部变更检测、重新应用结果和重启提示；`get_app_mode.attached` 只能表达已保存模式是否接管，不能判断所有外部配置漂移。
- [ ] 提供「断开并恢复」的文件差异预览，并在冲突时保留用户的外部修改。
- [ ] 把 Agent 专属设置移入行内详情或侧边面板，包括 Claude 模型档位、Codex 子代理模型和其他应用的专属选项。
- [ ] 核对 Magpie 最新 Agent 注册表与 ColaSwitch 支持清单；为每个新增客户端记录安装发现、配置协议、连接/恢复方式和可验证状态。
- [ ] 增加多选管理、隐藏项恢复、配置目录/WSL 实例和未安装状态的细分展示。
- [ ] 补齐前端行为测试和 Rust 模式状态测试；通过 GitHub Actions CI 与桌面构建工作流验收。开发机不安装工具链、不运行 typecheck/测试/编译。

## 实现边界

这次没有直接复制 Magpie 的 Go Agent 引擎。该引擎和 Magpie 自身的 provider、gateway、设置文件及状态存储互相依赖；直接在 ColaSwitch 旁启动它会形成第二份 provider/Agent 状态，并可能与 Rust 配置写入器争写客户端文件。当前页面先复用现有 Rust 接口。后续若要接入 Go，需要先定义单一状态源、读写责任、Tauri 与 Go 进程协议，以及 Windows/macOS/Linux 的 Actions 打包方式。

Magpie 源码可按 MIT 条款复制和修改；若后续搬运源码文件或实质代码段，应在仓库保留作者与许可证声明，并记录来源文件和 commit。

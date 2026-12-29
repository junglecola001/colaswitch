# 任务 00 · ColaSwitch 基线

## 目标

以 CCS 上游提交 `82c99086785510d6e2eb9800a7b1908b73dac3a2` 建立 ColaSwitch 的第一份开发基线。保留现有 CCS 的配置目录、数据库格式和 `ccswitch://` 深链接，以便后续二开继续读取已有用户数据。

## 已完成

- 已创建 `colaswitch-dev` 分支，基于上游提交 `82c9908`。
- 已将包、Rust crate、Tauri 窗口和静态页面名称改为 ColaSwitch。
- 已保留 `.cc-switch` 配置目录、`CC_SWITCH_*` 环境变量和 `ccswitch://` 协议，并额外注册 `colaswitch://`。
- 已添加 GitHub Actions 编译工作流。最近一次完整启动的运行中 Linux 与 Windows 编译和产物上传成功，macOS 任务被取消。用户要求保留 GitHub Actions 编译能力。
- 已登记两份 Agent 清单。完整 CCS 20 项和 Magpie 103 项清单继续以 [plan.md](../../plan.md) 第 3 节为单一排期来源。
- README 已调整为中文项目介绍并使用 CCS 上游界面图作为占位。后续工作入口见根目录的 [HANDOFF.md](../../HANDOFF.md)。

## 验收

- [ ] 由 GitHub Actions 验证三平台编译并上传产物。Linux 与 Windows 曾通过，macOS 需在新运行中复验。
- [ ] 收集 CCS 原界面截图和旧配置样本，作为后续侧栏与共享供应商改动的对照。

本任务不在开发机执行项目编译。编译由 GitHub Actions 完成。

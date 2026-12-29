# 任务 00 · ColaSwitch 基线

## 目标

以 CCS 上游提交 `82c99086785510d6e2eb9800a7b1908b73dac3a2` 建立 ColaSwitch 的第一份开发基线。保留现有 CCS 的配置目录、数据库格式和 `ccswitch://` 深链接，以便后续二开继续读取已有用户数据。

## 已完成

- 已创建 `colaswitch-dev` 分支，基于上游提交 `82c9908`。
- 已将包、Rust crate、Tauri 窗口和静态页面名称改为 ColaSwitch。
- 已保留 `.cc-switch` 配置目录、`CC_SWITCH_*` 环境变量和 `ccswitch://` 协议，并额外注册 `colaswitch://`。
- 已添加 `.github/workflows/colaswitch-build.yml`。推送到 `main` 或 `colaswitch-dev`，以及手动运行时，GitHub Actions 会在 Ubuntu、Windows 和 macOS 上安装依赖并编译 ColaSwitch，随后上传未打包的编译产物。
- 已由 GitHub Actions 验证 Linux 和 Windows 编译及产物上传。macOS 任务在最近一次运行中被取消，仍需复验。
- 已登记两份 Agent 清单。完整 CCS 20 项和 Magpie 103 项清单继续以 [plan.md](../../plan.md) 第 3 节为单一排期来源。
- README 已调整为 ColaSwitch 项目说明，后续工作入口见 [下一位 agent 交接文档](../handoff/next-agent.md)。

## 验收

- [ ] GitHub Actions 三个平台编译成功并上传产物。Linux 与 Windows 已通过，macOS 待复验。
- [ ] 在 GitHub Actions 中加入并运行前端类型检查、单元测试和 Rust 测试。
- [ ] 收集 CCS 原界面截图和旧配置样本，作为后续侧栏与共享供应商改动的对照。

本任务不在开发机执行项目编译。编译与测试由 GitHub Actions 完成。

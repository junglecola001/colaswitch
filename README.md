<div align="center">

# ColaSwitch

### 一个桌面应用，管理 AI 编程 Agent、供应商与开发资源

**集中管理 Claude Code、Codex、Gemini CLI 等工具的模型供应商，并管理 MCP、Skills 和提示词。**

[![Platform](https://img.shields.io/badge/platform-Windows%20%7C%20macOS%20%7C%20Linux-lightgrey.svg)](https://github.com/junglecola001/colaswitch/releases)
[![Built with Tauri](https://img.shields.io/badge/built%20with-Tauri%202-orange.svg)](https://tauri.app/)
[![License](https://img.shields.io/github/license/junglecola001/colaswitch)](LICENSE)
[![GitHub Actions](https://github.com/junglecola001/colaswitch/actions/workflows/colaswitch-build.yml/badge.svg)](https://github.com/junglecola001/colaswitch/actions/workflows/colaswitch-build.yml)

[开发计划](plan.md) · [交接文档](HANDOFF.md) · [上游 CC Switch](https://github.com/farion1231/cc-switch)

</div>

## 功能

- 管理多个模型供应商，并为支持的 Agent 切换当前配置。
- 通过本地代理使用现有网关、路由和请求记录能力。
- 管理 MCP 服务、Skills 和提示词等开发资源。
- 从桌面应用和系统托盘访问常用配置。
- 支持 Windows、macOS 和 Linux。

ColaSwitch 基于 [CC Switch](https://github.com/farion1231/cc-switch) 现有代码继续开发。共享供应商、扩展 Agent 接入、实时路由、可逆脱敏和路由组等新增能力按[开发计划](plan.md)分批实现。

## 界面预览

以下截图来自 CCS 上游，用作 ColaSwitch 界面图占位。后续将替换为 ColaSwitch 实际截图。

### 主界面

![CC Switch 主界面占位图](assets/screenshots/main-zh.png)

### 添加供应商

![CC Switch 添加供应商占位图](assets/screenshots/add-zh.png)

### 应用管理

![CC Switch 应用管理占位图](assets/release-notes/v4.0.0/apps-zh.png)

## 支持的 Agent

CCS 基线包含以下应用的集成。不同应用的可配置方式和平台支持各有差异。

Claude Code、Claude Desktop、Codex、Gemini CLI、Grok Build、OpenCode、OpenClaw、Hermes、Pi、MiniMax Code、Kimi Code、DeepSeek Harness、Antigravity、Oh My Pi、GitHub Copilot CLI、WorkBuddy、CodeBuddy CLI、ZCode、Qoder CLI、Step Code。

更完整的 CCS 与 Magpie 客户端清单和逐项验收要求见[开发计划第 3 节](plan.md)。

## 获取与构建

推送到 `main` 或 `colaswitch-dev` 后，GitHub Actions 会分别运行 CI 检查和 ColaSwitch Build。CI 执行适用的类型检查与测试，Build 在 Ubuntu、Windows 和 macOS 编译并上传 Actions artifact。也可以在 [ColaSwitch Build](https://github.com/junglecola001/colaswitch/actions/workflows/colaswitch-build.yml) 页面手动运行构建。

项目基于 Tauri、React、TypeScript 和 Rust。

## 数据兼容

ColaSwitch 沿用 CCS 的 `.cc-switch` 本地数据目录和 `ccswitch://` 深链接，并新增 `colaswitch://` 协议。

## 开发计划

ColaSwitch 以 CCS 既有实现为基础，按批次扩展导航、Agent 适配、共享供应商、网关与授权、实时路由、可逆脱敏、路由组和资源管理。详细方案与验收标准见 [plan.md](plan.md)。

## 上游与许可证

本项目基于 [CC Switch](https://github.com/farion1231/cc-switch) 二次开发，起始提交为 [`82c99086785510d6e2eb9800a7b1908b73dac3a2`](https://github.com/farion1231/cc-switch/tree/82c99086785510d6e2eb9800a7b1908b73dac3a2)。

项目遵循上游 MIT 许可证和版权声明，详见 [LICENSE](LICENSE)。

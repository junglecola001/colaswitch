<div align="center">

# ColaSwitch

### Manage AI coding agents, providers, MCP servers, skills, and prompts from one desktop app

**Switch provider configurations in one place and keep your agent setup organized across Claude Code, Codex, Gemini CLI, and more.**

[![Build](https://github.com/junglecola001/colaswitch/actions/workflows/colaswitch-build.yml/badge.svg)](https://github.com/junglecola001/colaswitch/actions/workflows/colaswitch-build.yml)
[![Platform](https://img.shields.io/badge/platform-Windows%20%7C%20macOS%20%7C%20Linux-lightgrey.svg)](https://github.com/junglecola001/colaswitch/actions/workflows/colaswitch-build.yml)
[![Built with Tauri](https://img.shields.io/badge/built%20with-Tauri%202-orange.svg)](https://tauri.app/)
[![License](https://img.shields.io/github/license/junglecola001/colaswitch)](LICENSE)

**[Features](#features) · [Supported agents](#supported-agents) · [Download](#download) · [Development plan](#development-plan) · [Upstream](#upstream) · [License](#license)**

</div>

## Features

- **Provider management** — Save provider configurations and switch the active provider for supported agents.
- **Local gateway** — Route compatible agent requests through a local proxy and use the provider and routing features already available in the CCS foundation.
- **MCP, skills, and prompts** — Manage supported resources alongside agent configurations.
- **Usage and request history** — Review recorded usage and request details from the desktop app.
- **Desktop integration** — Use the native Windows, macOS, and Linux app with tray access and deep links.

ColaSwitch is built from the existing [CC Switch](https://github.com/farion1231/cc-switch) application. The shared-provider workflow, expanded agent adapters, live routing view, reversible redaction, routing groups, and other planned additions are described in the [development plan](plan.md) and are delivered in separate batches.

## Supported agents

The CCS baseline includes the following agent integrations. Availability and configuration options vary by platform and by the agent's own configuration model.

Claude Code · Claude Desktop · Codex · Gemini CLI · Grok Build · OpenCode · OpenClaw · Hermes · Pi · MiniMax Code · Kimi Code · DeepSeek Harness · Antigravity · Oh My Pi · GitHub Copilot CLI · WorkBuddy · CodeBuddy CLI · ZCode · Qoder CLI · Step Code

The planned compatibility matrix includes additional clients and variants. See [plan.md](plan.md) for the full lists and verification criteria.

## Download

Open [GitHub Actions](https://github.com/junglecola001/colaswitch/actions/workflows/colaswitch-build.yml), choose a successful **ColaSwitch Build** run, and download the artifact for your operating system. Each artifact contains the compiled application binary.

## Development plan

ColaSwitch is developed from the CCS codebase and follows the staged plan in [plan.md](plan.md). The first work batches establish the navigation and agent-adapter foundations before introducing shared providers and gateway capabilities.

## Upstream

ColaSwitch is a fork of [CC Switch](https://github.com/farion1231/cc-switch), using upstream commit [`82c99086785510d6e2eb9800a7b1908b73dac3a2`](https://github.com/farion1231/cc-switch/tree/82c99086785510d6e2eb9800a7b1908b73dac3a2) as its starting point. The application retains the `.cc-switch` data directory and the `ccswitch://` deep-link scheme for compatibility with existing CCS data and links.

## License

ColaSwitch continues development under the upstream project's MIT license and copyright notices. See [LICENSE](LICENSE).

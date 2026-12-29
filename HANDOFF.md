# ColaSwitch 交接说明

## 仓库与当前状态

- GitHub 仓库：[junglecola001/colaswitch](https://github.com/junglecola001/colaswitch)，公开仓库。
- 默认分支：`main`。后续开发分支：`colaswitch-dev`。
- 当前基线来自 CCS 上游提交 `82c99086785510d6e2eb9800a7b1908b73dac3a2`，版本为 `4.0.64`。
- ColaSwitch 保留 `.cc-switch` 数据目录、`CC_SWITCH_*` 变量和 `ccswitch://` 协议，并新增 `colaswitch://`。接手时不要擅自迁移数据库、重命名本机数据路径或移除旧协议。
- 项目主体是完整的 CCS 既有代码。按用户要求在现有实现上二开，不要另起炉灶重写。

## 本阶段已有提交

- `27b1178` 建立 ColaSwitch 基线，更新产品元数据、README、任务记录和初始编译工作流。
- `49f6b27` 曾用于触发初始 GitHub Actions 编译。
- `b4cf148` 为 GitHub Actions 显式固定 Rust 1.95。
- `76f136c` 将不受账户支持的 `macos-14` runner 调整为 `macos-13`。
- `40c13d501` 完成 Agents 目录、统一供应商目录、共享供应商分配和批次 1 侧栏分组。
- `a163df8a2` 在 Agents 行接入现有本地代理接管开关。
- `969732505` 记录批次 1 计划状态。

后续提交可能将上述提交压入 `main`，动手前以 `git log --oneline --decorate -8` 和 `git status --short --branch` 核实实际状态。

## 从哪里开始

当前批次 1 的代码已经在 `colaswitch-dev` 完成。Agents 目录负责 Agent 搜索、筛选、固定、共享供应商分配和代理接管；供应商创建集中在「供应商」页面。后续从批次 1 的目标环境验收开始，再进入 [plan.md](plan.md) 的批次 2 · Agent 适配。沿用现有 CCS 设计系统、数据路径、旧协议和页面状态。

开始批次 1 前，完成以下基线检查：

1. 保存当前应用页、供应商卡片、添加供应商弹窗、用量页和设置页的展开/折叠与主题截图，作为后续比较依据。
2. 记录旧导航路径、默认应用选择、隐藏配置、快捷固定、页面重启恢复和托盘切换的现状。
3. 检查当前分支、远程和工作区，确保从 `colaswitch-dev` 的最新提交开始开发。
4. 共享供应商目录和首批 Agent 分配代码已交付；路由组、可逆脱敏和实时路由仍按计划后续批次各自交付。

## 验证与编译约定

用户要求本机不运行 typecheck、测试或编译任务。`.github/workflows/ci.yml` 在向 `main` 提 PR、推送 `main`、定时以及手动运行时执行适用的检查。开发功能时从 `colaswitch-dev` 向 `main` 提 PR，让 CI 验证改动。

`.github/workflows/colaswitch-build.yml` 仅通过 `workflow_dispatch` 手动启动，负责在 Ubuntu、Windows 和 macOS 编译并上传 Actions artifact。需要下载桌面二进制时再运行，平时开发提交不触发重复构建。
- 当前构建请求：将 `colaswitch-dev` 推送到 GitHub 后手动运行 `ColaSwitch Build`，用户从 Actions artifact 下载三平台调试二进制进行目标环境验收。

改动完成后检查 GitHub Actions 状态和日志，遇到失败应修复 workflow 或代码，再由 GitHub Actions 重跑。批次 1 的界面验收仍按 `plan.md` 覆盖展开、折叠、窄窗、深浅主题、键盘焦点、选中态、重启恢复、旧页面路径、应用切换和托盘入口。

## 维护边界

- 改动前阅读相邻实现和现有测试，优先复用现有导航状态与组件。
- 新页面路由标识要逐一核对深链、返回路径、持久化、托盘和搜索调用方。
- 不要清理或重命名 CCS 内部标识、测试变量和用户数据路径，除非任务明确要求并提供兼容迁移。
- 每个交付批次单独提交，更新对应任务记录和计划验收状态。
- 用户要求先做好 Git 提交，再继续后续工作。

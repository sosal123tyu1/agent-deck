# AgentDeck ⚡ 自主 AI 智能体实时控制台与遥测面板

<div align="center">

[![License: MIT](https://img.shields.io/badge/License-MIT-yellow.svg?style=for-the-badge)](https://opensource.org/licenses/MIT)
[![Build Status](https://img.shields.io/badge/Build-Passing-brightgreen?style=for-the-badge&logo=bun)](https://bun.sh)
[![Real-Time](https://img.shields.io/badge/Stream-250ms%20Zero--Latency-violet?style=for-the-badge)](#)
[![Theme](https://img.shields.io/badge/Design-Obsidian%20Dark-cyan?style=for-the-badge)](#)

**高性能实时控制台，用于监控自主 AI 编程智能体（Pi、Antigravity、Claude Code、Cursor、OpenCode）的思考过程与工具调用。**

[English](README.md) | [Русский](README_RU.md) | [中文](README_ZH.md)

</div>

---

## 🌟 核心特性

- **⚡ 250ms 零延迟实时流**：直接追踪 JSONL 会话文件，实时显示智能体思考过程 (`thinking`)、工具执行 (`bash`、`read`、`write`、`edit`) 以及用户应答。
- **🔍 真实系统进程扫描**：即时识别系统中正在运行的 CLI 智能体与 IDE 环境。
- **✨ 可读化活动转换**：将复杂的 JSON-RPC 参数自动转换为直观的操作卡片。
- **🎨 Obsidian 暗黑主题**：基于 Linear/Vercel 设计规范，具备聚光灯着色器与玻璃拟态效果。

---

## 🚀 快速开始

```bash
# 克隆仓库
git clone https://github.com/sosal123tyu1/agent-deck.git
cd agent-deck

# 使用 Bun 安装与启动
bun install
bun run start
```

在浏览器中打开 `http://localhost:3456`。

---

## 🧪 运行测试

```bash
bun test
```

---

## 📄 开源协议

MIT © [Ali Cent](https://github.com/sosal123tyu1)

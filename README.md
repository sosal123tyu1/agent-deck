# AgentDeck ⚡ Autonomous AI Agent Mission Control

<div align="center">

[![License: MIT](https://img.shields.io/badge/License-MIT-yellow.svg?style=for-the-badge)](https://opensource.org/licenses/MIT)
[![Build Status](https://img.shields.io/badge/build-passing-brightgreen?style=for-the-badge&logo=bun)](https://bun.sh)
[![Real-Time](https://img.shields.io/badge/Stream-250ms%20Zero--Latency-violet?style=for-the-badge)](#)
[![Theme](https://img.shields.io/badge/Design-Obsidian%20Dark-cyan?style=for-the-badge)](#)

**High-performance mission control and live telemetry dashboard for monitoring autonomous AI coding agents (Pi, Antigravity, Claude Code, Cursor, OpenCode).**

[English](README.md) | [Русский](README_RU.md) | [中文](README_ZH.md)

</div>

---

## 🌟 Key Features

- **⚡ 250ms Live Session Streaming**: Direct JSONL tailing of autonomous agent thoughts (`thinking`), tool calls (`bash`, `read`, `write`, `edit`), and responses.
- **🔍 Active Process Scanner**: Real-time OS discovery detecting running agent CLI engines and IDE sessions.
- **✨ Human-Readable Activity Translator**: Instant transformation of complex JSON-RPC payloads into clear, human-understandable cards (Russian & English).
- **🎨 Obsidian Dark UI**: Designed according to modern Linear/Vercel design principles with spotlight shaders and glassmorphism.

---

## 🚀 Quickstart

```bash
# Clone the repository
git clone https://github.com/sosal123tyu1/agent-deck.git
cd agent-deck

# Install & Run with Bun
bun install
bun run start
```

Navigate to `http://localhost:3456` in your browser.

---

## 🧪 Testing

```bash
bun test
```

---

## 📄 License

MIT © [Ali Cent](https://github.com/sosal123tyu1)

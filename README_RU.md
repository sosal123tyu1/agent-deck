# AgentDeck ⚡ Центр мониторинга и телеметрии автономных AI-агентов

<div align="center">

[![License: MIT](https://img.shields.io/badge/Лицензия-MIT-yellow.svg?style=for-the-badge)](https://opensource.org/licenses/MIT)
[![Build Status](https://img.shields.io/badge/Сборка-успешно-brightgreen?style=for-the-badge&logo=bun)](https://bun.sh)
[![Real-Time](https://img.shields.io/badge/Стрим-250ms%20Zero--Latency-violet?style=for-the-badge)](#)
[![Theme](https://img.shields.io/badge/Дизайн-Obsidian%20Dark-cyan?style=for-the-badge)](#)

**Высокопроизводительная панель управления и телеметрии для отслеживания действий автономных AI-агентов кодинга (Pi, Antigravity, Claude Code, Cursor, OpenCode).**

[English](README.md) | [Русский](README_RU.md) | [中文](README_ZH.md)

</div>

---

## 🌟 Ключевые возможности

- **⚡ Живой стрим сессий (250 мс)**: Прямое чтение файлов сессий JSONL: ход мыслей агента (`thinking`), вызовы инструментов (`bash`, `read`, `write`, `edit`) и ответы пользователю.
- **🔍 Точный сканер процессов**: Автоматическое обнаружение запущенных CLI-агентов и сред разработки в реальном времени.
- **✨ Понятный перевод действий (Human Mode)**: Мгновенное преобразование технического JSON-RPC в наглядные карточки действий на понятном языке.
- **🎨 Дизайн Obsidian Dark**: Современный стеклянный интерфейс в стиле Linear и Vercel с неоновыми акцентами и эффектом прожектора.

---

## 🚀 Быстрый запуск

```bash
# Клонирование репозитория
git clone https://github.com/sosal123tyu1/agent-deck.git
cd agent-deck

# Установка и запуск через Bun
bun install
bun run start
```

Откройте `http://localhost:3456` в вашем браузере.

---

## 🧪 Тестирование

```bash
bun test
```

---

## 📄 Лицензия

MIT © [Ali Cent](https://github.com/sosal123tyu1)

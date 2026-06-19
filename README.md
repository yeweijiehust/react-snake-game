# Snake Game

A classic Snake game built with **React**, **Vite**, and **TypeScript**.

## Features

- **Canvas rendering** — Smooth 60fps game rendering
- **rAF game loop** — `requestAnimationFrame` with time accumulator for consistent timing
- **Progressive difficulty** — Speed increases every 5 foods eaten
- **Keyboard controls** — Arrow keys + WASD
- **i18n support** — English / 中文, auto-detects browser language
- **Game history** — Last 20 records stored in localStorage
- **Unit tests** — 45+ tests covering game logic and storage

## Getting Started

```bash
npm install
npm run dev
```

## Commands

| Command | Description |
|---------|-------------|
| `npm run dev` | Start development server |
| `npm run build` | TypeScript check + production build |
| `npm test` | Run unit tests |
| `npm run test:watch` | Run tests in watch mode |
| `npm run lint` | ESLint check |
| `npm run preview` | Preview production build |

## How to Play

| Action | Control |
|--------|---------|
| Start game | Press SPACE |
| Move up | `↑` / `W` |
| Move down | `↓` / `S` |
| Move left | `←` / `A` |
| Move right | `→` / `D` |
| Restart | Press SPACE / ENTER, or click "Play Again" |

Eat the red food to grow and score. The game gets faster every 5 points.
Don't hit the walls or your own tail!

## Tech Stack

- **React** 19 — UI framework
- **Vite** 8 — Build tool
- **TypeScript** 6 — Type safety
- **Vitest** 4 — Unit testing
- **Canvas API** — Game rendering

## Project Structure

```
src/
├── game/
│   ├── types.ts          # Type definitions
│   ├── constants.ts      # Game constants (grid, speed, colors)
│   ├── engine.ts         # Pure game logic
│   ├── engine.test.ts    # Unit tests for game logic
│   ├── storage.ts        # localStorage helpers
│   └── storage.test.ts   # Unit tests for storage
├── components/
│   ├── Game.tsx          # Main game component
│   └── HistoryModal.tsx  # Game history dialog
├── hooks/
│   ├── useGameLoop.ts    # rAF + time accumulator hook
│   └── useLocale.tsx     # i18n context & language toggle
├── locales/
│   ├── types.ts          # Translation key types
│   ├── en.ts             # English dictionary
│   └── zh.ts             # Chinese dictionary
├── App.tsx               # Root component
├── App.css               # Styles
└── main.tsx              # Entry point
```

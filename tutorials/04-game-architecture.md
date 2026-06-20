# Tutorial 04: Game Architecture & File Organization

**Goal**: Understand how the Snake Game project is structured and why.

## Prerequisites

- Basic understanding of **modular programming**: splitting code into separate files (modules) by responsibility
- Familiarity with the **import/export** syntax: `export function foo()` and `import { foo } from './module'`

## Learning Goals

- Understand the separation of concerns in this project
- Trace the data flow from keyboard input to canvas pixels
- Know where to find each piece of functionality

---

## 1. The Big Picture

A game has three concerns that need to work together:

1. **Game Logic** — Rules: movement, collision, scoring (pure data transformations)
2. **Rendering** — Drawing the current state on screen (Canvas API)
3. **Input** — Keyboard events → game actions

React adds a fourth concern:

4. **UI Framework** — State management, component lifecycle, DOM updates

The key architectural decision in this project is: **game logic is completely separated from React**. The `engine.ts` file doesn't import React, doesn't know about DOM, and has no side effects. It's just pure functions that take data in and return data out.

## 2. Project Structure

```
src/
├── game/
│   ├── types.ts          ← Type definitions (shared across all modules)
│   ├── constants.ts      ← Game constants (grid size, speed, colors)
│   ├── engine.ts         ← Pure game logic (movement, collision)
│   ├── storage.ts        ← localStorage persistence
│   ├── engine.test.ts    ← Unit tests for engine
│   └── storage.test.ts   ← Unit tests for storage
├── components/
│   ├── Game.tsx          ← Main game component (orchestrates everything)
│   └── HistoryModal.tsx  ← Game history dialog
├── hooks/
│   ├── useGameLoop.ts    ← requestAnimationFrame custom hook
│   └── useLocale.tsx     ← i18n context hook
├── locales/
│   ├── types.ts          ← Translation key types
│   ├── en.ts             ← English dictionary
│   └── zh.ts             ← Chinese dictionary
├── App.tsx               ← Root component (wraps Game in LocaleProvider)
├── App.css               ← Styles
├── index.css             ← Global CSS reset (minimal)
└── main.tsx              ← Entry point (renders App into DOM)
```

### The `game/` Directory — Pure Logic

Files in `game/` have **zero React imports**. They work with plain TypeScript types:

```typescript
// engine.ts — No React imports!
import type { Direction, Position } from './types';
import { GRID_COLS, GRID_ROWS /* ... */ } from './constants';

export function moveSnake(snake: Position[], direction: Direction): Position[] {
  // Pure function: takes snake array + direction, returns new snake array
}
```

This means:
- Engine logic can be **tested without React** (Tutorial 10)
- Engine logic could be reused with a different UI framework
- Engine logic is easier to reason about — no hidden state or side effects

### The `components/` Directory — React Rendering

Components import from `game/` to get data, and from `hooks/` for behavior:

```typescript
// Game.tsx imports from:
import type { Direction, GameStatus, Position } from '../game/types';
import { createInitialSnake, moveSnake /* ... */ } from '../game/engine';
import { useGameLoop } from '../hooks/useGameLoop';
```

Components are the **orchestration layer** — they wire together game logic, rendering, and user input.

### The `hooks/` Directory — Reusable React Logic

Custom hooks extract patterns that would otherwise be duplicated:

- `useGameLoop` — encapsulates the rAF + accumulator pattern
- `useLocale` — encapsulates the i18n context access

### The `locales/` Directory — Translation Data

Translation dictionaries are pure data files, not components. They're separate from the hook that reads them.

## 3. Data Flow

Here's how a single game tick flows through the architecture:

```
1. Keyboard Event  ──→  Game.tsx (keydown handler)
                              │
                              ├── Updates nextDirectionRef
                              │
2. rAF fires       ──→  useGameLoop (loop function)
                              │
3. Calls onTick    ──→  Game.tsx (onTick callback)
                              │
                              ├── Reads directionRef, snakeRef, foodRef
                              ├── Calls engine.ts functions:
                              │     ├── isOppositeDirection(dir, nextDir)
                              │     ├── moveSnake() or growSnake()
                              │     ├── checkWallCollision()
                              │     ├── checkSelfCollision()
                              │     ├── generateFood()
                              │     └── getTickInterval()
                              │
                              ├── Updates refs & state
                              │     ├── snakeRef.current = newSnake
                              │     ├── foodRef.current = newFood
                              │     └── setScore(prev + 1)
                              │
4. Calls draw      ──→  Game.tsx (draw function)
                              │
                              ├── Reads refs (snake, food, direction)
                              └── Paints to Canvas (2D context)
```

Key insight: **engine functions are called, but they don't render**. They just compute new data. The `draw` function handles all rendering by reading the computed data from refs.

## 4. Why This Architecture?

### Testability

Pure functions in `engine.ts` can be tested without any DOM:

```typescript
// engine.test.ts
import { test } from 'vitest';
import { checkWallCollision } from './engine';

test('detects left wall', () => {
  expect(checkWallCollision({ x: -1, y: 5 })).toBe(true);
});
```

### Maintainability

Each file has a single responsibility:

| File | Responsibility | If you need to change... |
|------|---------------|-------------------------|
| `engine.ts` | Game rules | How fast the snake moves? Edit here. |
| `Game.tsx` | Orchestration | Add a pause feature? Edit here. |
| `HistoryModal.tsx` | History UI | Change the table layout? Edit here. |
| `locales/en.ts` | English text | Fix a typo? Edit here. |

### Performance

By keeping game state in refs (not state), the game loop runs at 60fps without triggering React re-renders. Only UI updates (score display, overlay visibility) use `useState`.

## Key Takeaways

- **Engine is pure** — no React, no DOM, no side effects
- **Components orchestrate** — they call engine functions and manage React integration
- **Hooks encapsulate patterns** — reusable logic extracted from components
- **Data flows one way**: Input → Engine → Render

## Next Up

[Tutorial 05: Writing a Pure Game Engine](./05-pure-game-engine.md) — Let's write the actual game logic functions.

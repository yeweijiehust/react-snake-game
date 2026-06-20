# Tutorial 10: Unit Testing with Vitest

**Goal**: Write automated unit tests for the game engine and storage modules.

## Prerequisites

- **Testing concepts**: a test runner executes test functions and reports pass/fail
- **Assertions**: a statement like `expect(x).toBe(5)` that throws if the condition is false
- **Mocks**: fake versions of real objects used to isolate the code under test

### Why Test Pure Functions?

Pure functions (same input → same output, no side effects) are the easiest things to test. They require no setup, no mocks, and no browser environment. If `moveSnake` is given a specific snake and direction, the result is completely deterministic — we just check it.

## Learning Goals

- Set up Vitest alongside Vite
- Write `describe`/`it`/`expect` tests for pure functions
- Use `it.each` for parameterized tests
- Mock browser APIs with `vi.stubGlobal`
- Test error-handling paths

---

## 1. Setting Up Vitest

Vitest is designed to work seamlessly with Vite's configuration. Install it:

```bash
npm install -D vitest
```

Then add the test config to `vite.config.ts`:

```typescript
/// <reference types="vitest/config" />
import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'

export default defineConfig({
  plugins: [react()],
  test: {
    include: ['src/**/*.test.ts'],  // File pattern for test files
  },
})
```

And add test scripts to `package.json`:

```json
{
  "scripts": {
    "test": "vitest run",
    "test:watch": "vitest"
  }
}
```

| Command | Description |
|---------|-------------|
| `vitest run` | Run all tests once (CI mode) |
| `vitest` | Run tests in watch mode (re-runs on file changes) |

## 2. Anatomy of a Test File

```typescript
import { describe, it, expect } from 'vitest';

describe('checkWallCollision', () => {
  it('detects left wall', () => {
    expect(checkWallCollision({ x: -1, y: 5 })).toBe(true);
  });

  it('detects right wall', () => {
    expect(checkWallCollision({ x: GRID_COLS, y: 5 })).toBe(true);
  });
});
```

| Component | Purpose |
|-----------|---------|
| `describe('name', () => {})` | Groups related tests together. Creates a named section in the output. |
| `it('description', () => {})` | A single test case. The description should say what behavior we're verifying. |
| `expect(value).toBe(expected)` | An assertion. If `value !== expected`, the test fails. |

## 3. Testing the Game Engine

### Basic Assertions

```typescript
describe('createInitialSnake', () => {
  it('creates snake of correct length', () => {
    const snake = createInitialSnake();
    expect(snake).toHaveLength(INITIAL_SNAKE_LENGTH); // 3
  });

  it('starts from center heading right', () => {
    const snake = createInitialSnake();
    const centerY = Math.floor(GRID_ROWS / 2);  // 10
    const centerX = Math.floor(GRID_COLS / 2);  // 10
    expect(snake[0]).toEqual({ x: centerX, y: centerY });
    expect(snake[1]).toEqual({ x: centerX - 1, y: centerY });
    expect(snake[2]).toEqual({ x: centerX - 2, y: centerY });
  });
});
```

`toHaveLength(3)` checks array length. `toEqual({ x: 10, y: 10 })` checks deep equality — all properties match.

### Testing Movement

```typescript
describe('moveSnake', () => {
  const snake: Position[] = [
    { x: 5, y: 5 },  // head
    { x: 4, y: 5 },
    { x: 3, y: 5 },  // tail
  ];

  it('moves RIGHT', () => {
    const result = moveSnake(snake, 'RIGHT');
    expect(result).toHaveLength(3);            // Same length
    expect(result[0]).toEqual({ x: 6, y: 5 }); // Head moved right
    expect(result[1]).toEqual({ x: 5, y: 5 }); // Old head is now body
    expect(result[2]).toEqual({ x: 4, y: 5 }); // Tail removed
  });

  it('does not mutate original snake', () => {
    const original = snake.map((s) => ({ ...s }));
    moveSnake(snake, 'RIGHT');
    expect(snake).toEqual(original);  // Original unchanged
  });
});
```

The **immutability test** is important: it verifies our function doesn't mutate the input array. We deep-clone the original, call the function, then compare.

### Parameterized Tests with `it.each`

```typescript
describe('isOppositeDirection', () => {
  const pairs: [Direction, Direction][] = [
    ['UP', 'DOWN'],
    ['DOWN', 'UP'],
    ['LEFT', 'RIGHT'],
    ['RIGHT', 'LEFT'],
  ];

  it.each(pairs)('returns true for %s -> %s', (a, b) => {
    expect(isOppositeDirection(a, b)).toBe(true);
  });
});
```

`it.each(pairs)` runs the same test body for each pair. The `%s` placeholders in the description are replaced with the actual values, producing output like:

```
✓ returns true for UP -> DOWN
✓ returns true for DOWN -> UP
✓ returns true for LEFT -> RIGHT
✓ returns true for RIGHT -> LEFT
```

This is much cleaner than writing four separate `it` blocks.

### Testing Random Behavior

```typescript
describe('generateFood', () => {
  it('returns position not occupied by snake', () => {
    const snake = [/* ... */];
    const food = generateFood(snake);
    const isOnSnake = snake.some((s) => s.x === food.x && s.y === food.y);
    expect(isOnSnake).toBe(false);
  });

  it('returns position within grid bounds', () => {
    const snake = createInitialSnake();
    for (let i = 0; i < 50; i++) {  // Run 50 times to be confident
      const food = generateFood(snake);
      expect(food.x).toBeGreaterThanOrEqual(0);
      expect(food.x).toBeLessThan(GRID_COLS);
      expect(food.y).toBeGreaterThanOrEqual(0);
      expect(food.y).toBeLessThan(GRID_ROWS);
    }
  });
});
```

Because `generateFood` uses `Math.random()`, we can't predict its exact output. Instead, we test **properties** (invariants) that must always hold true regardless of random choices.

## 4. Mocking localStorage

LocalStorage isn't available in Vitest's default Node.js environment. We need to mock it:

```typescript
import { describe, it, expect, beforeEach, vi } from 'vitest';
import { getHistory, saveRecord } from './storage';

beforeEach(() => {
  const store: Record<string, string> = {};
  const mock: Storage = {
    getItem: (key: string) => store[key] ?? null,
    setItem: (key: string, value: string) => { store[key] = value; },
    removeItem: (key: string) => { delete store[key]; },
    clear: () => { for (const k in store) delete store[k]; },
    get length() { return Object.keys(store).length; },
    key: (index: number) => Object.keys(store)[index] ?? null,
  };
  vi.stubGlobal('localStorage', mock);
});
```

What's happening:

- `beforeEach` runs before every test, giving each test a fresh, empty store
- We create a plain object `store` to hold the data
- `vi.stubGlobal('localStorage', mock)` replaces the global `localStorage` object with our mock
- The mock implements the `Storage` interface with minimal functionality needed by our code

### The 20-Record Cap Test

```typescript
it('caps at 20 records', () => {
  for (let i = 0; i < 25; i++) {
    saveRecord(i);
  }
  const history = getHistory();
  expect(history).toHaveLength(20);      // Capped
  expect(history[0].score).toBe(24);     // Most recent
  expect(history[19].score).toBe(5);     // Oldest kept
});
```

We save 25 records (exceeding the 20 cap), then verify:
- Only 20 records exist
- The most recent (`score: 24`) is first
- The 20th record (`score: 5`) is last — records 0-4 were dropped

## 5. Running the Tests

```bash
npm test
```

Output:

```
 ✓ src/game/engine.test.ts (40 tests)
 ✓ src/game/storage.test.ts (5 tests)

 Test Files  2 passed (2)
      Tests  45 passed (45)
```

## Key Takeaways

| Concept | Implementation |
|---------|---------------|
| Test structure | `describe(name, fn)` groups tests; `it(desc, fn)` defines one test |
| Assertions | `expect(value).toBe()`, `toEqual()`, `toHaveLength()`, `toBeGreaterThanOrEqual()` |
| Parameterized tests | `it.each(array)` runs the same body for multiple inputs |
| Random functions | Test invariants (properties that must always be true) |
| Browser API mocking | `vi.stubGlobal('localStorage', mock)` provides fake implementations |
| Clean state | `beforeEach` creates fresh mocks so tests don't interfere |

## Next Up

[Tutorial 11: Internationalization with React Context](./11-internationalization.md) — Adding English/Chinese language support.

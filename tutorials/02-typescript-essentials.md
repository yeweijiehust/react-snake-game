# Tutorial 02: TypeScript Essentials

**Goal**: Learn every TypeScript feature used in this Snake Game project.

## Prerequisites

This tutorial assumes you have:

- **Basic JavaScript knowledge**: variables (`let`, `const`), functions, arrays, objects
- **An understanding of types**: the idea that values have categories (number, string, boolean)

If you've never used a statically typed language before: TypeScript adds type annotations to JavaScript. Think of it as JavaScript with a safety net — the compiler checks your types before the code ever runs, catching whole categories of bugs.

## Learning Goals

- Understand and write union types, interfaces, and type aliases
- Know when to use `type` vs `interface`
- Use `import type` correctly with `verbatimModuleSyntax`
- Read and write basic generics

---

## 1. The Three Types in `types.ts`

Let's start with the actual type definitions from our project (`src/game/types.ts`):

```typescript
export type Direction = 'UP' | 'DOWN' | 'LEFT' | 'RIGHT';

export interface Position {
  x: number;
  y: number;
}

export type GameStatus = 'READY' | 'PLAYING' | 'GAME_OVER';
```

Each of these demonstrates a different TypeScript feature.

### Union Types (`Direction` and `GameStatus`)

A **union type** says "this value can be one of these specific options." The `|` symbol means "or."

```typescript
type Direction = 'UP' | 'DOWN' | 'LEFT' | 'RIGHT';
```

`Direction` can only be one of four string literals. If you try to assign `'DIAGONAL'`, TypeScript gives an error:

```typescript
const dir: Direction = 'DIAGONAL'; // Error: Type '"DIAGONAL"' is not assignable to type 'Direction'
```

This is far better than just using `string`, because it catches typos and invalid values at compile time.

**Why use union types?** They make impossible states unrepresentable. A direction variable can *only* hold valid directions — the compiler enforces this.

### The `type` Keyword

`type` creates a **type alias** — a name for any type. It can create:

- Union types (shown above)
- Primitive aliases: `type MyNumber = number`
- Object types: `type Point = { x: number; y: number }`
- Tuples: `type Pair = [number, number]`

### The `interface` Keyword

```typescript
interface Position {
  x: number;
  y: number;
}
```

`interface` specifically describes the **shape of an object**. It says: "any object with a `x: number` property and a `y: number` property is a `Position`."

**`type` vs `interface` — which to use?**

| Feature | `type` | `interface` |
|---------|--------|-------------|
| Can describe unions | ✅ | ❌ |
| Can be extended (inherited) | ❌ (uses intersections `&`) | ✅ (`extends`) |
| Can describe functions | ✅ | ✅ |
| Merged declarations | ❌ | ✅ (auto-merge same name) |

**Rule of thumb**: Use `interface` for object shapes (most of the time), use `type` for unions and primitives. But both work — consistency matters more than which one you pick.

### How `GameStatus` Works

```typescript
type GameStatus = 'READY' | 'PLAYING' | 'GAME_OVER';
```

This union type represents the three states of our game. It's used with React's `useState`:

```typescript
const [gameStatus, setGameStatus] = useState<GameStatus>('READY');
// TypeScript knows setGameStatus only accepts these three strings
setGameStatus('PLAYING');   // ✅ OK
setGameStatus('PAUSED');    // ❌ Error!
```

## 2. Arrays and Generics

`Position[]` means "an array of Position objects." This is equivalent to writing `Array<Position>`.

From `engine.ts`:

```typescript
export function createInitialSnake(): Position[] {
  const snake: Position[] = [];
  for (let i = 0; i < INITIAL_SNAKE_LENGTH; i++) {
    snake.push({ x: startX - i, y: startY });
  }
  return snake;
}
```

The `Position[]` return type tells callers: "this function gives you an array, and every element is guaranteed to have `x` and `y` number properties."

**Generics** (the `<Type>` syntax) let you write code that works with any type while preserving type safety. `Array<Position>` is a generic type — the same `Array` type works with any element type:

```typescript
const numbers: Array<number> = [1, 2, 3];
const positions: Array<Position> = [{ x: 0, y: 0 }];
```

## 3. Type-Only Imports (`import type`)

This is a TypeScript feature that becomes required when `verbatimModuleSyntax` is enabled in `tsconfig.app.json`.

Look at `src/game/engine.ts`:

```typescript
import type { Direction, Position } from './types';
import {
  GRID_COLS,
  GRID_ROWS,
  INITIAL_SNAKE_LENGTH,
  // ...
} from './constants';
```

Notice the difference:

| Import style | What it imports | After compilation |
|-------------|-----------------|-------------------|
| `import type { ... }` | **Types only** | **Completely removed** — not in the output |
| `import { ... }` | **Values** (constants, functions) | **Kept** in the output |

### Why Does This Matter?

With `verbatimModuleSyntax: true`, TypeScript preserves your imports as-written. If you write:

```typescript
import { Direction } from './types';
```

TypeScript sees `Direction` being imported, but since `Direction` is a type (it compiles away to nothing), the generated JavaScript would have:

```javascript
import {} from './types';  // Empty import — wasteful and could cause errors
```

Using `import type` tells TypeScript: "this import is for type-checking only, remove it completely." The generated JavaScript won't have any import from `./types` (unless you also import a runtime value from there).

### Multiple types from one import

```typescript
import type { Direction, GameStatus, Position } from '../game/types';
```

This imports three types and nothing else — no runtime overhead.

### Inline `type` with regular imports

You can also mix types and values in one import:

```typescript
import { useState, type ReactNode } from 'react';
```

Here, `useState` is a runtime value (a function), and `ReactNode` is a type. This is equivalent to:

```typescript
import { useState } from 'react';
import type { ReactNode } from 'react';
```

## 4. Function Signatures and Return Types

TypeScript functions declare both their parameter types and return type:

```typescript
export function moveSnake(snake: Position[], direction: Direction): Position[] {
```

- `snake: Position[]` — parameter is an array of Position
- `direction: Direction` — parameter is a Direction union
- `: Position[]` after the parentheses — the return type

TypeScript can often **infer** the return type. If you hover over `moveSnake` in your editor, TypeScript shows:

```
function moveSnake(snake: Position[], direction: Direction): Position[]
```

But sometimes inference isn't enough. `checkSelfCollision` explicitly declares its return type as `boolean`:

```typescript
export function checkSelfCollision(head: Position, body: Position[]): boolean {
  return body.some((seg) => seg.x === head.x && seg.y === head.y);
}
```

**When to write return types explicitly**: It's good practice for public API functions. The return type acts as documentation and catches mistakes where you accidentally return the wrong shape.

## 5. The `readonly` Modifier (Bonus)

Though not used in this project, you'll see this in many codebases:

```typescript
interface Config {
  readonly GRID_COLS: number;
}
```

`readonly` means the property can't be reassigned after creation. It's like `const` for object properties.

## Key Takeaways

- **Union types** (`'UP' | 'DOWN' | ...`) restrict values to specific options
- **`interface`** describes object shapes; **`type`** creates any type alias including unions
- **`import type`** is required with `verbatimModuleSyntax` — it removes type-only imports from the compiled output
- **Function return types** (`: Position[]`) can be inferred but should be explicit for clarity
- **Generics** (`Array<Position>`) let types work flexibly with any element type

## Next Up

[Tutorial 03: React Hooks in Practice](./03-react-hooks.md) — The four React hooks we use and how they work together.

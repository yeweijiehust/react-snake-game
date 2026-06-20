# Tutorial 05: Writing a Pure Game Engine

**Goal**: Implement the core game logic as pure functions in `engine.ts`.

## Prerequisites

This tutorial assumes you understand:

- **Pure functions**: functions that always return the same output for the same input and have no side effects (no network calls, no DOM changes, no state mutations)
- **Immutability**: not modifying existing data, but creating new copies instead
- **Array methods**: `slice()`, `map()`, `push()`, `some()`, `Math.floor()`, `Math.random()`

### Why Pure Functions?

Consider these two approaches:

```typescript
// ❌ Impure — mutates the input
function moveSnakeBad(snake: Position[], direction: Direction) {
  snake.pop();                    // Mutates the array
  snake.unshift({x: 5, y: 5});   // Mutates the array
  // Side effect! The caller's array changed without them knowing
}

// ✅ Pure — returns a new array
function moveSnake(snake: Position[], direction: Direction): Position[] {
  // Creates a new array every time
  return [newHead, ...snake.slice(0, -1)];
}
```

Pure functions are:
- **Predictable**: same inputs → same outputs
- **Testable**: no setup, no mocks
- **Safe**: don't accidentally break other code that's using the same data

## Learning Goals

- Implement snake movement and growth without mutation
- Write collision detection for walls and self
- Generate food on unoccupied cells
- Calculate progressive game speed
- Prevent illegal direction changes

---

## 1. The Constants

From `constants.ts`:

```typescript
export const GRID_COLS = 20;
export const GRID_ROWS = 20;
export const CELL_SIZE = 30;

export const INITIAL_SNAKE_LENGTH = 3;
export const INITIAL_TICK = 200;       // ms between moves
export const MIN_TICK = 80;            // fastest possible speed
export const TICK_DECREMENT = 10;      // ms faster per speedup
export const FOODS_PER_SPEEDUP = 5;    // every 5 foods = speedup
```

Our grid is 20×20, with each cell being 30×30 pixels. The snake starts at length 3. The game ticks (updates) every 200ms initially, getting 10ms faster every 5 foods, down to a minimum of 80ms.

## 2. Creating the Initial Snake

```typescript
export function createInitialSnake(): Position[] {
  const startY = Math.floor(GRID_ROWS / 2);   // Row 10 (0-indexed)
  const startX = Math.floor(GRID_COLS / 2);   // Column 10

  const snake: Position[] = [];
  for (let i = 0; i < INITIAL_SNAKE_LENGTH; i++) {
    snake.push({ x: startX - i, y: startY });
  }
  return snake;
}
```

The snake is represented as an array of `Position` objects. The **first element** (`snake[0]`) is the **head**. The remaining elements are the body, in order.

```
Index:  0      1      2
       head   body   tail
       (10,10) (9,10) (8,10)
```

The snake faces right initially. Position (10,10) is the center of the grid.

## 3. Moving the Snake

### Normal movement (not eating)

```typescript
export function moveSnake(snake: Position[], direction: Direction): Position[] {
  const head = snake[0];
  const newHead = { ...head };  // Copy the head (immutability!)

  switch (direction) {
    case 'UP':    newHead.y -= 1; break;
    case 'DOWN':  newHead.y += 1; break;
    case 'LEFT':  newHead.x -= 1; break;
    case 'RIGHT': newHead.x += 1; break;
  }

  // New head + everything except the last element (tail)
  return [newHead, ...snake.slice(0, -1)];
}
```

The `...snake.slice(0, -1)` part is the key to movement:
- `snake.slice(0, -1)` returns all elements except the last one (the tail)
- We prepend the new head to the front
- The snake stays the same length — the tail is removed as the head advances

Visual example:

```
Before: [H(5,5), B(4,5), T(3,5)]   ← moving RIGHT
After:  [H(6,5), B(5,5), T(4,5)]
```

### Growth (eating food)

```typescript
export function growSnake(snake: Position[], direction: Direction): Position[] {
  const head = snake[0];
  const newHead = { ...head };

  switch (direction) {
    case 'UP':    newHead.y -= 1; break;
    case 'DOWN':  newHead.y += 1; break;
    case 'LEFT':  newHead.x -= 1; break;
    case 'RIGHT': newHead.x += 1; break;
  }

  return [newHead, ...snake];  // ← No slice! Full original snake kept
}
```

The only difference from `moveSnake`: we don't remove the tail. The snake grows by 1 segment.

## 4. Collision Detection

### Wall collision

```typescript
export function checkWallCollision(head: Position): boolean {
  return head.x < 0 || head.x >= GRID_COLS || head.y < 0 || head.y >= GRID_ROWS;
}
```

Simple bounds check. If any coordinate goes outside the grid (0–19 inclusive), we've hit a wall.

| Position | x | y | Result |
|----------|---|---|--------|
| Valid | 5 | 5 | `false` |
| Left wall | -1 | 5 | `true` |
| Right wall | 20 | 5 | `true` |
| Top wall | 5 | -1 | `true` |
| Bottom wall | 5 | 20 | `true` |

### Self collision

```typescript
export function checkSelfCollision(head: Position, body: Position[]): boolean {
  return body.some((seg) => seg.x === head.x && seg.y === head.y);
}
```

`Array.some()` returns `true` if *any* element satisfies the condition. We check if the head shares coordinates with any body segment.

Note the input: `body` is `snake.slice(1)` — everything **except** the current head. We check the new head position against the rest of the snake.

## 5. Generating Food

```typescript
export function generateFood(snake: Position[]): Position {
  const occupied = new Set(snake.map((p) => `${p.x},${p.y}`));
  const available: Position[] = [];

  for (let x = 0; x < GRID_COLS; x++) {
    for (let y = 0; y < GRID_ROWS; y++) {
      if (!occupied.has(`${x},${y}`)) {
        available.push({ x, y });
      }
    }
  }

  return available[Math.floor(Math.random() * available.length)];
}
```

Walkthrough:

1. Create a `Set` of occupied positions, keyed by the string `"x,y"` (e.g., `"5,5"`). Using a `Set` makes lookups O(1) — instant — even with 400 cells.
2. Loop through all 400 grid cells (20×20).
3. If a cell is not in the occupied set, add it to the available list.
4. Pick a random available cell.

**Why use string keys (`"${x},${y}"`) instead of objects?** Because `{x:5, y:5} === {x:5, y:5}` is `false` in JavaScript — objects are compared by reference, not value. String comparison works because `"5,5" === "5,5"` is `true`.

## 6. Direction Validation

```typescript
export function isOppositeDirection(current: Direction, next: Direction): boolean {
  return (
    (current === 'UP' && next === 'DOWN') ||
    (current === 'DOWN' && next === 'UP') ||
    (current === 'LEFT' && next === 'RIGHT') ||
    (current === 'RIGHT' && next === 'LEFT')
  );
}
```

This prevents the snake from doing a 180° reversal (which would instantly kill it by colliding with its own body). When the user presses `LEFT` while the snake is moving `RIGHT`, the input is **ignored**, not blocked — the snake continues moving right.

## 7. Progressive Speed

```typescript
export function getTickInterval(score: number): number {
  const speedUps = Math.floor(score / FOODS_PER_SPEEDUP);
  return Math.max(MIN_TICK, INITIAL_TICK - speedUps * TICK_DECREMENT);
}
```

| Score | Speed Ups (score / 5) | Tick Interval | Feeling |
|-------|----------------------|---------------|---------|
| 0 | 0 | 200ms | Slow, easy |
| 4 | 0 | 200ms | Still slow |
| 5 | 1 | 190ms | Slightly faster |
| 10 | 2 | 180ms | Noticeably faster |
| 50 | 10 | 100ms | Quite fast |
| 60 | 12 | 80ms | Maximum speed |

`Math.max(MIN_TICK, ...)` ensures the interval never goes below 80ms — the game has a maximum difficulty.

## Key Takeaways

- **Snake = array of positions**, head first. `moveSnake` removes tail, `growSnake` keeps it.
- **Immutability**: functions return new arrays, never modify inputs
- **Collision** is bounds checking + coordinate comparison
- **Food generation** uses a Set for O(1) empty cell lookup
- **Speed increases** linearly with score, capped at a minimum

## Next Up

[Tutorial 06: Rendering with Canvas API](./06-canvas-rendering.md) — Drawing the game board on screen.

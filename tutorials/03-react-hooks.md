# Tutorial 03: React Hooks in Practice

**Goal**: Understand every React hook used in this Snake Game project and why each one is the right tool.

## Prerequisites

This tutorial assumes you know:

- **What React is**: a library for building UI with components (functions that return JSX)
- **JSX syntax**: HTML-like markup inside JavaScript (e.g., `<div>{variable}</div>`)
- **Basic hooks** concept: functions that let you "hook into" React features like state and lifecycle

### Closures — A Quick Refresher

JavaScript closures are essential for understanding hooks. A **closure** is a function that "remembers" the variables from where it was created:

```javascript
function createCounter() {
  let count = 0;
  return function() {
    count++;
    return count;
  };
}
const counter = createCounter();
counter(); // 1
counter(); // 2
```

The inner function "closes over" (captures) the `count` variable. React hooks rely heavily on closures — when you pass a function to `useEffect` or `useCallback`, it captures the variables from that render.

## Learning Goals

- Distinguish between `useState` and `useRef` and know when to use each
- Understand `useEffect` dependency arrays and cleanup functions
- Use `useCallback` to prevent unnecessary re-renders
- Build a custom hook by composing built-in hooks
- Understand the Context API pattern (`createContext` + `useContext`)

---

## 1. `useState` — UI State That Triggers Re-renders

`useState` is for values that, when changed, should cause the component to re-render and update the DOM.

From `Game.tsx`:

```typescript
const [score, setScore] = useState(0);
const [gameStatus, setGameStatus] = useState<GameStatus>('READY');
const [showHistory, setShowHistory] = useState(false);
```

| Variable | Type | Initial Value | Purpose |
|----------|------|---------------|---------|
| `score` | `number` | `0` | Displayed in the header; updates trigger re-render to show new score |
| `gameStatus` | `'READY' \| 'PLAYING' \| 'GAME_OVER'` | `'READY'` | Controls which overlay is shown |
| `showHistory` | `boolean` | `false` | Toggles the History modal |

**Why not use `useRef` for these?** Because changing the score needs to re-render the `<span>` that displays it. Refs don't trigger re-renders.

**How it works internally:**

```typescript
// When you call:
setScore(5);

// React schedules a re-render. On the next render:
// useState(0) returns [5, setScore] — not [0, setScore]
```

The functional updater form is used when the new value depends on the old one:

```typescript
setScore((prev) => prev + 1);  // Guarantees correct prev value
```

This is safer than `setScore(score + 1)` because React batches state updates — `score` might be stale if multiple updates happen in the same tick.

## 2. `useRef` — Mutable Values That DON'T Trigger Re-renders

`useRef` creates a mutable object with a `.current` property. Changing `.current` does **not** cause a re-render.

```typescript
const snakeRef = useRef<Position[]>(createInitialSnake());
// snakeRef.current holds the array
```

From `Game.tsx`, we use refs for:

| Ref | Type | Purpose |
|-----|------|---------|
| `canvasRef` | `HTMLCanvasElement` | Reference to the `<canvas>` DOM node for drawing |
| `snakeRef` | `Position[]` | The snake's segments — changes every tick |
| `directionRef` | `Direction` | Current movement direction |
| `nextDirectionRef` | `Direction` | Queued direction from keyboard input |
| `foodRef` | `Position` | Current food position |
| `gameActiveRef` | `boolean` | Mirror of `gameStatus === 'PLAYING'` for use inside callbacks |
| `gameStatusRef` | `GameStatus` | Mirror of `gameStatus` for use inside callbacks |
| `restartRef` | `() => void` | Mirror of `restart` for use inside callbacks |

### The Refs-for-Stale-Closure Pattern

This is critical. Look at this pattern:

```typescript
const gameActiveRef = useRef(gameStatus === 'PLAYING');
gameActiveRef.current = gameStatus === 'PLAYING';
```

Every render, `gameActiveRef.current` gets updated to the latest value. This matters because **event listeners and animation callbacks capture variables from the render where they were created**:

```typescript
// ❌ BUG: handleKeyDown was set up once (empty deps [])
// It captures gameStatus from the FIRST render only
useEffect(() => {
  const handleKeyDown = (e: KeyboardEvent) => {
    if (gameStatus === 'PLAYING') { // gameStatus is always 'PLAYING' from first render!
      // ...
    }
  };
  window.addEventListener('keydown', handleKeyDown);
  return () => window.removeEventListener('keydown', handleKeyDown);
}, []); // Empty dependency array — runs once on mount
```

By using `gameStatusRef.current` inside the handler, we always read the **latest** value:

```typescript
const gameStatusRef = useRef(gameStatus);
gameStatusRef.current = gameStatus; // Updated every render

useEffect(() => {
  const handleKeyDown = (e: KeyboardEvent) => {
    if (gameStatusRef.current === 'PLAYING') { // ✅ Always current
      // ...
    }
  };
  // ...
}, []); // Still runs once on mount — refs avoid stale closures
```

**Rule of thumb**: If you need to read a React state value inside a callback that's set up once (in an empty-deps `useEffect`), mirror it in a `useRef` first.

## 3. `useEffect` — Side Effects

`useEffect` runs code **after** the component renders. It's for side effects: things that happen outside React's rendering, like DOM manipulation, event listeners, or timers.

### Pattern 1: Drawing on Canvas

```typescript
useEffect(() => {
  draw();
}, [draw, gameStatus]);
```

Every time `gameStatus` or `draw` changes, Redraws the canvas. The `draw()` function reads from refs (not state), so calling it always shows the latest game state.

### Pattern 2: Setting Up Event Listeners (with cleanup)

```typescript
useEffect(() => {
  const handleKeyDown = (e: KeyboardEvent) => { /* ... */ };
  window.addEventListener('keydown', handleKeyDown);
  return () => window.removeEventListener('keydown', handleKeyDown);
}, []);
```

The **cleanup function** (the `return`) removes the event listener when:
- The component unmounts (navigates away)
- The effect runs again (deps change)

Empty deps `[]` means "run once on mount, clean up on unmount."

### Pattern 3: Saving Records When Game Ends

```typescript
const prevStatusRef = useRef(gameStatus);
useEffect(() => {
  if (gameStatus === 'GAME_OVER' && prevStatusRef.current === 'PLAYING') {
    saveRecord(score);
  }
  prevStatusRef.current = gameStatus;
}, [gameStatus, score]);
```

This effect detects the **transition** from PLAYING to GAME_OVER. It saves the record exactly once when the game ends. The `prevStatusRef` tracks the previous status by updating `.current` after the check.

## 4. `useCallback` — Stable Function References

`useCallback` memoizes (caches) a function so it has the same reference across re-renders, as long as its dependencies haven't changed.

```typescript
const draw = useCallback(() => {
  // Drawing logic — reads from refs
}, []);
```

With `[]` deps, `draw` is created once and never changes. This is safe because `draw` only reads from refs (which always have current values).

```typescript
const onTick = useCallback(() => {
  if (!gameActiveRef.current) return;
  // Game update logic
  draw();
}, [draw]);
```

`onTick` depends on `draw`. Because `draw` is stable (never changes), `onTick` is also stable.

**Why bother?** Without `useCallback`, every re-render creates a new function. If that function is passed as a prop to a child component, or used as an effect dependency, it causes unnecessary re-renders and re-runs of effects.

**When to use `useCallback`**: When the function is:
1. Passed as a prop to a memoized child component
2. Used in a `useEffect` dependency array
3. Used inside a custom hook

## 5. Custom Hooks

Custom hooks are just functions that use other hooks. They let you extract reusable logic.

### `useGameLoop`

```typescript
export function useGameLoop(
  callback: () => void,
  tickInterval: number,
  active: boolean
) {
  const callbackRef = useRef(callback);
  callbackRef.current = callback;

  useEffect(() => {
    if (!active) return;

    let lastTime = 0;
    let accumulator = 0;
    let rafId: number;

    const loop = (time: number) => {
      if (!lastTime) lastTime = time;
      const delta = time - lastTime;
      lastTime = time;
      accumulator += delta;

      while (accumulator >= tickInterval) {
        callbackRef.current();
        accumulator -= tickInterval;
      }

      rafId = requestAnimationFrame(loop);
    };

    rafId = requestAnimationFrame(loop);
    return () => cancelAnimationFrame(rafId);
  }, [tickInterval, active]);
}
```

We'll dive deep into this in [Tutorial 07](./07-game-loop.md). For now, notice:
- It uses `callbackRef` to avoid stale callbacks (same pattern as above)
- The effect depends on `tickInterval` and `active` — when either changes, the old rAF is canceled and a new one starts
- The cleanup cancels the animation frame

### `useLocale`

```typescript
export function useLocale(): LocaleContextValue {
  const ctx = useContext(LocaleContext);
  if (!ctx) throw new Error('useLocale must be used within LocaleProvider');
  return ctx;
}
```

This custom hook is just a convenience wrapper around `useContext`. It provides:
1. Type safety (returns `LocaleContextValue`)
2. A helpful error message if someone forgets the Provider

## 6. Context API (`createContext` + `useContext`)

React's Context API provides a way to pass data through the component tree without prop drilling.

### Step 1: Create the Context

```typescript
const LocaleContext = createContext<LocaleContextValue | null>(null);
```

- The generic type `<LocaleContextValue | null>` says: "this context's value is either a LocaleContextValue or null."
- The initial value is `null` (before any Provider is mounted).
- If `strictNullChecks` is enabled (it is by default), TypeScript forces you to handle the `null` case.

### Step 2: Provide the Value

```typescript
<LocaleContext.Provider value={{ locale, t, toggleLocale }}>
  {children}
</LocaleContext.Provider>
```

The Provider makes `{ locale, t, toggleLocale }` available to all descendants.

### Step 3: Consume the Value

```typescript
const { t, locale, toggleLocale } = useLocale();
// t('score') → 'Score' or '分数' depending on locale
```

The hook (which calls `useContext`) finds the nearest `<LocaleContext.Provider>` ancestor and returns its value.

Full details in [Tutorial 11](./11-internationalization.md).

## Key Takeaways

| Hook | When to Use | Re-renders? |
|------|------------|-------------|
| `useState` | Values displayed in UI (score, game status) | ✅ Yes |
| `useRef` | Mutable game state (snake position, direction), DOM references | ❌ No |
| `useEffect` | Side effects: drawing canvas, event listeners, reacting to state changes | N/A |
| `useCallback` | Memoizing functions passed to effects or child components | N/A |
| `useContext` | Accessing values from a Context Provider (i18n) | ✅ Yes (when context value changes) |

## Next Up

[Tutorial 04: Game Architecture & File Organization](./04-game-architecture.md) — How we structure the Snake Game project for maintainability.

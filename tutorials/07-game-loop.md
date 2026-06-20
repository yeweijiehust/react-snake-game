# Tutorial 07: The Game Loop — requestAnimationFrame

**Goal**: Understand how the game loop works and why we use `requestAnimationFrame` with a time accumulator.

## Prerequisites

This tutorial assumes you know:

- **What a game loop is**: a loop that runs continuously, updating game state and rendering each frame
- **Frame rate (FPS)**: how many frames per second the display shows. Standard monitors run at 60 FPS, meaning one frame every ~16.67ms.
- **`setInterval`**: a JavaScript function that calls a callback every N milliseconds

### Why Not `setInterval`?

A naive approach to game timing:

```typescript
setInterval(() => {
  moveSnake();
  draw();
}, 200);
```

Problems with `setInterval`:

1. **Drift**: if the callback takes 5ms to run, the actual interval becomes 205ms, not 200ms. Over time, the game runs slower than intended.
2. **No sync with display**: `setInterval` fires regardless of when the screen refreshes. You might update twice before a paint, wasting work, or update between frames causing visual tearing.
3. **Background tabs**: browsers throttle `setInterval` in background tabs to save battery. The game would freeze when you switch away.

`requestAnimationFrame` solves all of these.

## Learning Goals

- Understand how `requestAnimationFrame` works
- Implement the accumulator pattern for fixed-timestep updates
- Build a reusable `useGameLoop` custom hook
- Handle dynamic speed changes

---

## 1. How `requestAnimationFrame` Works

```typescript
const rafId = requestAnimationFrame(callback);
cancelAnimationFrame(rafId);
```

- `requestAnimationFrame(callback)` tells the browser: "call `callback` before your next paint, passing a timestamp (in milliseconds) as the argument."
- It returns an ID that can be passed to `cancelAnimationFrame` to stop the loop.
- The browser automatically pauses rAF in background tabs.

Unlike `setInterval`, rAF is perfectly synchronized with the display refresh rate. And the callback receives a high-precision timestamp, which we can use for accurate timing.

## 2. The Accumulator Pattern

The core idea: collect time deltas (differences between frames) in an accumulator. When enough time has accumulated to match our tick interval, perform one (or more) game ticks.

```typescript
let lastTime = 0;
let accumulator = 0;

function loop(currentTime: number) {
  if (!lastTime) lastTime = currentTime;

  const delta = currentTime - lastTime;  // ms since last frame
  lastTime = currentTime;

  accumulator += delta;  // Collect the time

  // Process as many ticks as have accumulated
  while (accumulator >= TICK_INTERVAL) {
    update();              // Move snake, check collisions
    accumulator -= TICK_INTERVAL;  // Consume one tick's worth of time
  }

  render();  // Draw current state (always runs)

  requestAnimationFrame(loop);
}
```

Walk through an example with a 200ms tick interval:

| Frame | Current Time | Delta | Accumulator (before) | Tick? | Accumulator (after) |
|-------|-------------|-------|---------------------|-------|---------------------|
| 1 | 0ms | 0ms | 0 | No | 0 |
| 2 | 16.67ms | 16.67ms | 16.67 | No | 16.67 |
| 3 | 33.33ms | 16.67ms | 33.33 | No | 33.33 |
| ... | ... | ... | ... | ... | ... |
| 13 | 200ms | 16.67ms | 200 | **Yes** | 0 |

With a 200ms tick at 60 FPS, we process one tick roughly every 12 frames. The `while` loop also handles **spiral-of-death** protection: if the browser hangs and comes back with 2000ms of accumulated time, it will process 10 ticks rapidly to catch up, rather than freezing.

## 3. The `useGameLoop` Hook

```typescript
export function useGameLoop(
  callback: () => void,     // Called on each tick
  tickInterval: number,     // ms between ticks
  active: boolean           // Whether the loop should run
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

### Why `callbackRef`?

```typescript
const callbackRef = useRef(callback);
callbackRef.current = callback;
```

This is the same pattern from Tutorial 03. The `useEffect` captures `tickInterval` and `active` in its dependencies. If we directly used `callback` in the loop, we'd need to include it in deps too, which would restart the loop every render. By using a ref, we always call the latest callback without restarting the animation loop.

### Why `tickInterval` and `active` as Dependencies?

```typescript
useEffect(() => {
  // ... start the loop
  return () => cancelAnimationFrame(rafId);
}, [tickInterval, active]); // ← Restart when these change
```

When `tickInterval` changes (because the score increased), the old loop is cleaned up and a new one starts with the correct interval. When `active` becomes `false` (game over), the loop stops.

### The Stale Interval Problem

There's a subtle issue: what if `tickInterval` changes in the middle of the `while` loop? For example:

```typescript
// Inside callback (onTick):
setScore((prev) => prev + 1);  // Score changes → new tickInterval on next render
```

The current `while` loop continues using the old `tickInterval` for the rest of this frame. On the next rAF, the effect has re-run (because `tickInterval` changed) and the loop uses the new interval. This slight delay is acceptable — it's at most one frame (~16ms) of delay.

## 4. Usage in `Game.tsx`

```typescript
const onTick = useCallback(() => {
  if (!gameActiveRef.current) return;
  // ... move snake, check collisions, eat food, update score
  draw();
}, [draw]);

const tickInterval = getTickInterval(score);  // Recalculated every render

useGameLoop(onTick, tickInterval, gameActiveRef.current);
```

Every render:
1. `tickInterval` is recalculated from the current score
2. `gameActiveRef.current` reflects the current game status
3. `useGameLoop` receives these values and restarts the loop if they changed

## Key Takeaways

| Concept | Implementation |
|---------|---------------|
| Display sync | `requestAnimationFrame` calls callback before browser paint |
| Fixed timestep | Accumulator pattern ensures consistent tick rate regardless of frame rate |
| Spiral-of-death | `while` loop prevents freezes by catching up on missed ticks |
| Dynamic speed | `tickInterval` in effect deps restarts loop when speed changes |
| Stale closure fix | `callbackRef` always calls latest callback without restarting loop |

## Next Up

[Tutorial 08: Assembling the Game Component](./08-game-component.md) — Putting everything together in the main component.

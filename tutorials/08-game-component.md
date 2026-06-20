# Tutorial 08: Assembling the Game Component

**Goal**: See how the `Game.tsx` component ties together the engine, rendering, game loop, and input handling.

## Prerequisites

This tutorial assumes you've followed Tutorials 01–07, or understand:

- **React hooks**: `useState`, `useRef`, `useEffect`, `useCallback`
- **Canvas rendering**: drawing shapes, coordinates
- **Game loop**: rAF with accumulator
- **The event loop and closures**: how stale closures happen and how refs fix them

## Learning Goals

- Understand how refs and state are divided in the Game component
- Implement keyboard handling with direction queuing
- Build a state machine for READY → PLAYING → GAME_OVER
- Handle game restart correctly

---

## 1. The Complete Data Layout

```typescript
// === REFS (mutable, no re-render on change) ===
const canvasRef = useRef<HTMLCanvasElement>(null);   // DOM element
const snakeRef = useRef<Position[]>(createInitialSnake());  // Snake segments
const directionRef = useRef<Direction>('RIGHT');    // Current actual direction
const nextDirectionRef = useRef<Direction>('RIGHT'); // Queued direction from input
const foodRef = useRef<Position>(generateFood(snakeRef.current));  // Food position
const gameActiveRef = useRef(gameStatus === 'PLAYING');   // Mirror for callbacks
const gameStatusRef = useRef(gameStatus);                 // Mirror for callbacks
const restartRef = useRef(restart);                       // Mirror for callbacks
const prevStatusRef = useRef(gameStatus);                 // Previous status tracker

// === STATE (re-renders UI when changed) ===
const [score, setScore] = useState(0);
const [gameStatus, setGameStatus] = useState<GameStatus>('READY');
const [showHistory, setShowHistory] = useState(false);
```

| Changed how often | Data | Storage |
|------------------|------|---------|
| Every tick (~200ms) | snake, direction, food | `useRef` |
| Every render | score, gameStatus | `useState` |
| On user action | showHistory | `useState` |

## 2. The `onTick` Callback — Called by `useGameLoop`

```typescript
const onTick = useCallback(() => {
  if (!gameActiveRef.current) return;  // Guard: don't update if game over or not started

  const currentDir = directionRef.current;
  const nextDir = nextDirectionRef.current;

  // Apply queued direction (ignore 180° reversals)
  const dirToUse = isOppositeDirection(currentDir, nextDir)
    ? currentDir          // Keep current if opposite
    : nextDir;            // Apply queued direction
  directionRef.current = dirToUse;

  const snake = snakeRef.current;
  const food = foodRef.current;
  const head = snake[0];

  // Compute new head position
  let newHeadX = head.x, newHeadY = head.y;
  switch (dirToUse) {
    case 'UP':    newHeadY -= 1; break;
    case 'DOWN':  newHeadY += 1; break;
    case 'LEFT':  newHeadX -= 1; break;
    case 'RIGHT': newHeadX += 1; break;
  }

  const willEat = newHeadX === food.x && newHeadY === food.y;
  const newSnake = willEat ? growSnake(snake, dirToUse) : moveSnake(snake, dirToUse);
  const newHead = newSnake[0];

  // Check collisions BEFORE committing the new state
  if (checkWallCollision(newHead) || checkSelfCollision(newHead, newSnake.slice(1))) {
    setGameStatus('GAME_OVER');
    draw();            // Show final frame
    return;
  }

  snakeRef.current = newSnake;  // Commit the new snake position

  if (willEat) {
    foodRef.current = generateFood(newSnake);
    setScore((prev) => prev + 1);  // Triggers re-render to show new score
  }

  draw();  // Paint everything
}, [draw]);
```

Key observations:

- **Direction queuing**: `directionRef` holds the *actual* direction, `nextDirectionRef` holds what the user pressed. On each tick, we check if the queued direction is valid (not opposite), and apply it.
- **Collision before commit**: We detect death using `newHead` (the computed position) before updating `snakeRef.current`. This prevents the snake from visually moving into a wall.
- **Guard clause**: The `gameActiveRef.current` check at the top prevents ticks from processing after game over, before the effect cleanup runs.
- **Functional setState**: `setScore((prev) => prev + 1)` uses the functional updater to guarantee correctness with batching.

## 3. Keyboard Handling

```typescript
useEffect(() => {
  const handleKeyDown = (e: KeyboardEvent) => {
    if (gameActiveRef.current) {
      let dir: Direction | null = null;
      switch (e.key) {
        case 'ArrowUp':    case 'w': case 'W': dir = 'UP';    break;
        case 'ArrowDown':  case 's': case 'S': dir = 'DOWN';  break;
        case 'ArrowLeft':  case 'a': case 'A': dir = 'LEFT';  break;
        case 'ArrowRight': case 'd': case 'D': dir = 'RIGHT'; break;
      }
      if (dir && !isOppositeDirection(directionRef.current, dir)) {
        nextDirectionRef.current = dir;  // Queue the direction
      }
    } else if (gameStatusRef.current === 'GAME_OVER') {
      if (e.key === ' ' || e.key === 'Enter') {
        restartRef.current();
      }
    } else if (gameStatusRef.current === 'READY') {
      if (e.key === ' ') {
        e.preventDefault();
        setGameStatus('PLAYING');
      }
    }
  };

  window.addEventListener('keydown', handleKeyDown);
  return () => window.removeEventListener('keydown', handleKeyDown);
}, []);
```

Key design decisions:

- **One listener for all states**: Instead of adding/removing listeners as the game state changes, we have one permanent listener that branches based on `gameStatusRef.current`. This is simpler and avoids race conditions with effect timing.
- **Direction queuing**, not immediate: We write to `nextDirectionRef.current`, not `directionRef.current`. This prevents the direction from changing mid-tick.
- **Both arrow keys and WASD**: Two sets of key codes mapped to the same four directions.
- **Opposite direction check**: Prevents the player from instantly reversing (which would instantly self-collide). The press is ignored — the snake continues in its current direction.

## 4. The State Machine

```
    [App loads]
        │
        ▼
     READY ◄────────────┐
        │                │
        │ [SPACE]        │ [Press SPACE/ENTER]
        ▼                │ or [Click Play Again]
     PLAYING ───────────►│
        │                │
        │ [Collision]    │
        ▼                │
    GAME_OVER ───────────┘
```

Three states, three transitions:

| Transition | Trigger | What Happens |
|------------|---------|-------------|
| READY → PLAYING | Press SPACE | `setGameStatus('PLAYING')` → `useGameLoop` starts (rAF begins) |
| PLAYING → GAME_OVER | Wall or self collision | `setGameStatus('GAME_OVER')` → `useGameLoop` stops (rAF canceled) |
| GAME_OVER → PLAYING | Press SPACE/ENTER or click button | `restart()` → resets refs and state, game loop restarts |

## 5. The Restart Function

```typescript
const restart = useCallback(() => {
  snakeRef.current = createInitialSnake();
  directionRef.current = 'RIGHT';
  nextDirectionRef.current = 'RIGHT';
  foodRef.current = generateFood(snakeRef.current);
  setScore(0);
  setGameStatus('PLAYING');
  draw();
}, [draw]);
```

`restart` resets everything to initial values:
- Snake goes back to center, facing right, length 3
- A new food is generated
- Score resets to 0
- Status goes directly to PLAYING (skipping READY)

## 6. The `draw` Function and Re-renders

```typescript
useEffect(() => {
  draw();
}, [draw, gameStatus]);
```

The canvas is redrawn whenever:
- `gameStatus` changes (READY, PLAYING, GAME_OVER) — ensures the overlay background is correct
- `draw` reference changes (it doesn't — stable callback with `[]` deps)

Inside the game loop, `draw()` is called directly as the last step of `onTick`. The `useEffect` is a backup for status transitions.

## 7. Saving Records on Game Over

```typescript
const prevStatusRef = useRef(gameStatus);
useEffect(() => {
  if (gameStatus === 'GAME_OVER' && prevStatusRef.current === 'PLAYING') {
    saveRecord(score);
  }
  prevStatusRef.current = gameStatus;
}, [gameStatus, score]);
```

This effect detects the **transition** from PLAYING to GAME_OVER. Without the `prevStatusRef`, the record would be saved every render where `gameStatus === 'GAME_OVER'` — potentially many times. The `prevStatusRef` ensures it only saves once.

## Key Takeaways

- **Refs for game data** (snake, direction, food) — mutated every tick without re-renders
- **State for UI** (score, game status) — triggers re-renders only when needed
- **State machine pattern** (READY → PLAYING → GAME_OVER) — clean separation of behaviors
- **Direction queuing** prevents mid-tick direction changes and 180° reversals
- **Transition detection** with `prevStatusRef` ensures side effects happen exactly once

## Next Up

[Tutorial 09: Storing Data with localStorage](./09-local-storage.md) — Persisting game history in the browser.

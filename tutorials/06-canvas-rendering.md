# Tutorial 06: Rendering with Canvas API

**Goal**: Learn the HTML Canvas API and how we use it to draw the Snake Game.

## Prerequisites

- **HTML `<canvas>` element**: a drawable region in the page
- **Coordinate system**: (0,0) is the top-left corner, x increases to the right, y increases downward
- **Basic geometry**: rectangles, circles, coordinates

If you've only worked with DOM elements (divs, spans, etc.) before: Canvas is different — there are no elements to style or select. You draw pixels directly using JavaScript commands. Think of it like a painter's canvas vs Lego bricks.

## Learning Goals

- Get a 2D rendering context from a canvas element
- Convert grid coordinates to pixel coordinates
- Draw rectangles, circles, grid lines, and shadows
- Understand immediate mode rendering

---

## 1. Getting the Canvas Context

In `Game.tsx`, we have a `<canvas>` element with a ref:

```tsx
<canvas ref={canvasRef} width={CANVAS_WIDTH} height={CANVAS_HEIGHT} />
```

The `draw` function starts by getting the **2D rendering context**:

```typescript
const canvas = canvasRef.current;
if (!canvas) return;
const ctx = canvas.getContext('2d');
if (!ctx) return;
```

The `ctx` (context) object has all the drawing methods. We guard with early returns because `canvasRef.current` could be `null` before React attaches the element.

### Canvas Size

From `constants.ts`:

```typescript
export const CANVAS_WIDTH = GRID_COLS * CELL_SIZE;  // 20 * 30 = 600
export const CANVAS_HEIGHT = GRID_ROWS * CELL_SIZE; // 20 * 30 = 600
```

The canvas is 600×600 pixels. Each grid cell is 30×30 pixels.

## 2. Coordinate System

Grid coordinates (what the engine uses) map to pixel coordinates (what Canvas uses):

```
Grid cell (0,0) → Pixel (0,0) to (30,30)
Grid cell (5,3) → Pixel (150,90) to (180,120)
Grid cell (x,y) → Pixel (x*30, y*30) to (x*30+30, y*30+30)
```

The general formula:

| From | To | Formula |
|------|----|---------|
| Grid x | Pixel x | `x * CELL_SIZE` |
| Grid y | Pixel y | `y * CELL_SIZE` |
| Grid center | Pixel center | `x * CELL_SIZE + CELL_SIZE/2`, `y * CELL_SIZE + CELL_SIZE/2` |

## 3. Drawing the Background

```typescript
ctx.fillStyle = COLORS.BACKGROUND;  // '#1a1a2e' — dark navy
ctx.fillRect(0, 0, CANVAS_WIDTH, CANVAS_HEIGHT);
```

`fillStyle` sets the current fill color. `fillRect(x, y, width, height)` fills a rectangle. This clears the entire canvas to our dark background color.

**Why not `clearRect`?** `clearRect` makes pixels transparent. We want them colored, so we fill with the background color.

## 4. Drawing Grid Lines

```typescript
ctx.strokeStyle = COLORS.GRID_LINE;  // '#16213e' — subtle blue-gray
ctx.lineWidth = 0.5;

// Vertical lines
for (let x = 1; x < GRID_COLS; x++) {
  ctx.beginPath();
  ctx.moveTo(x * CELL_SIZE, 0);
  ctx.lineTo(x * CELL_SIZE, CANVAS_HEIGHT);
  ctx.stroke();
}

// Horizontal lines
for (let y = 1; y < GRID_ROWS; y++) {
  ctx.beginPath();
  ctx.moveTo(0, y * CELL_SIZE);
  ctx.lineTo(CANVAS_WIDTH, y * CELL_SIZE);
  ctx.stroke();
}
```

Each line `beginPath()` → `moveTo()` → `lineTo()` → `stroke()` draws one grid line. We start from `x=1` (and `y=1`) because the outer border is drawn by the canvas-wrapper's CSS border instead.

## 5. Drawing the Food

```typescript
ctx.shadowColor = COLORS.FOOD_GLOW;  // 'rgba(255, 82, 82, 0.3)'
ctx.shadowBlur = 10;
ctx.fillStyle = COLORS.FOOD;         // '#FF5252' — red

ctx.beginPath();
ctx.arc(
  food.x * CELL_SIZE + CELL_SIZE / 2,   // Center X
  food.y * CELL_SIZE + CELL_SIZE / 2,   // Center Y
  CELL_SIZE / 2 - 3,                     // Radius (15 - 3 = 12px)
  0,                                      // Start angle
  Math.PI * 2                             // End angle (full circle)
);
ctx.fill();
ctx.shadowBlur = 0;  // Reset shadow to not affect subsequent draws
```

| Parameter | Meaning |
|-----------|---------|
| `arc(x, y, radius, startAngle, endAngle)` | Draws a circle (or arc) |
| `Math.PI * 2` | A full circle in radians |
| `shadowBlur = 10` | Creates a soft glow effect |
| `shadowBlur = 0` | Reset — otherwise subsequent rectangles would also glow |

The glow effect comes from `shadowColor` + `shadowBlur`. It creates a soft halo around the food.

## 6. Drawing the Snake

```typescript
snake.forEach((seg, i) => {
  const padding = 1;
  ctx.fillStyle = i === 0 ? COLORS.SNAKE_HEAD : COLORS.SNAKE_BODY;
  // head: '#4CAF50' (bright green), body: '#66BB6A' (lighter green)

  ctx.fillRect(
    seg.x * CELL_SIZE + padding,
    seg.y * CELL_SIZE + padding,
    CELL_SIZE - padding * 2,
    CELL_SIZE - padding * 2
  );
  // ...
});
```

Each segment is a rectangle with 1px padding (to create a visible gap between segments). The head gets a brighter green than the body.

### Drawing Eyes on the Head

```typescript
if (i === 0) {
  ctx.fillStyle = '#fff';
  const eyeSize = 3;
  const dir = directionRef.current;
  const cx = seg.x * CELL_SIZE + CELL_SIZE / 2;  // Segment center X
  const cy = seg.y * CELL_SIZE + CELL_SIZE / 2;  // Segment center Y
  const offset = 5;
  const eyeOffset = 4;

  let e1x, e1y, e2x, e2y;
  if (dir === 'RIGHT') {
    e1x = cx + offset; e1y = cy - eyeOffset;   // Top-right
    e2x = cx + offset; e2y = cy + eyeOffset;   // Bottom-right
  } else if (dir === 'LEFT') {
    e1x = cx - offset; e1y = cy - eyeOffset;   // Top-left
    e2x = cx - offset; e2y = cy + eyeOffset;   // Bottom-left
  } else if (dir === 'UP') {
    e1x = cx - eyeOffset; e1y = cy - offset;   // Left-top
    e2x = cx + eyeOffset; e2y = cy - offset;   // Right-top
  } else {
    e1x = cx - eyeOffset; e1y = cy + offset;   // Left-bottom
    e2x = cx + eyeOffset; e2y = cy + offset;   // Right-bottom
  }

  ctx.beginPath();
  ctx.arc(e1x, e1y, eyeSize, 0, Math.PI * 2);
  ctx.fill();
  ctx.beginPath();
  ctx.arc(e2x, e2y, eyeSize, 0, Math.PI * 2);
  ctx.fill();
}
```

The eyes are positioned based on the current direction. For `RIGHT`, the eyes are on the right side of the head, one above center and one below. This gives the snake a "face" that shows which direction it's facing.

## 7. Immediate Mode Rendering

Canvas uses **immediate mode** rendering: each frame, you clear everything and redraw from scratch. This is different from DOM-based rendering where you'd update individual elements.

```typescript
const draw = useCallback(() => {
  // 1. Clear (fill with background)
  // 2. Draw grid
  // 3. Draw food
  // 4. Draw snake (with eyes)
}, []);
```

Every tick, `draw()` is called and the entire game state is painted. This is the standard approach for games because it's simpler than tracking which parts of the scene changed.

## Key Takeaways

- **Canvas context** (`getContext('2d')`) provides all drawing methods
- **Grid → pixel conversion**: multiply grid coordinates by `CELL_SIZE`
- **Shape methods**: `fillRect` for rectangles, `arc` for circles
- **Effects**: `shadowBlur` creates glow, `fillStyle` sets color
- **Immediate mode**: redraw everything each frame — simple and predictable

## Next Up

[Tutorial 07: The Game Loop — requestAnimationFrame](./07-game-loop.md) — Driving the game at consistent speed.

# Tutorial 12: Polishing & Deployment

**Goal**: Add final UI polish and deploy the game to production.

## Prerequisites

- **CSS basics**: flexbox, positioning, transitions, animations
- **Production build concepts**: bundling, minification, source maps

## Learning Goals

- Build the History Modal with proper keyboard handling
- Style a dark-themed game UI with CSS animations
- Create and optimize a production build
- Deploy to a static hosting service

---

## 1. Building the History Modal

The History Modal (`HistoryModal.tsx`) is a dialog that displays past game records.

### Modal Pattern

```tsx
return (
  <div className="modal-backdrop" onClick={onClose}>
    <div className="modal-content" onClick={(e) => e.stopPropagation()}>
      {/* content */}
    </div>
  </div>
);
```

| Element | Role | Click behavior |
|---------|------|---------------|
| `.modal-backdrop` | Dark overlay behind the modal | Clicking here closes the modal |
| `.modal-content` | The actual dialog box | `e.stopPropagation()` prevents click from reaching backdrop |

### useEffect for ESC Key

```typescript
useEffect(() => {
  const handleKey = (e: KeyboardEvent) => {
    if (e.key === 'Escape') onClose();
  };
  window.addEventListener('keydown', handleKey);
  return () => window.removeEventListener('keydown', handleKey);
}, [onClose]);
```

Pressing Escape closes the modal. The cleanup function removes the listener when the modal unmounts.

### Auto-focus for Accessibility

```typescript
const btnRef = useRef<HTMLButtonElement>(null);

useEffect(() => {
  btnRef.current?.focus();
}, []);
```

On mount, focus is moved to the close button. This is important for keyboard users — after focusing, pressing Enter or Space activates the button.

## 2. CSS Styling

### Dark Theme

The game uses a custom dark color scheme:

```css
body {
  background: #0f0f23;
}

.score {
  color: #e0e0e0;
  font-size: 24px;
  font-weight: 600;
}
```

### Canvas Border with Glow

```css
.canvas-wrapper {
  border: 2px solid #2e304a;
  border-radius: 4px;
  box-shadow: 0 0 30px rgba(78, 84, 200, 0.15);
}
```

The subtle blue glow (`box-shadow`) adds depth. The `line-height: 0` prevents extra whitespace below the canvas.

### Overlay Pattern

The READY and GAME_OVER screens use absolute positioning on top of the canvas:

```css
.overlay {
  position: absolute;
  inset: 0;                       /* Covers the entire canvas-wrapper */
  display: flex;
  flex-direction: column;
  justify-content: center;
  align-items: center;
  gap: 50px;
  background: rgba(0, 0, 0, 0.75);
  backdrop-filter: blur(4px);     /* Blurs the canvas beneath */
}
```

`backdrop-filter: blur(4px)` creates a glass-morphism effect where the game board is visible but blurred behind the overlay.

### Pulse Animation

The "Press SPACE to Start" hint has a subtle blinking animation:

```css
@keyframes pulse {
  0%, 100% { opacity: 1; }
  50% { opacity: 0.4; }
}

.ready-hint {
  animation: pulse 1.5s ease-in-out infinite;
}
```

The `animation` property plays the `pulse` keyframes over 1.5 seconds, looping infinitely with a smooth ease-in-out timing.

### Modal Table

```css
.records-table th {
  color: #9ca3af;
  font-size: 13px;
  font-weight: 600;
  text-transform: uppercase;       /* Makes headers like "SCORE" */
  letter-spacing: 0.5px;
  text-align: left;
  padding: 8px 12px;
  border-bottom: 1px solid #2e304a;
}

.records-table tbody tr:hover {
  background: rgba(255, 255, 255, 0.03);  /* Subtle hover */
}
```

### Language Toggle Button

```css
.locale-btn {
  padding: 6px 10px;
  font-size: 13px;
  font-weight: 600;
  color: #9ca3af;
  background: transparent;
  border: 1px solid #2e304a;
  border-radius: 6px;
  cursor: pointer;
  min-width: 44px;          /* Enough for both "EN" and "中文" */
}

.locale-btn:hover {
  color: #e0e0e0;
  border-color: #3d3f5c;
}
```

## 3. The Production Build

```bash
npm run build
```

This runs two steps:

### Step 1: TypeScript Check (`tsc -b`)

```
tsc -b
```

The `-b` flag (project build mode) uses the project references in `tsconfig.json`. It checks `tsconfig.app.json` (our source code) and `tsconfig.node.json` (vite config). If there are type errors, the build fails here.

### Step 2: Vite Build

```
vite build
```

Vite bundles our application:
1. **Tree-shaking**: removes unused imports
2. **Minification**: shortens variable names, removes whitespace
3. **Code splitting**: separates vendor code (React) from application code for better caching
4. **Asset hashing**: adds content hashes to filenames for cache busting

The output goes to `dist/`:

```
dist/
├── index.html                      ← Same index.html, but with hashed script/css links
├── assets/
│   ├── index-xxxxxx.js             ← Application code (after minification)
│   ├── index-xxxxxx.css            ← All styles bundled together
│   └── vendor-xxxxxx.js            ← React, ReactDOM (loaded separately for caching)
```

### Size Comparison

| | Dev | Production |
|--|-----|------------|
| JavaScript | ~200KB (unminified modules) | ~60KB (minified + gzipped) |
| CSS | 2KB | 1KB |
| Total | Hundreds of small files | 3 files |

## 4. Deployment Options

Since the output is static HTML/CSS/JS, it can be deployed to any static hosting service:

### GitHub Pages

```bash
npm run build
# Push the dist/ folder, or use gh-pages:
npx gh-pages -d dist
```

Then configure your repo's Pages settings to serve from the `gh-pages` branch.

### Netlify

Connect your GitHub repo to Netlify. Set:

- **Build command**: `npm run build`
- **Publish directory**: `dist`

Netlify automatically deploys on every `git push`.

### Vercel

Similar to Netlify — connect the repo and Vercel auto-detects Vite projects.

### Manual (any static server)

```bash
npm run build
npx serve dist    # Serves the dist folder locally
```

## Key Takeaways

| Feature | Implementation |
|---------|---------------|
| Modal | Backdrop + content overlay, ESC closes, backdrop click closes |
| Dark theme | Custom CSS colors, `backdrop-filter: blur()` for glass effect |
| Animations | CSS `@keyframes` with `animation` property |
| Production build | `npm run build` → TypeScript check → Vite bundle → `dist/` |
| Deployment | Any static host (GitHub Pages, Netlify, Vercel) |

## Congratulations!

You've built a complete Snake Game with React, TypeScript, Vite, Canvas rendering, rAF game loop, localStorage persistence, i18n, unit tests, and polished UI. The `tutorials/` folder contains all the steps you just followed.

To run the finished game:

```bash
npm install
npm run dev
```

General commands reference:

| Command | Description |
|---------|-------------|
| `npm run dev` | Development server |
| `npm run build` | Production build |
| `npm test` | Run unit tests |
| `npm run lint` | ESLint check |

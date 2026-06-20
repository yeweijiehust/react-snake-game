# Tutorial 01: Project Setup & Toolchain

**Goal**: Create a Vite + React + TypeScript project and understand every file it generates.

## Prerequisites

Before this tutorial, you should know:

- **npm** (Node Package Manager): a tool that installs and manages JavaScript libraries. When you run `npm install`, it reads `package.json` and downloads dependencies into `node_modules/`.
- **Node.js**: a JavaScript runtime that lets you run JS outside the browser. Vite uses it during development and building.
- **The terminal/command line**: basic commands like `cd` (change directory) and running scripts.

> If you've never used npm before: it comes with Node.js. Download Node.js from [nodejs.org](https://nodejs.org/), which includes npm automatically.

## Learning Goals

- Create a new Vite + React + TypeScript project from scratch
- Understand every file in the generated project
- Know the purpose of each `npm run` script

---

## Step 1: Create the Project

Vite (pronounced "veet") is a modern build tool. Unlike older tools like Webpack, Vite is extremely fast because it uses native ES modules during development.

Open your terminal and run:

```bash
npm create vite@latest snake-game -- --template react-ts
```

Let's break down this command:

| Part | Meaning |
|------|---------|
| `npm create vite@latest` | Download and run the latest Vite project generator (a "scaffolding" tool) |
| `snake-game` | The name of our project — Vite creates a folder with this name |
| `--` | Separates npm options from the script's options |
| `--template react-ts` | Tells Vite to use the React + TypeScript template |

When it finishes, you'll see:

```
Scaffolding project in /path/snake-game...
Done.
```

Now enter the project and install dependencies:

```bash
cd snake-game
npm install
```

`npm install` reads `package.json` and downloads all listed dependencies (React, TypeScript, Vite plugins, etc.) into a `node_modules/` folder.

## Step 2: Explore the File Structure

Open the `snake-game/` folder. Here's what every file does:

```
snake-game/
├── index.html              ← The SINGLE HTML page (SPA entry point)
├── package.json            ← Project metadata, scripts, and dependencies
├── tsconfig.json           ← Root TypeScript config (just references sub-configs)
├── tsconfig.app.json       ← TS config for the app code (src/)
├── tsconfig.node.json      ← TS config for Node tools (vite.config.ts)
├── vite.config.ts          ← Vite configuration (plugins, build options)
├── eslint.config.js        ← Linting rules
├── public/                 ← Static files served as-is (favicon, etc.)
├── node_modules/           ← Installed dependencies (don't touch this)
└── src/
    ├── main.tsx            ← JavaScript entry point (renders <App/> into the DOM)
    ├── App.tsx             ← Root React component
    ├── App.css             ← Styles for App.tsx
    ├── index.css           ← Global styles (CSS variables, reset)
    └── assets/             ← Images, fonts, etc.
```

### Key File: `index.html`

Open `index.html`. Unlike traditional web pages where each page has its own HTML, a Single Page Application (SPA) has **one** HTML file:

```html
<div id="root"></div>
<script type="module" src="/src/main.tsx"></script>
```

Vite treats `index.html` as the entry point. The `<script type="module">` tag tells the browser to load `main.tsx`, which bootstraps React into the `#root` div.

### Key File: `package.json`

This is the project's control center:

```json
{
  "name": "snake-game",
  "private": true,
  "version": "0.0.0",
  "type": "module",
  "scripts": {
    "dev": "vite",
    "build": "tsc -b && vite build",
    "lint": "eslint .",
    "preview": "vite preview"
  },
  "dependencies": {
    "react": "^19.2.6",
    "react-dom": "^19.2.6"
  },
  "devDependencies": {
    "@vitejs/plugin-react": "^6.0.1",
    "typescript": "~6.0.2",
    "vite": "^8.0.12",
    // ... more dev deps
  }
}
```

| Field | Purpose |
|-------|---------|
| `type: "module"` | Tells Node.js to treat `.js` files as ES modules (using `import`/`export`) |
| `scripts` | Shortcuts for common commands (see below) |
| `dependencies` | Libraries needed at runtime (React, ReactDOM) |
| `devDependencies` | Libraries only needed during development (Vite, TypeScript) |

### The npm Scripts

| Command | What it does |
|---------|-------------|
| `npm run dev` | Starts Vite's dev server with Hot Module Replacement (HMR). Changes appear instantly. |
| `npm run build` | First runs TypeScript checking (`tsc -b`), then creates an optimized production build in `dist/` |
| `npm run preview` | Serves the production build from `dist/` locally to verify it works |
| `npm run lint` | Runs ESLint to check code quality |

## Step 3: Understanding TypeScript Configuration

Our project has three `tsconfig` files. This is a standard Vite pattern:

### `tsconfig.json` — The Root

```json
{
  "files": [],
  "references": [
    { "path": "./tsconfig.app.json" },
    { "path": "./tsconfig.node.json" }
  ]
}
```

This is a **solution file** — it doesn't configure anything itself. It just points to two sub-configs. The `files: []` means "don't compile anything directly."

### `tsconfig.app.json` — For Our Code (src/)

This is where the important settings are:

```json
{
  "compilerOptions": {
    "target": "es2023",
    "lib": ["ES2023", "DOM"],
    "module": "esnext",
    "moduleResolution": "bundler",
    "jsx": "react-jsx",
    "verbatimModuleSyntax": true,
    "noUnusedLocals": true,
    "noUnusedParameters": true,
    "erasableSyntaxOnly": true
  },
  "include": ["src"]
}
```

Key settings explained:

| Setting | What it means |
|---------|---------------|
| `target: "es2023"` | Compile to modern JavaScript (latest features supported) |
| `jsx: "react-jsx"` | Transform JSX using the modern React JSX transform (no need to `import React` in every file) |
| `moduleResolution: "bundler"` | Use Vite's module resolution (more flexible than Node's) |
| `verbatimModuleSyntax: true` | **Important**: you must use `import type` for type-only imports. We'll cover this in Tutorial 02. |
| `erasableSyntaxOnly: true` | Only allow TypeScript syntax that can be erased (removed) during compilation — no `enum`, no `namespace` |
| `noUnusedLocals/Params` | Catch unused variables as errors |

### `tsconfig.node.json` — For Config Files

This config is used for `vite.config.ts` and `eslint.config.js` — files that run in Node.js rather than the browser. It has a different `module` setting because Node needs CommonJS compatibility.

## Step 4: Understanding Vite Configuration

`vite.config.ts`:

```typescript
import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'

export default defineConfig({
  plugins: [react()],
})
```

- `defineConfig()` is a helper that provides TypeScript autocompletion
- The `react()` plugin enables JSX transformation and React-specific optimizations

Later we'll add Vitest configuration here too.

## Step 5: Run the Dev Server

```bash
npm run dev
```

You'll see:

```
  VITE v6.x.x  ready in XXX ms
  ➜  Local:   http://localhost:5173/
```

Open that URL in your browser. You'll see the Vite + React starter page with a counter button. When you edit `src/App.tsx` and save, the page updates instantly — that's HMR.

## Key Takeaways

- **Vite** is the build tool — it serves the app during development and bundles it for production
- **TypeScript** adds type checking on top of JavaScript
- **React** handles the UI components and rendering
- The project uses **project references** (multiple tsconfig files) for clean separation
- `npm run dev` → development, `npm run build` → production

## Next Up

[Tutorial 02: TypeScript Essentials](./02-typescript-essentials.md) — Learn the TypeScript features we'll use throughout the project.

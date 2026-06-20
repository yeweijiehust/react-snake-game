# Snake Game — Tutorial Series

A complete, step-by-step tutorial series that walks through building this Snake Game from scratch. Each tutorial builds on the previous one, explaining prerequisite concepts along the way.

## Prerequisites

Before starting, you should have:

- **Basic programming knowledge** — variables, functions, loops, conditionals
- **Some JavaScript familiarity** — ES6 syntax (`const`/`let`, arrow functions, destructuring)
- **Node.js and npm installed** — we use npm for package management

No prior React, TypeScript, or game development experience is required — everything is explained.

## Tutorials Overview

| # | Tutorial | Topics Covered | Est. Time |
|---|----------|---------------|-----------|
| 01 | [Project Setup](./01-project-setup.md) | Vite, React, TypeScript project creation, file structure, npm scripts | 15 min |
| 02 | [TypeScript Essentials](./02-typescript-essentials.md) | Union types, interfaces, `import type`, generics | 20 min |
| 03 | [React Hooks in Practice](./03-react-hooks.md) | `useState`, `useRef`, `useEffect`, `useCallback`, custom hooks | 30 min |
| 04 | [Game Architecture & File Organization](./04-game-architecture.md) | Separation of concerns, data flow, modular design | 10 min |
| 05 | [Writing a Pure Game Engine](./05-pure-game-engine.md) | Immutable data, collision detection, food generation, speed formula | 30 min |
| 06 | [Rendering with Canvas API](./06-canvas-rendering.md) | 2D context, coordinate system, drawing shapes, glow effects | 25 min |
| 07 | [The Game Loop — requestAnimationFrame](./07-game-loop.md) | Delta time, accumulator pattern, fixed timestep, custom hook | 25 min |
| 08 | [Assembling the Game Component](./08-game-component.md) | Refs vs state, keyboard handling, state machine, restart logic | 35 min |
| 09 | [Storing Data with localStorage](./09-local-storage.md) | Data modeling, CRUD operations, error handling, capping records | 15 min |
| 10 | [Unit Testing with Vitest](./10-unit-testing.md) | Test setup, parameterized tests, mocking browser APIs | 25 min |
| 11 | [Internationalization with React Context](./11-internationalization.md) | Context API, language detection, locale persistence | 25 min |
| 12 | [Polishing & Deployment](./12-polishing-deployment.md) | Modals, CSS animations, production build, deployment | 20 min |

## How to Use This Series

1. **Read sequentially** — tutorials build on each other
2. **Follow along with the code** — each tutorial references the actual project files
3. **Run the commands** — every command is included inline
4. **Check your understanding** — each tutorial ends with key takeaways

## Project Source

The complete project is in the repository root. Each tutorial explains a specific part of it. You can run the game at any time with:

```bash
npm install
npm run dev
```

Happy learning!

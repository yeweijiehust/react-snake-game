# Tutorial 11: Internationalization with React Context

**Goal**: Add Chinese and English language support using React's Context API.

## Prerequisites

- **React Context**: `createContext`, `Context.Provider`, `useContext`
- **The provider pattern**: a wrapper component that makes data available to all descendants
- **Singleton objects**: importing the same object from multiple files always gets the same reference

### Why Not react-i18next?

The popular `react-i18next` library is powerful but adds ~20KB of dependencies. For a two-language game, a custom solution using React Context is simpler, has zero external dependencies, and teaches you how i18n works under the hood.

## Learning Goals

- Design a type-safe translation key interface
- Implement a `LocaleProvider` + `useLocale` hook pattern
- Detect browser language automatically
- Persist user preference in localStorage
- Format dates differently for different locales

---

## 1. Defining the Translation Interface

```typescript
// locales/types.ts
export type Locale = 'en' | 'zh';

export interface TranslationKeys {
  score: string;
  history: string;
  snakeGame: string;
  pressSpaceToStart: string;
  gameOver: string;
  playAgain: string;
  gameHistory: string;
  noGamesYet: string;
  tableNum: string;
  tableScore: string;
  tableDate: string;
}
```

Every UI string in the app gets a key. The interface ensures that:
- Both language dictionaries have **all** required keys
- TypeScript catches missing translations at compile time
- The `t()` function returns a `string` for any valid key

## 2. Building the Dictionaries

```typescript
// locales/en.ts
export const en: TranslationKeys = {
  score: 'Score',
  history: 'History',
  snakeGame: 'Snake Game',
  pressSpaceToStart: 'Press SPACE to Start',
  gameOver: 'Game Over',
  playAgain: 'Play Again',
  // ...
};
```

```typescript
// locales/zh.ts
export const zh: TranslationKeys = {
  score: '分数',
  history: '历史记录',
  snakeGame: '贪吃蛇',
  pressSpaceToStart: '按空格键开始',
  gameOver: '游戏结束',
  playAgain: '再来一局',
  // ...
};
```

Both files export an object that satisfies the `TranslationKeys` interface. If someone adds a new key to the interface without adding translations, TypeScript will error.

## 3. The Locale Provider

```typescript
// hooks/useLocale.tsx
import { createContext, useContext, useState, useEffect, type ReactNode } from 'react';
import type { Locale, TranslationKeys } from '../locales/types';
import { en } from '../locales/en';
import { zh } from '../locales/zh';

const STORAGE_KEY = 'snake-game-locale';
const translations: Record<Locale, TranslationKeys> = { en, zh };

interface LocaleContextValue {
  locale: Locale;
  t: (key: keyof TranslationKeys) => string;
  toggleLocale: () => void;
}

const LocaleContext = createContext<LocaleContextValue | null>(null);
```

The `translations` object is a **lookup map**: given a locale (`'en'` or `'zh'`), it returns the corresponding dictionary. `Record<Locale, TranslationKeys>` ensures both locales exist.

### Language Detection

```typescript
function detectLocale(): Locale {
  try {
    const stored = localStorage.getItem(STORAGE_KEY);
    if (stored === 'en' || stored === 'zh') return stored;
  } catch {}
  return navigator.language.startsWith('zh') ? 'zh' : 'en';
}
```

Priority order:
1. **User preference** (localStorage): if the user previously chose a language, use it
2. **Browser language**: check `navigator.language` (e.g., `'zh-CN'`, `'en-US'`)
3. **Default to English**: if neither matches

### The Provider Component

```typescript
export function LocaleProvider({ children }: { children: ReactNode }) {
  const [locale, setLocale] = useState<Locale>(detectLocale);

  useEffect(() => {
    try { localStorage.setItem(STORAGE_KEY, locale); } catch {}
  }, [locale]);

  const toggleLocale = () => setLocale((prev) => (prev === 'en' ? 'zh' : 'en'));

  const t = (key: keyof TranslationKeys): string => translations[locale][key];

  return (
    <LocaleContext.Provider value={{ locale, t, toggleLocale }}>
      {children}
    </LocaleContext.Provider>
  );
}
```

| Piece | Purpose |
|-------|---------|
| `useState(detectLocale())` | Initialize with detected or stored locale |
| `useEffect` sync | Whenever locale changes, save to localStorage |
| `toggleLocale` | Cycles between 'en' and 'zh' |
| `t(key)` | Looks up the translation string for current locale |

### The Hook

```typescript
export function useLocale(): LocaleContextValue {
  const ctx = useContext(LocaleContext);
  if (!ctx) throw new Error('useLocale must be used within LocaleProvider');
  return ctx;
}
```

The error message is important: if a developer forgets to wrap the app in `<LocaleProvider>`, they get a clear error instead of a confusing `Cannot read properties of null`.

## 4. Wiring It Up

In `App.tsx`:

```typescript
function App() {
  return (
    <LocaleProvider>
      <Game />
    </LocaleProvider>
  );
}
```

Now any component inside `<Game />` can call `useLocale()` to access translations.

## 5. Using Translations in Components

### In `Game.tsx`:

```typescript
const { t, locale, toggleLocale } = useLocale();

// In JSX:
<span className="score">{t('score')}: {score}</span>
<button onClick={toggleLocale}>{locale === 'en' ? '中文' : 'EN'}</button>
<h2 className="ready-title">{t('snakeGame')}</h2>
<p className="ready-hint">{t('pressSpaceToStart')}</p>
```

The toggle button shows:
- `中文` when current locale is English (click to switch to Chinese)
- `EN` when current locale is Chinese (click to switch to English)

### In `HistoryModal.tsx`:

```typescript
const { t, locale } = useLocale();

// Table headers:
<th>{t('tableNum')}</th>
<th>{t('tableScore')}</th>
<th>{t('tableDate')}</th>

// Empty state:
<p className="empty-state">{t('noGamesYet')}</p>
```

## 6. Date Format Localization

Dates need different formatting for each locale:

```typescript
const formatDate = (iso: string) => {
  const d = new Date(iso);
  if (locale === 'zh') {
    // Chinese format: 2026/6/19 14:30
    return `${d.getFullYear()}/${d.getMonth() + 1}/${d.getDate()} ${String(d.getHours()).padStart(2, '0')}:${String(d.getMinutes()).padStart(2, '0')}`;
  }
  // English format: Jun 19, 2:30 PM
  const months = ['Jan','Feb','Mar','Apr','May','Jun','Jul','Aug','Sep','Oct','Nov','Dec'];
  const h12 = d.getHours() % 12 || 12;
  const ampm = d.getHours() >= 12 ? 'PM' : 'AM';
  return `${months[d.getMonth()]} ${d.getDate()}, ${h12}:${String(d.getMinutes()).padStart(2, '0')} ${ampm}`;
};
```

| Locale | Input (ISO) | Display |
|--------|-------------|---------|
| English | `2026-06-19T06:30:00.000Z` | `Jun 19, 2:30 PM` |
| Chinese | `2026-06-19T06:30:00.000Z` | `2026/6/19 14:30` |

## Key Takeaways

| Concept | Implementation |
|---------|---------------|
| Type-safe translations | `TranslationKeys` interface ensures all keys exist in both locales |
| Context Provider | `<LocaleProvider>` wraps the app and provides `{ t, locale, toggleLocale }` |
| Language detection | `navigator.language` → `startsWith('zh')` → zh, else en |
| Persistence | `useEffect` saves preference to localStorage on change |
| Date localization | Conditional formatting based on current locale string |

## Next Up

[Tutorial 12: Polishing & Deployment](./12-polishing-deployment.md) — Final touches and deploying the game.

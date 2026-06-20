# Tutorial 09: Storing Data with localStorage

**Goal**: Save and retrieve game records using the browser's `localStorage` API.

## Prerequisites

- **JSON** (JavaScript Object Notation): a text format for representing structured data. `JSON.stringify()` converts an object to a string, `JSON.parse()` converts a string back to an object.
- **try/catch**: error handling in JavaScript
- **Browser storage concepts**: cookies vs localStorage vs sessionStorage

### localStorage vs Alternatives

| Feature | localStorage | sessionStorage | Cookies |
|---------|-------------|----------------|---------|
| Persists after tab close? | ✅ Yes | ❌ No | ✅ Yes (with expiry) |
| Sent to server? | ❌ No | ❌ No | ✅ Yes (every request) |
| Typical capacity | 5–10 MB | 5–10 MB | 4 KB |
| API | Synchronous | Synchronous | Complex |

For game history, localStorage is the right choice: we want persistence, don't need server access, and the data is small.

## Learning Goals

- Read and write structured data with localStorage
- Handle corrupted data gracefully
- Implement a capped record list
- Understand the data model

---

## 1. The Data Model

```typescript
// storage.ts
export interface GameRecord {
  score: number;
  date: string;  // ISO 8601 format: "2026-06-19T10:30:00.000Z"
}
```

Each record stores:
- `score`: the player's score (number of foods eaten)
- `date`: an ISO timestamp string, created with `new Date().toISOString()`

The ISO format (`YYYY-MM-DDTHH:mm:ss.sssZ`) is ideal for storage because it's:
- **Unambiguous**: no confusion between MM/DD/YY and DD/MM/YY
- **Sortable**: alphabetical sort equals chronological sort
- **Parseable**: any modern language can parse it
- **Timezone-aware**: the `Z` (Zulu/UTC) or offset makes it unambiguous

## 2. Reading Records

```typescript
const HISTORY_KEY = 'snake-game-history';

export function getHistory(): GameRecord[] {
  try {
    const raw = localStorage.getItem(HISTORY_KEY);
    return raw ? JSON.parse(raw) : [];
  } catch {
    return [];
  }
}
```

What happens:

1. `localStorage.getItem('snake-game-history')` returns either:
   - A string (e.g., `'[{"score":5,"date":"..."}]'`)
   - `null` if the key doesn't exist
2. If `null`, return `[]` — no records yet
3. If a string, parse it with `JSON.parse()`
4. If parsing fails (corrupted data), `catch` returns `[]`

### Why try/catch?

localStorage operations can throw for several reasons:
- **Quota exceeded**: the user has filled their localStorage
- **Corrupted data**: a previous `setItem` was interrupted, leaving invalid JSON
- **Private browsing**: some browsers restrict localStorage in private mode

Without the `try/catch`, a corrupted history would crash the game.

## 3. Saving Records

```typescript
const MAX_RECORDS = 20;

export function saveRecord(score: number): void {
  const history = getHistory();

  // Prepend the new record
  history.unshift({ score, date: new Date().toISOString() });

  // Enforce the cap
  if (history.length > MAX_RECORDS) {
    history.length = MAX_RECORDS;  // Truncates to first 20 elements
  }

  localStorage.setItem(HISTORY_KEY, JSON.stringify(history));
}
```

Step by step:

1. `getHistory()` reads existing records (or returns `[]`)
2. `history.unshift(...)` adds the new record to the **front** — most recent first
3. If we have more than 20 records, `history.length = MAX_RECORDS` truncates the array (removes oldest entries)
4. `JSON.stringify(history)` converts the array to a JSON string
5. `localStorage.setItem()` writes the string

### Why `history.length = MAX_RECORDS`?

Setting `array.length` to a smaller value truncates the array from the end. This is a neat, readable way to keep only the first 20 elements.

```javascript
const arr = [1, 2, 3, 4, 5];
arr.length = 3;
// arr is now [1, 2, 3]
```

## 4. Storage Internals

What actually gets written to localStorage:

```
Key:   snake-game-history
Value: [
         {"score":12,"date":"2026-06-20T10:30:00.000Z"},
         {"score":8, "date":"2026-06-20T09:15:00.000Z"},
         {"score":5, "date":"2026-06-19T18:00:00.000Z"}
       ]
```

You can inspect this yourself in any browser's DevTools → Application → Local Storage.

## Key Takeaways

- **Simple CRUD**: `getItem` → `JSON.parse` to read, `JSON.stringify` → `setItem` to write
- **Newest first**: `unshift` prepends the latest record
- **20-record cap**: `history.length = MAX_RECORDS` truncates the array
- **Error resilience**: `try/catch` handles corrupted data and quota errors gracefully
- **ISO dates**: store in UTC ISO format, format for display separately

## Next Up

[Tutorial 10: Unit Testing with Vitest](./10-unit-testing.md) — Writing automated tests for game logic and storage.

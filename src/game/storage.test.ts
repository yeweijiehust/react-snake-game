import { describe, it, expect, beforeEach, vi } from 'vitest';
import { getHistory, saveRecord } from './storage';

interface Store {
  [key: string]: string;
}

beforeEach(() => {
  const store: Store = {};
  const mock: Storage = {
    getItem: (key: string) => store[key] ?? null,
    setItem: (key: string, value: string) => { store[key] = value; },
    removeItem: (key: string) => { delete store[key]; },
    clear: () => { for (const k in store) delete store[k]; },
    get length() { return Object.keys(store).length; },
    key: (index: number) => Object.keys(store)[index] ?? null,
  };
  vi.stubGlobal('localStorage', mock);
});

describe('getHistory', () => {
  it('returns empty array when no records exist', () => {
    expect(getHistory()).toEqual([]);
  });

  it('returns empty array on corrupted data', () => {
    localStorage.setItem('snake-game-history', 'not-json');
    expect(getHistory()).toEqual([]);
  });
});

describe('saveRecord', () => {
  it('saves and retrieves a record', () => {
    saveRecord(5);
    const history = getHistory();
    expect(history).toHaveLength(1);
    expect(history[0].score).toBe(5);
    expect(history[0].date).toBeDefined();
  });

  it('prepends newest records to front', () => {
    saveRecord(1);
    saveRecord(2);
    const history = getHistory();
    expect(history[0].score).toBe(2);
    expect(history[1].score).toBe(1);
  });

  it('caps at 20 records', () => {
    for (let i = 0; i < 25; i++) {
      saveRecord(i);
    }
    const history = getHistory();
    expect(history).toHaveLength(20);
    expect(history[0].score).toBe(24);
    expect(history[19].score).toBe(5);
  });
});

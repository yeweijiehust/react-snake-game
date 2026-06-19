const HISTORY_KEY = 'snake-game-history';
const MAX_RECORDS = 20;

export interface GameRecord {
  score: number;
  date: string;
}

export function getHistory(): GameRecord[] {
  try {
    const raw = localStorage.getItem(HISTORY_KEY);
    return raw ? JSON.parse(raw) : [];
  } catch {
    return [];
  }
}

export function saveRecord(score: number): void {
  const history = getHistory();
  history.unshift({ score, date: new Date().toISOString() });
  if (history.length > MAX_RECORDS) {
    history.length = MAX_RECORDS;
  }
  localStorage.setItem(HISTORY_KEY, JSON.stringify(history));
}

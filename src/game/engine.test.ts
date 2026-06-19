import { describe, it, expect } from 'vitest';
import {
  createInitialSnake,
  moveSnake,
  growSnake,
  checkWallCollision,
  checkSelfCollision,
  generateFood,
  isOppositeDirection,
  getTickInterval,
} from './engine';
import { GRID_COLS, GRID_ROWS, INITIAL_SNAKE_LENGTH, INITIAL_TICK, MIN_TICK } from './constants';
import type { Direction, Position } from './types';

describe('createInitialSnake', () => {
  it('creates snake of correct length', () => {
    const snake = createInitialSnake();
    expect(snake).toHaveLength(INITIAL_SNAKE_LENGTH);
  });

  it('starts from center heading right', () => {
    const snake = createInitialSnake();
    const centerY = Math.floor(GRID_ROWS / 2);
    const centerX = Math.floor(GRID_COLS / 2);
    expect(snake[0]).toEqual({ x: centerX, y: centerY });
    expect(snake[1]).toEqual({ x: centerX - 1, y: centerY });
    expect(snake[2]).toEqual({ x: centerX - 2, y: centerY });
  });
});

describe('moveSnake', () => {
  const snake: Position[] = [
    { x: 5, y: 5 },
    { x: 4, y: 5 },
    { x: 3, y: 5 },
  ];

  it('moves RIGHT', () => {
    const result = moveSnake(snake, 'RIGHT');
    expect(result).toHaveLength(3);
    expect(result[0]).toEqual({ x: 6, y: 5 });
    expect(result[1]).toEqual({ x: 5, y: 5 });
    expect(result[2]).toEqual({ x: 4, y: 5 });
  });

  it('moves LEFT', () => {
    const result = moveSnake(snake, 'LEFT');
    expect(result[0]).toEqual({ x: 4, y: 5 });
    expect(result[1]).toEqual({ x: 5, y: 5 });
    expect(result[2]).toEqual({ x: 4, y: 5 });
  });

  it('moves UP', () => {
    const result = moveSnake(snake, 'UP');
    expect(result[0]).toEqual({ x: 5, y: 4 });
    expect(result[1]).toEqual({ x: 5, y: 5 });
    expect(result[2]).toEqual({ x: 4, y: 5 });
  });

  it('moves DOWN', () => {
    const result = moveSnake(snake, 'DOWN');
    expect(result[0]).toEqual({ x: 5, y: 6 });
    expect(result[1]).toEqual({ x: 5, y: 5 });
    expect(result[2]).toEqual({ x: 4, y: 5 });
  });

  it('does not mutate original snake', () => {
    const original = snake.map((s) => ({ ...s }));
    moveSnake(snake, 'RIGHT');
    expect(snake).toEqual(original);
  });
});

describe('growSnake', () => {
  const snake: Position[] = [
    { x: 5, y: 5 },
    { x: 4, y: 5 },
    { x: 3, y: 5 },
  ];

  it('adds new head without removing tail', () => {
    const result = growSnake(snake, 'RIGHT');
    expect(result).toHaveLength(4);
    expect(result[0]).toEqual({ x: 6, y: 5 });
    expect(result[1]).toEqual({ x: 5, y: 5 });
    expect(result[2]).toEqual({ x: 4, y: 5 });
    expect(result[3]).toEqual({ x: 3, y: 5 });
  });
});

describe('checkWallCollision', () => {
  it('detects left wall', () => {
    expect(checkWallCollision({ x: -1, y: 5 })).toBe(true);
  });

  it('detects right wall', () => {
    expect(checkWallCollision({ x: GRID_COLS, y: 5 })).toBe(true);
  });

  it('detects top wall', () => {
    expect(checkWallCollision({ x: 5, y: -1 })).toBe(true);
  });

  it('detects bottom wall', () => {
    expect(checkWallCollision({ x: 5, y: GRID_ROWS })).toBe(true);
  });

  it('returns false for valid position on edge', () => {
    expect(checkWallCollision({ x: 0, y: 0 })).toBe(false);
    expect(checkWallCollision({ x: GRID_COLS - 1, y: GRID_ROWS - 1 })).toBe(false);
  });

  it('returns false for interior position', () => {
    expect(checkWallCollision({ x: 5, y: 5 })).toBe(false);
  });
});

describe('checkSelfCollision', () => {
  it('detects collision with body', () => {
    const body: Position[] = [
      { x: 4, y: 5 },
      { x: 3, y: 5 },
    ];
    expect(checkSelfCollision({ x: 4, y: 5 }, body)).toBe(true);
  });

  it('returns false when no collision', () => {
    const body: Position[] = [
      { x: 4, y: 5 },
      { x: 3, y: 5 },
    ];
    expect(checkSelfCollision({ x: 6, y: 5 }, body)).toBe(false);
  });

  it('returns false for empty body', () => {
    expect(checkSelfCollision({ x: 1, y: 1 }, [])).toBe(false);
  });
});

describe('generateFood', () => {
  it('returns position not occupied by snake', () => {
    const snake: Position[] = [
      { x: 5, y: 5 },
      { x: 4, y: 5 },
      { x: 3, y: 5 },
    ];
    const food = generateFood(snake);
    const isOnSnake = snake.some((s) => s.x === food.x && s.y === food.y);
    expect(isOnSnake).toBe(false);
  });

  it('returns position within grid bounds', () => {
    const snake = createInitialSnake();
    for (let i = 0; i < 50; i++) {
      const food = generateFood(snake);
      expect(food.x).toBeGreaterThanOrEqual(0);
      expect(food.x).toBeLessThan(GRID_COLS);
      expect(food.y).toBeGreaterThanOrEqual(0);
      expect(food.y).toBeLessThan(GRID_ROWS);
    }
  });
});

describe('isOppositeDirection', () => {
  const pairs: [Direction, Direction][] = [
    ['UP', 'DOWN'],
    ['DOWN', 'UP'],
    ['LEFT', 'RIGHT'],
    ['RIGHT', 'LEFT'],
  ];

  it.each(pairs)('returns true for %s -> %s', (a, b) => {
    expect(isOppositeDirection(a, b)).toBe(true);
  });

  const nonPairs: [Direction, Direction][] = [
    ['UP', 'LEFT'],
    ['UP', 'RIGHT'],
    ['DOWN', 'LEFT'],
    ['DOWN', 'RIGHT'],
    ['LEFT', 'UP'],
    ['LEFT', 'DOWN'],
    ['RIGHT', 'UP'],
    ['RIGHT', 'DOWN'],
    ['UP', 'UP'],
    ['DOWN', 'DOWN'],
    ['LEFT', 'LEFT'],
    ['RIGHT', 'RIGHT'],
  ];

  it.each(nonPairs)('returns false for %s -> %s', (a, b) => {
    expect(isOppositeDirection(a, b)).toBe(false);
  });
});

describe('getTickInterval', () => {
  it('returns initial tick for score 0', () => {
    expect(getTickInterval(0)).toBe(INITIAL_TICK);
  });

  it('no speedup before 5 foods', () => {
    expect(getTickInterval(4)).toBe(INITIAL_TICK);
  });

  it('reduces after 5 foods', () => {
    expect(getTickInterval(5)).toBe(INITIAL_TICK - 10);
  });

  it('reduces after 10 foods', () => {
    expect(getTickInterval(10)).toBe(INITIAL_TICK - 20);
  });

  it('does not go below minimum', () => {
    const maxSpeedUps = Math.ceil((INITIAL_TICK - MIN_TICK) / 10) * 5;
    expect(getTickInterval(maxSpeedUps)).toBe(MIN_TICK);
    expect(getTickInterval(maxSpeedUps + 100)).toBe(MIN_TICK);
  });
});

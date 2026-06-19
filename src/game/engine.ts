import type { Direction, Position } from './types';
import {
  GRID_COLS,
  GRID_ROWS,
  INITIAL_SNAKE_LENGTH,
  INITIAL_TICK,
  MIN_TICK,
  TICK_DECREMENT,
  FOODS_PER_SPEEDUP,
} from './constants';

export function createInitialSnake(): Position[] {
  const startY = Math.floor(GRID_ROWS / 2);
  const startX = Math.floor(GRID_COLS / 2);
  const snake: Position[] = [];
  for (let i = 0; i < INITIAL_SNAKE_LENGTH; i++) {
    snake.push({ x: startX - i, y: startY });
  }
  return snake;
}

export function moveSnake(snake: Position[], direction: Direction): Position[] {
  const head = snake[0];
  const newHead = { ...head };
  switch (direction) {
    case 'UP': newHead.y -= 1; break;
    case 'DOWN': newHead.y += 1; break;
    case 'LEFT': newHead.x -= 1; break;
    case 'RIGHT': newHead.x += 1; break;
  }
  return [newHead, ...snake.slice(0, -1)];
}

export function growSnake(snake: Position[], direction: Direction): Position[] {
  const head = snake[0];
  const newHead = { ...head };
  switch (direction) {
    case 'UP': newHead.y -= 1; break;
    case 'DOWN': newHead.y += 1; break;
    case 'LEFT': newHead.x -= 1; break;
    case 'RIGHT': newHead.x += 1; break;
  }
  return [newHead, ...snake];
}

export function checkWallCollision(head: Position): boolean {
  return head.x < 0 || head.x >= GRID_COLS || head.y < 0 || head.y >= GRID_ROWS;
}

export function checkSelfCollision(head: Position, body: Position[]): boolean {
  return body.some((seg) => seg.x === head.x && seg.y === head.y);
}

export function generateFood(snake: Position[]): Position {
  const occupied = new Set(snake.map((p) => `${p.x},${p.y}`));
  const available: Position[] = [];
  for (let x = 0; x < GRID_COLS; x++) {
    for (let y = 0; y < GRID_ROWS; y++) {
      if (!occupied.has(`${x},${y}`)) {
        available.push({ x, y });
      }
    }
  }
  return available[Math.floor(Math.random() * available.length)];
}

export function isOppositeDirection(current: Direction, next: Direction): boolean {
  return (
    (current === 'UP' && next === 'DOWN') ||
    (current === 'DOWN' && next === 'UP') ||
    (current === 'LEFT' && next === 'RIGHT') ||
    (current === 'RIGHT' && next === 'LEFT')
  );
}

export function getTickInterval(score: number): number {
  const speedUps = Math.floor(score / FOODS_PER_SPEEDUP);
  return Math.max(MIN_TICK, INITIAL_TICK - speedUps * TICK_DECREMENT);
}

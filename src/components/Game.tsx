import { useEffect, useRef, useState, useCallback } from 'react';
import type { Direction, GameStatus, Position } from '../game/types';
import {
  CANVAS_WIDTH,
  CANVAS_HEIGHT,
  CELL_SIZE,
  COLORS,
  GRID_COLS,
  GRID_ROWS,
} from '../game/constants';
import {
  createInitialSnake,
  moveSnake,
  growSnake,
  checkWallCollision,
  checkSelfCollision,
  generateFood,
  isOppositeDirection,
  getTickInterval,
} from '../game/engine';
import { useGameLoop } from '../hooks/useGameLoop';
import { saveRecord } from '../game/storage';
import { HistoryModal } from './HistoryModal';
import { useLocale } from '../hooks/useLocale';

export function Game() {
  const { t, locale, toggleLocale } = useLocale();
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const snakeRef = useRef<Position[]>(createInitialSnake());
  const directionRef = useRef<Direction>('RIGHT');
  const nextDirectionRef = useRef<Direction>('RIGHT');
  const foodRef = useRef<Position>(generateFood(snakeRef.current));

  const [score, setScore] = useState(0);
  const [gameStatus, setGameStatus] = useState<GameStatus>('READY');
  const [showHistory, setShowHistory] = useState(false);

  const gameActiveRef = useRef(gameStatus === 'PLAYING');
  gameActiveRef.current = gameStatus === 'PLAYING';
  const gameStatusRef = useRef(gameStatus);
  gameStatusRef.current = gameStatus;

  const draw = useCallback(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    const snake = snakeRef.current;
    const food = foodRef.current;

    ctx.fillStyle = COLORS.BACKGROUND;
    ctx.fillRect(0, 0, CANVAS_WIDTH, CANVAS_HEIGHT);

    ctx.strokeStyle = COLORS.GRID_LINE;
    ctx.lineWidth = 0.5;
    for (let x = 1; x < GRID_COLS; x++) {
      ctx.beginPath();
      ctx.moveTo(x * CELL_SIZE, 0);
      ctx.lineTo(x * CELL_SIZE, CANVAS_HEIGHT);
      ctx.stroke();
    }
    for (let y = 1; y < GRID_ROWS; y++) {
      ctx.beginPath();
      ctx.moveTo(0, y * CELL_SIZE);
      ctx.lineTo(CANVAS_WIDTH, y * CELL_SIZE);
      ctx.stroke();
    }

    ctx.shadowColor = COLORS.FOOD_GLOW;
    ctx.shadowBlur = 10;
    ctx.fillStyle = COLORS.FOOD;
    ctx.beginPath();
    ctx.arc(
      food.x * CELL_SIZE + CELL_SIZE / 2,
      food.y * CELL_SIZE + CELL_SIZE / 2,
      CELL_SIZE / 2 - 3,
      0,
      Math.PI * 2
    );
    ctx.fill();
    ctx.shadowBlur = 0;

    snake.forEach((seg, i) => {
      const padding = 1;
      if (i === 0) {
        ctx.fillStyle = COLORS.SNAKE_HEAD;
      } else {
        ctx.fillStyle = COLORS.SNAKE_BODY;
      }
      ctx.fillRect(
        seg.x * CELL_SIZE + padding,
        seg.y * CELL_SIZE + padding,
        CELL_SIZE - padding * 2,
        CELL_SIZE - padding * 2
      );

      if (i === 0) {
        ctx.fillStyle = '#fff';
        const eyeSize = 3;
        const dir = directionRef.current;
        const cx = seg.x * CELL_SIZE + CELL_SIZE / 2;
        const cy = seg.y * CELL_SIZE + CELL_SIZE / 2;
        const offset = 5;
        const eyeOffset = 4;

        let e1x: number, e1y: number, e2x: number, e2y: number;
        if (dir === 'RIGHT') {
          e1x = cx + offset; e1y = cy - eyeOffset;
          e2x = cx + offset; e2y = cy + eyeOffset;
        } else if (dir === 'LEFT') {
          e1x = cx - offset; e1y = cy - eyeOffset;
          e2x = cx - offset; e2y = cy + eyeOffset;
        } else if (dir === 'UP') {
          e1x = cx - eyeOffset; e1y = cy - offset;
          e2x = cx + eyeOffset; e2y = cy - offset;
        } else {
          e1x = cx - eyeOffset; e1y = cy + offset;
          e2x = cx + eyeOffset; e2y = cy + offset;
        }

        ctx.beginPath();
        ctx.arc(e1x, e1y, eyeSize, 0, Math.PI * 2);
        ctx.fill();
        ctx.beginPath();
        ctx.arc(e2x, e2y, eyeSize, 0, Math.PI * 2);
        ctx.fill();
      }
    });
  }, []);

  useEffect(() => {
    draw();
  }, [draw, gameStatus]);

  const onTick = useCallback(() => {
    if (!gameActiveRef.current) return;

    const currentDir = directionRef.current;
    const nextDir = nextDirectionRef.current;
    const dirToUse = isOppositeDirection(currentDir, nextDir)
      ? currentDir
      : nextDir;
    directionRef.current = dirToUse;

    const snake = snakeRef.current;
    const food = foodRef.current;

    const head = snake[0];
    let newHeadX = head.x;
    let newHeadY = head.y;
    switch (dirToUse) {
      case 'UP': newHeadY -= 1; break;
      case 'DOWN': newHeadY += 1; break;
      case 'LEFT': newHeadX -= 1; break;
      case 'RIGHT': newHeadX += 1; break;
    }

    const willEat = newHeadX === food.x && newHeadY === food.y;

    const newSnake = willEat
      ? growSnake(snake, dirToUse)
      : moveSnake(snake, dirToUse);

    const newHead = newSnake[0];

    if (
      checkWallCollision(newHead) ||
      checkSelfCollision(newHead, newSnake.slice(1))
    ) {
      setGameStatus('GAME_OVER');
      draw();
      return;
    }

    snakeRef.current = newSnake;

    if (willEat) {
      foodRef.current = generateFood(newSnake);
      setScore((prev) => prev + 1);
    }

    draw();
  }, [draw]);

  const tickInterval = getTickInterval(score);

  useGameLoop(onTick, tickInterval, gameActiveRef.current);

  const restart = useCallback(() => {
    snakeRef.current = createInitialSnake();
    directionRef.current = 'RIGHT';
    nextDirectionRef.current = 'RIGHT';
    foodRef.current = generateFood(snakeRef.current);
    setScore(0);
    setGameStatus('PLAYING');
    draw();
  }, [draw]);

  const restartRef = useRef(restart);
  restartRef.current = restart;

  const prevStatusRef = useRef(gameStatus);
  useEffect(() => {
    if (gameStatus === 'GAME_OVER' && prevStatusRef.current === 'PLAYING') {
      saveRecord(score);
    }
    prevStatusRef.current = gameStatus;
  }, [gameStatus, score]);

  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if (gameActiveRef.current) {
        let dir: Direction | null = null;
        switch (e.key) {
          case 'ArrowUp': case 'w': case 'W': dir = 'UP'; break;
          case 'ArrowDown': case 's': case 'S': dir = 'DOWN'; break;
          case 'ArrowLeft': case 'a': case 'A': dir = 'LEFT'; break;
          case 'ArrowRight': case 'd': case 'D': dir = 'RIGHT'; break;
        }
        if (
          dir &&
          !isOppositeDirection(directionRef.current, dir)
        ) {
          nextDirectionRef.current = dir;
        }
      } else if (gameStatusRef.current === 'GAME_OVER') {
        if (e.key === ' ' || e.key === 'Enter') {
          restartRef.current();
        }
      } else if (gameStatusRef.current === 'READY') {
        if (e.key === ' ') {
          e.preventDefault();
          setGameStatus('PLAYING');
        }
      }
    };

    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, []);

  return (
    <div className="game-container">
      <div className="game-header">
        <button className="locale-btn" onClick={toggleLocale}>
          {locale === 'en' ? '中文' : 'EN'}
        </button>
        <span className="score">{t('score')}: {score}</span>
        <button className="history-btn" onClick={() => setShowHistory(true)}>
          {t('history')}
        </button>
      </div>
      <div className="canvas-wrapper">
        <canvas
          ref={canvasRef}
          width={CANVAS_WIDTH}
          height={CANVAS_HEIGHT}
        />
        {gameStatus === 'READY' && (
          <div className="overlay">
            <h2 className="ready-title">{t('snakeGame')}</h2>
            <p className="ready-hint">{t('pressSpaceToStart')}</p>
          </div>
        )}
        {gameStatus === 'GAME_OVER' && (
          <div className="overlay">
            <h2 className="gameover-title">{t('gameOver')}</h2>
            <p className="gameover-score">{t('score')}: {score}</p>
            <button className="restart-btn" onClick={restart} autoFocus>
              {t('playAgain')}
            </button>
          </div>
        )}
      </div>
      {showHistory && <HistoryModal onClose={() => setShowHistory(false)} />}
    </div>
  );
}

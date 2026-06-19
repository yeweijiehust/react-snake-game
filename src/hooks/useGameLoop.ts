import { useEffect, useRef } from 'react';

export function useGameLoop(
  callback: () => void,
  tickInterval: number,
  active: boolean
) {
  const callbackRef = useRef(callback);
  callbackRef.current = callback;

  useEffect(() => {
    if (!active) return;

    let lastTime = 0;
    let accumulator = 0;
    let rafId: number;

    const loop = (time: number) => {
      if (!lastTime) lastTime = time;
      const delta = time - lastTime;
      lastTime = time;
      accumulator += delta;

      while (accumulator >= tickInterval) {
        callbackRef.current();
        accumulator -= tickInterval;
      }

      rafId = requestAnimationFrame(loop);
    };

    rafId = requestAnimationFrame(loop);
    return () => cancelAnimationFrame(rafId);
  }, [tickInterval, active]);
}

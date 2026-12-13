// The frame loop: caps the frame rate, pauses while the tab is hidden,
// and passes the elapsed time in seconds to the frame callback.
// Hidden time is not counted, so the scene carries on where it left off.

export interface LoopOptions {
  maxFps: number;
  onFrame: (elapsed: number) => void;
}

export interface Loop {
  start(): void;
  stop(): void;
}

// Lets a frame through a couple of milliseconds early, so a 20 fps cap on a
// 60 Hz screen lands on every third screen refresh instead of every fourth.
const SLACK_MS = 2;

export function createLoop({ maxFps, onFrame }: LoopOptions): Loop {
  const interval = 1000 / Math.max(1, maxFps);
  let wanted = false;
  let rafId = 0;
  let elapsed = 0;
  let lastTick = -1;
  let lastFrame = -Infinity;

  function tick(now: number): void {
    rafId = requestAnimationFrame(tick);
    if (lastTick >= 0) elapsed += (now - lastTick) / 1000;
    lastTick = now;
    if (now - lastFrame >= interval - SLACK_MS) {
      lastFrame = now;
      onFrame(elapsed);
    }
  }

  function run(): void {
    if (rafId !== 0) return;
    // Start timing fresh so paused time is skipped.
    lastTick = -1;
    lastFrame = -Infinity;
    rafId = requestAnimationFrame(tick);
  }

  function halt(): void {
    if (rafId === 0) return;
    cancelAnimationFrame(rafId);
    rafId = 0;
  }

  function onVisibility(): void {
    if (document.hidden) halt();
    else if (wanted) run();
  }

  return {
    start() {
      if (wanted) return;
      wanted = true;
      document.addEventListener('visibilitychange', onVisibility);
      if (!document.hidden) run();
    },
    stop() {
      wanted = false;
      document.removeEventListener('visibilitychange', onVisibility);
      halt();
    },
  };
}

// Entry point for the page.
// Sets up the ASCII backdrop canvas behind the content.
// For Phase 1 it draws a test cube; the lakeside scene replaces it in Phase 2.

import { AsciiRenderer } from './ascii/renderer';
import { createTestCube } from './scene/test-cube';

function startBackdrop(): void {
  const canvas = document.createElement('canvas');
  canvas.className = 'ascii-canvas';
  // Decoration only, so screen readers skip it.
  canvas.setAttribute('aria-hidden', 'true');
  document.body.prepend(canvas);

  // Phones get bigger characters and a lower frame rate (refined in Phase 5).
  const isPhone = window.matchMedia('(pointer: coarse)').matches;

  const { scene, camera, update } = createTestCube();
  const renderer = AsciiRenderer.create(canvas, scene, camera, {
    settings: isPhone ? { charSize: 9, maxFps: 12 } : { charSize: 12, maxFps: 25 },
    update,
    onFirstFrame: () => canvas.classList.add('is-ready'),
  });

  if (!renderer) {
    // No WebGL: keep the plain dark background.
    canvas.remove();
    return;
  }
  renderer.start();
}

startBackdrop();

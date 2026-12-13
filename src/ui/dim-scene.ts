// Dims the scene once the visitor scrolls past the intro, so the panels
// stay easy to read, and brightens it again back at the top. It only
// toggles a class: the CSS fades the canvas with opacity, so scene colors
// are never changed and no style attribute is written.
//
// This reads the intro's position directly on scroll (at most once per
// frame) instead of using an IntersectionObserver margin: browsers ignore
// observer margins when the page runs inside a cross-origin frame (such as
// an editor's preview panel), so the same page dimmed at different points.

// The scene stays bright while the intro still covers at least this share
// of the screen height.
export const INTRO_BRIGHT_SHARE = 1 / 3;

export function isPastIntro(introBottom: number, viewportHeight: number): boolean {
  return introBottom < viewportHeight * INTRO_BRIGHT_SHARE;
}

export function dimSceneAfterIntro(canvas: HTMLElement): void {
  const intro = document.getElementById('intro');
  if (!intro) return;

  let queued = false;
  function update(): void {
    queued = false;
    const past = isPastIntro(intro?.getBoundingClientRect().bottom ?? 0, window.innerHeight);
    canvas.classList.toggle('is-dim', past);
  }
  function queue(): void {
    if (queued) return;
    queued = true;
    requestAnimationFrame(update);
  }

  // Scroll covers normal scrolling, section links and a #hash on load;
  // the others cover resizing and pages restored from the back button.
  window.addEventListener('scroll', queue, { passive: true });
  window.addEventListener('resize', queue, { passive: true });
  window.addEventListener('hashchange', queue);
  window.addEventListener('pageshow', queue);
  update();
}

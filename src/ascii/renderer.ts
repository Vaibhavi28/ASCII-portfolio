// Draws any Three.js scene as ASCII characters on a 2D canvas.
//
// How it works, once per frame:
// 1. Render the scene into a small hidden image (a few pixels per character cell).
// 2. Read those pixels back.
// 3. Average each cell's pixels to get one brightness and color.
// 4. Brightness picks the character from the ramp, color picks a palette bucket.
// 5. Draw all characters of one bucket together, so the fill color only
//    changes once per bucket instead of once per character.

import * as THREE from 'three';
import {
  BUCKET_COUNT,
  COLORS,
  DEFAULT_PALETTE,
  bucketFor,
  buildBucketColors,
  cleanRgb,
  type PaletteColors,
  type Rgb,
} from './palette';

export interface AsciiSettings {
  /** Character height in CSS pixels. */
  charSize: number;
  /** Hidden-image pixels per cell side. */
  sampleSize: number;
  /** Characters from darkest to brightest. The first one is never drawn. */
  ramp: string;
  palette: PaletteColors;
  /** Highest frames per second to draw. */
  maxFps: number;
}

export const DEFAULT_SETTINGS: AsciiSettings = {
  charSize: 12,
  sampleSize: 2,
  ramp: ' .:-=+*#%@',
  palette: DEFAULT_PALETTE,
  maxFps: 25,
};

/** Called before each drawn frame with the seconds since the last one. */
export type UpdateFn = (dtSeconds: number) => void;

export interface AsciiOptions {
  settings?: Partial<AsciiSettings>;
  update?: UpdateFn;
  /** Called once, right after the first frame has been drawn. */
  onFirstFrame?: () => void;
}

const FONT_STACK = '"JetBrains Mono", ui-monospace, monospace';
const LINE_HEIGHT = 1.2;
// Longest gap counted as one frame, so a long stall does not make the scene jump.
const MAX_DT = 0.1;

function clamp(n: number, lo: number, hi: number): number {
  return Number.isFinite(n) ? Math.min(hi, Math.max(lo, n)) : lo;
}

// Force every setting into a safe range so bad values cannot freeze the page.
function cleanSettings(input: Partial<AsciiSettings> | undefined): AsciiSettings {
  const s = { ...DEFAULT_SETTINGS, ...input };
  const ramp = Array.from(s.ramp).slice(0, 64);
  return {
    charSize: clamp(s.charSize, 6, 32),
    sampleSize: Math.round(clamp(s.sampleSize, 1, 4)),
    ramp: ramp.length >= 2 ? ramp.join('') : DEFAULT_SETTINGS.ramp,
    palette: {
      greyLow: cleanRgb(s.palette.greyLow),
      greyHigh: cleanRgb(s.palette.greyHigh),
      cool: cleanRgb(s.palette.cool),
      accent: cleanRgb(s.palette.accent),
    },
    maxFps: clamp(s.maxFps, 1, 60),
  };
}

export class AsciiRenderer {
  private readonly canvas: HTMLCanvasElement;
  private readonly ctx: CanvasRenderingContext2D;
  private readonly gl: THREE.WebGLRenderer;
  private readonly target: THREE.WebGLRenderTarget;
  private readonly scene: THREE.Scene;
  private readonly camera: THREE.Camera;
  private readonly update: UpdateFn | undefined;
  private onFirstFrame: (() => void) | undefined;

  private readonly settings: AsciiSettings;
  private readonly rampChars: string[];
  private bucketColors: string[];
  private readonly font: string;

  // Grid layout, recomputed on resize.
  private cellW = 0;
  private cellH = 0;
  private cols = 0;
  private rows = 0;
  private dpr = 1;

  // Buffers reused every frame.
  private pixels = new Uint8Array(0);
  private cellChar = new Uint8Array(0);
  private bucketCells: Int32Array[] = [];
  private readonly bucketCounts = new Int32Array(BUCKET_COUNT);

  // Loop state.
  private running = false;
  private rafId = 0;
  private lastFrame = -1;
  private needsResize = true;
  private disposed = false;

  private readonly onResize = (): void => {
    this.needsResize = true;
  };

  private readonly onVisibility = (): void => {
    if (document.hidden) {
      this.cancelFrame();
    } else if (this.running) {
      this.lastFrame = -1;
      this.requestFrame();
    }
  };

  private readonly tick = (now: number): void => {
    this.rafId = 0;
    if (!this.running || document.hidden) return;
    this.requestFrame();

    const interval = 1000 / this.settings.maxFps;
    if (this.lastFrame < 0) {
      this.lastFrame = now - interval;
    }
    const elapsed = now - this.lastFrame;
    if (elapsed < interval) return;

    // Step the clock by whole intervals so the average rate matches maxFps
    // even when it does not divide the display refresh rate. After a long
    // gap, start fresh instead of trying to catch up.
    this.lastFrame = elapsed > interval * 3 ? now : this.lastFrame + interval;

    this.update?.(Math.min(elapsed / 1000, MAX_DT));
    this.renderFrame();
  };

  private constructor(
    canvas: HTMLCanvasElement,
    ctx: CanvasRenderingContext2D,
    gl: THREE.WebGLRenderer,
    scene: THREE.Scene,
    camera: THREE.Camera,
    options: AsciiOptions,
  ) {
    this.canvas = canvas;
    this.ctx = ctx;
    this.gl = gl;
    this.scene = scene;
    this.camera = camera;
    this.update = options.update;
    this.onFirstFrame = options.onFirstFrame;

    this.settings = cleanSettings(options.settings);
    this.rampChars = Array.from(this.settings.ramp);
    this.bucketColors = buildBucketColors(this.settings.palette);
    this.font = `${this.settings.charSize}px ${FONT_STACK}`;

    this.target = new THREE.WebGLRenderTarget(1, 1, { depthBuffer: true });
    // Store sRGB values, so the bytes we read back match what a screen would show.
    this.target.texture.colorSpace = THREE.SRGBColorSpace;

    window.addEventListener('resize', this.onResize);
    document.addEventListener('visibilitychange', this.onVisibility);
  }

  /**
   * Set up the renderer on a canvas. Returns null if WebGL or a 2D context
   * is not available, so the caller can leave the page without a backdrop.
   */
  static create(
    canvas: HTMLCanvasElement,
    scene: THREE.Scene,
    camera: THREE.Camera,
    options: AsciiOptions = {},
  ): AsciiRenderer | null {
    const ctx = canvas.getContext('2d', { alpha: false });
    if (!ctx) return null;

    let gl: THREE.WebGLRenderer;
    try {
      // Its own canvas is never added to the page; we only read its pixels.
      gl = new THREE.WebGLRenderer({
        antialias: false,
        alpha: false,
        powerPreference: 'low-power',
      });
    } catch {
      return null;
    }
    gl.setPixelRatio(1);
    return new AsciiRenderer(canvas, ctx, gl, scene, camera, options);
  }

  start(): void {
    if (this.disposed || this.running) return;
    this.running = true;
    this.lastFrame = -1;
    this.requestFrame();
  }

  stop(): void {
    this.running = false;
    this.cancelFrame();
  }

  /** Change the warm accent color, for example when the season changes. */
  setAccent(accent: Rgb): void {
    this.settings.palette = { ...this.settings.palette, accent: cleanRgb(accent) };
    this.bucketColors = buildBucketColors(this.settings.palette);
  }

  dispose(): void {
    if (this.disposed) return;
    this.stop();
    this.disposed = true;
    window.removeEventListener('resize', this.onResize);
    document.removeEventListener('visibilitychange', this.onVisibility);
    this.target.dispose();
    this.gl.dispose();
    this.gl.forceContextLoss();
  }

  private requestFrame(): void {
    if (this.rafId === 0) {
      this.rafId = requestAnimationFrame(this.tick);
    }
  }

  private cancelFrame(): void {
    if (this.rafId !== 0) {
      cancelAnimationFrame(this.rafId);
      this.rafId = 0;
    }
  }

  // Recompute the grid to fit the canvas's on-screen size.
  private resize(): void {
    this.needsResize = false;

    const rect = this.canvas.getBoundingClientRect();
    const cssW = Math.max(1, rect.width);
    const cssH = Math.max(1, rect.height);
    this.dpr = clamp(window.devicePixelRatio || 1, 1, 3);

    // Backing store at device pixels keeps characters sharp on high-DPI screens.
    this.canvas.width = Math.round(cssW * this.dpr);
    this.canvas.height = Math.round(cssH * this.dpr);

    // Resizing the canvas resets its context state, so set it again.
    const ctx = this.ctx;
    ctx.setTransform(this.dpr, 0, 0, this.dpr, 0, 0);
    ctx.font = this.font;
    ctx.textBaseline = 'top';

    this.cellW = Math.max(1, ctx.measureText('M').width);
    this.cellH = Math.max(1, this.settings.charSize * LINE_HEIGHT);
    this.cols = Math.ceil(cssW / this.cellW);
    this.rows = Math.ceil(cssH / this.cellH);

    const s = this.settings.sampleSize;
    const tw = this.cols * s;
    const th = this.rows * s;
    this.target.setSize(tw, th);
    this.pixels = new Uint8Array(tw * th * 4);

    const cells = this.cols * this.rows;
    this.cellChar = new Uint8Array(cells);
    this.bucketCells = [];
    for (let i = 0; i < BUCKET_COUNT; i++) {
      this.bucketCells.push(new Int32Array(cells));
    }

    // Project with the real on-screen shape of the grid, not the hidden
    // image's shape, so cells being taller than wide does not stretch the scene.
    const cam = this.camera;
    if (cam instanceof THREE.PerspectiveCamera) {
      cam.aspect = (this.cols * this.cellW) / (this.rows * this.cellH);
      cam.updateProjectionMatrix();
    }
  }

  private renderFrame(): void {
    if (this.needsResize) this.resize();

    const { cols, rows, cellW, cellH } = this;
    const s = this.settings.sampleSize;
    const tw = cols * s;
    const th = rows * s;

    this.gl.setRenderTarget(this.target);
    this.gl.render(this.scene, this.camera);
    this.gl.readRenderTargetPixels(this.target, 0, 0, tw, th, this.pixels);
    this.gl.setRenderTarget(null);

    this.classifyCells(cols, rows, s, tw);

    const ctx = this.ctx;
    ctx.fillStyle = COLORS.background;
    ctx.fillRect(0, 0, cols * cellW, rows * cellH);

    const chars = this.rampChars;
    for (let b = 0; b < BUCKET_COUNT; b++) {
      const count = this.bucketCounts[b] ?? 0;
      const list = this.bucketCells[b];
      if (count === 0 || !list) continue;
      ctx.fillStyle = this.bucketColors[b] ?? COLORS.background;
      for (let i = 0; i < count; i++) {
        const cell = list[i] ?? 0;
        const col = cell % cols;
        const row = (cell - col) / cols;
        ctx.fillText(chars[this.cellChar[cell] ?? 0] ?? ' ', col * cellW, row * cellH);
      }
    }

    if (this.onFirstFrame) {
      const done = this.onFirstFrame;
      this.onFirstFrame = undefined;
      done();
    }
  }

  // Average each cell's pixels, then record its character and bucket.
  private classifyCells(cols: number, rows: number, s: number, tw: number): void {
    const px = this.pixels;
    const counts = this.bucketCounts;
    counts.fill(0);
    const rampMax = this.rampChars.length - 1;
    const samples = s * s;

    for (let row = 0; row < rows; row++) {
      // WebGL rows start at the bottom, the canvas starts at the top.
      const y0 = (rows - 1 - row) * s;
      for (let col = 0; col < cols; col++) {
        const x0 = col * s;
        let r = 0;
        let g = 0;
        let b = 0;
        for (let dy = 0; dy < s; dy++) {
          let i = ((y0 + dy) * tw + x0) * 4;
          for (let dx = 0; dx < s; dx++) {
            r += px[i] ?? 0;
            g += px[i + 1] ?? 0;
            b += px[i + 2] ?? 0;
            i += 4;
          }
        }
        r /= samples;
        g /= samples;
        b /= samples;

        // Perceived brightness, 0..1.
        const lum = (0.2126 * r + 0.7152 * g + 0.0722 * b) / 255;
        const charIndex = Math.min(rampMax, Math.floor(lum * (rampMax + 1)));
        if (charIndex === 0) continue; // the darkest character is blank

        const cell = row * cols + col;
        this.cellChar[cell] = charIndex;
        const bucket = bucketFor(r, g, b);
        const list = this.bucketCells[bucket];
        if (list) {
          list[counts[bucket] ?? 0] = cell;
          counts[bucket] = (counts[bucket] ?? 0) + 1;
        }
      }
    }
  }
}

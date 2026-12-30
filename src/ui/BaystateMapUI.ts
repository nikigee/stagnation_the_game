import type { AppServices } from '@/core/AppContext';
import type { MusicMode } from '@/core/Types';
import { eventBus } from '@/core/EventBus';
import {
  BAYSTATE_DISTRICTS_BY_ID,
  MAP_HEIGHT,
  MAP_WIDTH,
  computeScaleBarKm,
  findDistrictAtPoint,
  getActiveBaystatePins,
  getCurrentPlayerMapPosition,
  worldToMassachusettsCoords,
  type BaystateDistrict,
  type BaystatePin,
  type MapVec2,
} from '@/data/baystateMapData';
import { BaystateMapRenderer, type MapCameraState } from './BaystateMapRenderer';

export interface OpenBaystateMapOptions {
  debugPreview?: boolean;
  returnMusicMode?: MusicMode;
}

const MIN_ZOOM = 0.52;
const MAX_ZOOM = 5.2;
const DEFAULT_CAMERA: MapCameraState = {
  x: MAP_WIDTH * 0.46,
  y: MAP_HEIGHT * 0.55,
  zoom: 0.89,
};

export class BaystateMapUI {
  private services: AppServices;
  private renderer: BaystateMapRenderer;

  private root: HTMLDivElement;
  private canvas: HTMLCanvasElement;
  private ctx: CanvasRenderingContext2D;
  private coordsEl: HTMLElement;
  private zoomEl: HTMLElement;
  private scaleBarLineEl: HTMLElement;
  private scaleBarLabelEl: HTMLElement;
  private debugBarEl: HTMLElement;
  private debugBunkerBtn: HTMLButtonElement;
  private hoverTagEl: HTMLDivElement;
  private popupEl: HTMLDivElement;
  private toastEl: HTMLDivElement;

  private open = false;
  private debugPreview = false;
  private debugBunkerUnlocked = true;
  private returnMusicMode: MusicMode = 'menu';

  private camera: MapCameraState = { ...DEFAULT_CAMERA };
  private targetCamera: MapCameraState = { ...DEFAULT_CAMERA };
  private viewW = 1280;
  private viewH = 720;

  private hoveredDistrictId: string | null = null;
  private selectedDistrictId: string | null = null;
  private hoveredPinId: string | null = null;
  private selectedPinId: string | null = null;
  private popupAnchorWorld: MapVec2 | null = null;

  private pins: BaystatePin[] = [];
  private playerPos: { x: number; y: number; districtId: string; label: string } = {
    x: 730,
    y: 852,
    districtId: 'little_china',
    label: 'THE BUNKER (LITTLE CHINA)',
  };

  // Pointer, drag & multi-touch pinch state
  private activePointers = new Map<number, { x: number; y: number }>();
  private draggingPointerId: number | null = null;
  private dragStartScreen: MapVec2 = { x: 0, y: 0 };
  private dragLastScreen: MapVec2 = { x: 0, y: 0 };
  private dragMoved = false;
  private lastPinchDist = 0;
  private lastPinchMid: MapVec2 = { x: 0, y: 0 };

  // Keyboard continuous pan state
  private pressedKeys = new Set<string>();

  // Animation loop & SFX throttling
  private rafId: number | null = null;
  private lastFrameMs = 0;
  private elapsedSec = 0;
  private lastHoverSfxMs = 0;
  private lastZoomSfxMs = 0;
  private toastTimer: number | null = null;
  private resizeObserver: ResizeObserver | null = null;

  constructor(parent: HTMLElement, services: AppServices) {
    this.services = services;
    this.renderer = new BaystateMapRenderer();

    this.root = document.createElement('div');
    this.root.id = 'baystate-map-overlay';
    this.root.className = 'baystate-map-overlay hidden';
    this.root.innerHTML = `
      <canvas class="baystate-map-canvas" id="baystate-map-canvas"></canvas>

      <div class="bmap-top-left">
        <div class="bmap-kicker">BAYSTATE CITY // MEGACITY 01</div>
        <div class="bmap-telemetry-row">
          <span id="bmap-coords">42.360° N  ·  71.059° W</span>
          <span class="bmap-sep">|</span>
          <span id="bmap-zoom">1.0×</span>
        </div>
      </div>

      <div class="bmap-top-right">
        <div class="bmap-debug-bar hidden" id="bmap-debug-bar">
          <button type="button" class="bmap-debug-btn" id="btn-bmap-toggle-bunker">
            DEBUG: BUNKER UNLOCKED
          </button>
        </div>
        <button type="button" class="bmap-close-btn" id="btn-bmap-close">[ESC] CLOSE</button>
      </div>

      <div class="bmap-bottom-left">
        <div class="bmap-scale-wrap">
          <div class="bmap-scale-bar" id="bmap-scale-bar"></div>
          <span class="bmap-scale-label" id="bmap-scale-label">25 KM</span>
        </div>
        <div class="bmap-hint">DRAG: PAN &nbsp;|&nbsp; SCROLL / PINCH: ZOOM &nbsp;|&nbsp; DOUBLE-CLICK: FOCUS &nbsp;|&nbsp; ESC: CLOSE</div>
      </div>

      <div class="bmap-zoom-controls">
        <button type="button" class="bmap-ctrl-btn" id="btn-bmap-zoom-in" title="Zoom In (+)">+</button>
        <button type="button" class="bmap-ctrl-btn" id="btn-bmap-zoom-out" title="Zoom Out (-)">−</button>
        <button type="button" class="bmap-ctrl-btn bmap-ctrl-reset" id="btn-bmap-reset" title="Reset View (0)">RESET</button>
      </div>

      <div class="bmap-hover-tag hidden" id="bmap-hover-tag"></div>
      <div class="bmap-popup hidden" id="bmap-popup"></div>
      <div class="bmap-toast hidden" id="bmap-toast"></div>
    `;

    parent.appendChild(this.root);

    this.canvas = this.root.querySelector<HTMLCanvasElement>('#baystate-map-canvas')!;
    const ctx = this.canvas.getContext('2d');
    if (!ctx) {
      throw new Error('Could not initialize 2D context for BaystateMapUI.');
    }
    this.ctx = ctx;

    this.coordsEl = this.root.querySelector('#bmap-coords')!;
    this.zoomEl = this.root.querySelector('#bmap-zoom')!;
    this.scaleBarLineEl = this.root.querySelector('#bmap-scale-bar')!;
    this.scaleBarLabelEl = this.root.querySelector('#bmap-scale-label')!;
    this.debugBarEl = this.root.querySelector('#bmap-debug-bar')!;
    this.debugBunkerBtn = this.root.querySelector('#btn-bmap-toggle-bunker')!;
    this.hoverTagEl = this.root.querySelector('#bmap-hover-tag')!;
    this.popupEl = this.root.querySelector('#bmap-popup')!;
    this.toastEl = this.root.querySelector('#bmap-toast')!;

    this.bindUIControls();
    this.bindCanvasInput();
    this.bindKeyboard();
    this.setupResizeHandling();
  }

  isOpen(): boolean {
    return this.open;
  }

  show(options: OpenBaystateMapOptions = {}): void {
    if (this.open) return;
    this.open = true;
    this.debugPreview = Boolean(options.debugPreview);
    this.returnMusicMode = options.returnMusicMode ?? 'menu';

    this.camera = { ...DEFAULT_CAMERA };
    this.targetCamera = { ...DEFAULT_CAMERA };
    this.hoveredDistrictId = null;
    this.selectedDistrictId = null;
    this.hoveredPinId = null;
    this.selectedPinId = null;
    this.popupAnchorWorld = null;
    this.pressedKeys.clear();
    this.activePointers.clear();
    this.draggingPointerId = null;

    this.debugBarEl.classList.toggle('hidden', !this.debugPreview);
    this.syncDebugToggleLabel();
    this.refreshMapData();
    if (!this.debugPreview && this.pins.length >= 2) {
      // Frame Northside (Dex's Flathead) + Medical Center (Princess Joytoys) + East Marina (Drop Point) cleanly!
      this.camera = { x: 695, y: 405, zoom: 1.24 };
      this.targetCamera = { x: 695, y: 405, zoom: 1.24 };
    }
    this.hidePopup();
    this.hoverTagEl.classList.add('hidden');

    this.root.classList.remove('hidden');
    document.body.classList.add('baystate-map-open');
    this.resizeCanvas();

    this.services.sound.init();
    eventBus.emit('audio:sfx', { name: 'holo_beep' });
    eventBus.emit('audio:mode', { mode: 'baystate_map' });
    eventBus.emit('audio:rain', { level: 0.02 });

    this.lastFrameMs = performance.now();
    this.startLoop();
  }

  hide(): void {
    if (!this.open) return;
    const lastSelectedPin = this.selectedPinId;
    this.open = false;
    this.stopLoop();
    this.pressedKeys.clear();
    this.activePointers.clear();
    this.draggingPointerId = null;
    this.hidePopup();
    this.hoverTagEl.classList.add('hidden');
    this.root.classList.add('hidden');
    document.body.classList.remove('baystate-map-open');

    eventBus.emit('audio:sfx', { name: 'ui_click' });
    eventBus.emit('audio:mode', { mode: this.returnMusicMode });
    if (this.returnMusicMode === 'menu') {
      eventBus.emit('audio:rain', { level: 0.06 });
    }
    eventBus.emit('map:closed', { selectedPinId: lastSelectedPin });
  }

  private refreshMapData(): void {
    const opts = {
      debugPreview: this.debugPreview,
      debugBunkerUnlocked: this.debugBunkerUnlocked,
      debugHasNewChat: true,
    };
    this.pins = getActiveBaystatePins(this.services.state, opts);
    this.playerPos = getCurrentPlayerMapPosition(this.services.state, opts);

    // Clear selected pin if toggling Bunker locked hid it
    if (this.selectedPinId && !this.pins.some((p) => p.id === this.selectedPinId)) {
      this.selectedPinId = null;
      this.hidePopup();
    }
  }

  private syncDebugToggleLabel(): void {
    this.debugBunkerBtn.textContent = this.debugBunkerUnlocked
      ? 'DEBUG: BUNKER UNLOCKED'
      : 'DEBUG: BUNKER LOCKED';
    this.debugBunkerBtn.classList.toggle('locked', !this.debugBunkerUnlocked);
  }

  private bindUIControls(): void {
    const closeBtn = this.root.querySelector<HTMLButtonElement>('#btn-bmap-close')!;
    closeBtn.addEventListener('click', () => {
      closeBtn.blur();
      this.hide();
    });

    this.debugBunkerBtn.addEventListener('click', () => {
      this.debugBunkerBtn.blur();
      this.debugBunkerUnlocked = !this.debugBunkerUnlocked;
      this.syncDebugToggleLabel();
      this.refreshMapData();
      eventBus.emit('audio:sfx', { name: 'ui_click' });
      this.showToast(
        this.debugBunkerUnlocked
          ? 'DEBUG: THE BUNKER UNLOCKED IN LITTLE CHINA'
          : 'DEBUG: PRE-BUNKER STATE (EAST MARINA ARRIVAL)',
        this.debugBunkerUnlocked ? '#33ff88' : '#38bdf8',
      );
    });

    const zoomInBtn = this.root.querySelector<HTMLButtonElement>('#btn-bmap-zoom-in')!;
    const zoomOutBtn = this.root.querySelector<HTMLButtonElement>('#btn-bmap-zoom-out')!;
    const resetBtn = this.root.querySelector<HTMLButtonElement>('#btn-bmap-reset')!;

    zoomInBtn.addEventListener('click', () => {
      zoomInBtn.blur();
      this.zoomAroundScreenPoint(this.viewW * 0.5, this.viewH * 0.5, 1.38);
      this.playZoomSfx();
    });
    zoomOutBtn.addEventListener('click', () => {
      zoomOutBtn.blur();
      this.zoomAroundScreenPoint(this.viewW * 0.5, this.viewH * 0.5, 1 / 1.38);
      this.playZoomSfx();
    });
    resetBtn.addEventListener('click', () => {
      resetBtn.blur();
      this.targetCamera = { ...DEFAULT_CAMERA };
      this.selectedDistrictId = null;
      this.selectedPinId = null;
      this.hidePopup();
      eventBus.emit('audio:sfx', { name: 'ui_click' });
    });
  }

  private bindCanvasInput(): void {
    // Prevent default context menu on map canvas
    this.canvas.addEventListener('contextmenu', (e) => e.preventDefault());

    // Wheel & Mac/iPad trackpad pinch zoom toward pointer
    this.canvas.addEventListener(
      'wheel',
      (e) => {
        if (!this.open) return;
        e.preventDefault();
        const rect = this.canvas.getBoundingClientRect();
        const sx = e.clientX - rect.left;
        const sy = e.clientY - rect.top;

        // Trackpad pinch sets ctrlKey=true with smaller deltaY; normalize smoothly
        const delta = e.ctrlKey ? -e.deltaY * 0.012 : -e.deltaY * 0.0018;
        const factor = Math.exp(Math.max(-0.45, Math.min(0.45, delta)));
        this.zoomAroundScreenPoint(sx, sy, factor);
        this.playZoomSfx();
      },
      { passive: false },
    );

    // Unified Pointer Events for Mouse Drag, Click, & Multi-Touch iPad Pinch-Zoom
    this.canvas.addEventListener('pointerdown', (e) => {
      if (!this.open) return;
      if (e.pointerType === 'mouse' && e.button !== 0) return;
      const rect = this.canvas.getBoundingClientRect();
      const sx = e.clientX - rect.left;
      const sy = e.clientY - rect.top;

      this.canvas.setPointerCapture?.(e.pointerId);
      this.activePointers.set(e.pointerId, { x: sx, y: sy });

      if (this.activePointers.size === 1) {
        this.draggingPointerId = e.pointerId;
        this.dragStartScreen = { x: sx, y: sy };
        this.dragLastScreen = { x: sx, y: sy };
        this.dragMoved = false;
      } else if (this.activePointers.size === 2) {
        this.draggingPointerId = null;
        this.dragMoved = true;
        this.hidePopup();
        const pts = Array.from(this.activePointers.values());
        this.lastPinchDist = Math.hypot(pts[1].x - pts[0].x, pts[1].y - pts[0].y);
        this.lastPinchMid = {
          x: (pts[0].x + pts[1].x) * 0.5,
          y: (pts[0].y + pts[1].y) * 0.5,
        };
      }
    });

    this.canvas.addEventListener('pointermove', (e) => {
      if (!this.open) return;
      const rect = this.canvas.getBoundingClientRect();
      const sx = e.clientX - rect.left;
      const sy = e.clientY - rect.top;

      // Update live Massachusetts coordinate readout
      const worldPt = this.renderer.screenToWorld(sx, sy, this.camera, this.viewW, this.viewH);
      this.coordsEl.textContent = worldToMassachusettsCoords(worldPt.x, worldPt.y).formatted;

      if (this.activePointers.has(e.pointerId)) {
        this.activePointers.set(e.pointerId, { x: sx, y: sy });
      }

      // Two-finger iPad pinch-to-zoom + midpoint pan
      if (this.activePointers.size === 2) {
        const pts = Array.from(this.activePointers.values());
        const dist = Math.hypot(pts[1].x - pts[0].x, pts[1].y - pts[0].y);
        const mid = {
          x: (pts[0].x + pts[1].x) * 0.5,
          y: (pts[0].y + pts[1].y) * 0.5,
        };

        if (this.lastPinchDist > 12 && dist > 12) {
          const factor = dist / this.lastPinchDist;
          this.zoomAroundScreenPoint(mid.x, mid.y, factor);
        }
        const panDx = mid.x - this.lastPinchMid.x;
        const panDy = mid.y - this.lastPinchMid.y;
        this.panByScreenDelta(panDx, panDy);
        this.lastPinchDist = dist;
        this.lastPinchMid = mid;
        return;
      }

      // Single-pointer drag pan
      if (this.draggingPointerId === e.pointerId) {
        const dxTotal = sx - this.dragStartScreen.x;
        const dyTotal = sy - this.dragStartScreen.y;
        if (!this.dragMoved && Math.hypot(dxTotal, dyTotal) > 6) {
          this.dragMoved = true;
          this.canvas.classList.add('dragging');
          this.hoverTagEl.classList.add('hidden');
          // Dismiss district card on drag so map stays uncluttered
          if (this.selectedDistrictId && !this.selectedPinId) {
            this.selectedDistrictId = null;
            this.hidePopup();
          }
        }
        if (this.dragMoved) {
          this.panByScreenDelta(sx - this.dragLastScreen.x, sy - this.dragLastScreen.y);
        }
        this.dragLastScreen = { x: sx, y: sy };
        return;
      }

      // Hover hit-testing (pins first, then districts)
      this.updateHover(sx, sy);
    });

    const handlePointerEnd = (e: PointerEvent) => {
      const rect = this.canvas.getBoundingClientRect();
      const sx = e.clientX - rect.left;
      const sy = e.clientY - rect.top;

      const wasSingleClick =
        this.draggingPointerId === e.pointerId && !this.dragMoved && this.activePointers.size <= 1;

      this.activePointers.delete(e.pointerId);
      if (this.draggingPointerId === e.pointerId) {
        this.draggingPointerId = null;
        this.canvas.classList.remove('dragging');
      }
      if (this.activePointers.size === 1) {
        const [remainId, pos] = Array.from(this.activePointers.entries())[0];
        this.draggingPointerId = remainId;
        this.dragLastScreen = { ...pos };
      }

      if (wasSingleClick && this.open) {
        this.handleMapClick(sx, sy);
      }
    };

    this.canvas.addEventListener('pointerup', handlePointerEnd);
    this.canvas.addEventListener('pointercancel', handlePointerEnd);
    this.canvas.addEventListener('pointerleave', () => {
      if (this.draggingPointerId === null) {
        this.hoveredDistrictId = null;
        this.hoveredPinId = null;
        this.hoverTagEl.classList.add('hidden');
      }
    });

    // Double-click smoothly focuses & zooms onto a pin or district
    this.canvas.addEventListener('dblclick', (e) => {
      if (!this.open) return;
      const rect = this.canvas.getBoundingClientRect();
      const sx = e.clientX - rect.left;
      const sy = e.clientY - rect.top;

      const hitPin = this.findPinAtScreen(sx, sy);
      if (hitPin) {
        this.focusOnPoint(hitPin.x, hitPin.y, Math.max(this.targetCamera.zoom, 2.5));
        this.selectPin(hitPin);
        return;
      }

      const world = this.renderer.screenToWorld(sx, sy, this.camera, this.viewW, this.viewH);
      const nextZoom = Math.min(MAX_ZOOM, Math.max(2.15, this.targetCamera.zoom * 1.65));
      this.focusOnPoint(world.x, world.y, nextZoom);
      this.playZoomSfx();
    });
  }

  private bindKeyboard(): void {
    window.addEventListener('keydown', (e) => {
      if (!this.open) return;
      const key = e.key.toLowerCase();

      if (key === 'escape') {
        e.preventDefault();
        e.stopImmediatePropagation();
        if (this.selectedPinId || this.selectedDistrictId) {
          this.selectedPinId = null;
          this.selectedDistrictId = null;
          this.hidePopup();
          eventBus.emit('audio:sfx', { name: 'ui_click' });
        } else {
          this.hide();
        }
        return;
      }

      if (key === '=' || key === '+') {
        e.preventDefault();
        this.zoomAroundScreenPoint(this.viewW * 0.5, this.viewH * 0.5, 1.3);
        this.playZoomSfx();
        return;
      }
      if (key === '-' || key === '_') {
        e.preventDefault();
        this.zoomAroundScreenPoint(this.viewW * 0.5, this.viewH * 0.5, 1 / 1.3);
        this.playZoomSfx();
        return;
      }
      if (key === '0') {
        e.preventDefault();
        this.targetCamera = { ...DEFAULT_CAMERA };
        eventBus.emit('audio:sfx', { name: 'ui_click' });
        return;
      }

      if (
        key === 'w' ||
        key === 'a' ||
        key === 's' ||
        key === 'd' ||
        key === 'arrowup' ||
        key === 'arrowdown' ||
        key === 'arrowleft' ||
        key === 'arrowright'
      ) {
        e.preventDefault();
        this.pressedKeys.add(key);
      }
    });

    window.addEventListener('keyup', (e) => {
      this.pressedKeys.delete(e.key.toLowerCase());
    });
    window.addEventListener('blur', () => {
      this.pressedKeys.clear();
      this.activePointers.clear();
      this.draggingPointerId = null;
    });
  }

  private setupResizeHandling(): void {
    const onResize = () => {
      if (this.open) this.resizeCanvas();
    };
    window.addEventListener('resize', onResize);
    window.visualViewport?.addEventListener('resize', onResize);
    if (typeof ResizeObserver !== 'undefined') {
      this.resizeObserver = new ResizeObserver(onResize);
      this.resizeObserver.observe(this.root);
    }
  }

  private resizeCanvas(): void {
    const rect = this.root.getBoundingClientRect();
    this.viewW = Math.max(320, Math.round(rect.width || window.innerWidth));
    this.viewH = Math.max(240, Math.round(rect.height || window.innerHeight));
    const dpr = Math.min(2, window.devicePixelRatio || 1);
    this.canvas.width = Math.round(this.viewW * dpr);
    this.canvas.height = Math.round(this.viewH * dpr);
    this.ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
  }

  private findPinAtScreen(sx: number, sy: number): BaystatePin | null {
    let best: BaystatePin | null = null;
    let bestDist = 26;
    for (const pin of this.pins) {
      const pt = this.renderer.worldToScreen(pin.x, pin.y, this.camera, this.viewW, this.viewH);
      const d = Math.hypot(sx - pt.x, sy - pt.y);
      if (d <= bestDist) {
        bestDist = d;
        best = pin;
      }
    }
    return best;
  }

  private updateHover(sx: number, sy: number): void {
    const prevPin = this.hoveredPinId;
    const prevDist = this.hoveredDistrictId;

    const hitPin = this.findPinAtScreen(sx, sy);
    if (hitPin) {
      this.hoveredPinId = hitPin.id;
      this.hoveredDistrictId = hitPin.districtId;
      this.canvas.style.cursor = 'pointer';
      this.hoverTagEl.classList.add('hidden');
      if (prevPin !== hitPin.id) this.playHoverSfx();
      return;
    }

    this.hoveredPinId = null;
    const world = this.renderer.screenToWorld(sx, sy, this.camera, this.viewW, this.viewH);
    const dist = findDistrictAtPoint(world.x, world.y);

    if (dist) {
      this.hoveredDistrictId = dist.id;
      this.canvas.style.cursor = 'pointer';
      if (prevDist !== dist.id) this.playHoverSfx();

      // Show sleek lightweight floating tag near cursor (unless a popup is already open on this district)
      if (!this.selectedPinId && this.selectedDistrictId !== dist.id) {
        this.hoverTagEl.innerHTML = `
          <span class="bmap-hover-dot" style="background:${dist.color}; box-shadow:0 0 8px ${dist.color};"></span>
          <span class="bmap-hover-name" style="color:${dist.color};">${dist.name}</span>
          <span class="bmap-hover-sep">//</span>
          <span class="bmap-hover-arch">${dist.archetype}</span>
        `;
        this.hoverTagEl.classList.remove('hidden');
        const tagW = this.hoverTagEl.offsetWidth || 220;
        const left = Math.max(12, Math.min(this.viewW - tagW - 14, sx + 16));
        const top = Math.max(54, Math.min(this.viewH - 44, sy - 34));
        this.hoverTagEl.style.transform = `translate(${Math.round(left)}px, ${Math.round(top)}px)`;
      } else {
        this.hoverTagEl.classList.add('hidden');
      }
    } else {
      this.hoveredDistrictId = null;
      this.canvas.style.cursor = 'grab';
      this.hoverTagEl.classList.add('hidden');
    }
  }

  private handleMapClick(sx: number, sy: number): void {
    const hitPin = this.findPinAtScreen(sx, sy);
    if (hitPin) {
      this.selectPin(hitPin);
      return;
    }

    const world = this.renderer.screenToWorld(sx, sy, this.camera, this.viewW, this.viewH);
    const dist = findDistrictAtPoint(world.x, world.y);
    if (dist) {
      this.selectDistrict(dist, world);
      return;
    }

    // Clicked open ocean / outer void -> dismiss active popup cleanly
    if (this.selectedPinId || this.selectedDistrictId) {
      this.selectedPinId = null;
      this.selectedDistrictId = null;
      this.hidePopup();
      eventBus.emit('audio:sfx', { name: 'ui_click' });
    }
  }

  private selectPin(pin: BaystatePin): void {
    this.selectedPinId = pin.id;
    this.selectedDistrictId = pin.districtId;
    this.popupAnchorWorld = { x: pin.x, y: pin.y };
    this.hoverTagEl.classList.add('hidden');
    eventBus.emit('audio:sfx', { name: 'holo_beep' });

    // Smoothly pan & ease zoom closer if zoomed far out
    this.focusOnPoint(pin.x, pin.y, Math.max(this.targetCamera.zoom, 1.85));

    const typeBadge =
      pin.type === 'bunker'
        ? 'SAFEHOUSE'
        : pin.type === 'side_gig'
          ? 'SIDE GIG'
          : 'MAIN MISSION';
    const themeClass =
      pin.type === 'bunker' ? 'bunker' : pin.type === 'side_gig' ? 'side' : 'main';
    const districtName = BAYSTATE_DISTRICTS_BY_ID[pin.districtId]?.name ?? pin.districtId;
    const subLine = pin.subtitle.toUpperCase().includes(districtName.toUpperCase())
      ? pin.subtitle
      : `${pin.subtitle} · ${districtName}`;

    this.popupEl.className = `bmap-popup pin-popup ${themeClass}`;
    this.popupEl.innerHTML = `
      <div class="bmap-popup-head">
        <span class="bmap-popup-badge ${themeClass}">${typeBadge}</span>
        <button type="button" class="bmap-popup-close" id="btn-bmap-popup-close" aria-label="Close">×</button>
      </div>
      <h3 class="bmap-popup-title">${pin.title}</h3>
      <div class="bmap-popup-sub">${subLine}</div>
      ${
        pin.type === 'bunker' && pin.hasNewDialogue
          ? `<div class="bmap-chat-chip">● NEW CREW &amp; HADES CONVERSATIONS AVAILABLE</div>`
          : ''
      }
      <p class="bmap-popup-desc">${pin.description}</p>
      <div class="bmap-popup-actions">
        <button type="button" class="bmap-action-btn ${themeClass}" id="btn-bmap-pin-travel">${pin.actionLabel}</button>
      </div>
    `;

    this.popupEl.querySelector('#btn-bmap-popup-close')?.addEventListener('click', (e) => {
      e.stopPropagation();
      this.selectedPinId = null;
      this.selectedDistrictId = null;
      this.hidePopup();
      eventBus.emit('audio:sfx', { name: 'ui_click' });
    });

    this.popupEl.querySelector('#btn-bmap-pin-travel')?.addEventListener('click', (e) => {
      e.stopPropagation();
      this.triggerPinTravel(pin);
    });

    this.positionPopup();
  }

  private selectDistrict(district: BaystateDistrict, clickWorld: MapVec2): void {
    this.selectedPinId = null;
    this.selectedDistrictId = district.id;
    this.popupAnchorWorld = { x: clickWorld.x, y: clickWorld.y };
    this.hoverTagEl.classList.add('hidden');
    eventBus.emit('audio:sfx', { name: 'ui_click' });

    // Gently nudge camera toward clicked district without jolting
    const gentleX = this.targetCamera.x + (district.labelPos.x - this.targetCamera.x) * 0.35;
    const gentleY = this.targetCamera.y + (district.labelPos.y - this.targetCamera.y) * 0.35;
    this.focusOnPoint(gentleX, gentleY, Math.max(this.targetCamera.zoom, 1.38));

    this.popupEl.className = 'bmap-popup district-popup';
    this.popupEl.style.borderColor = district.color;
    this.popupEl.innerHTML = `
      <div class="bmap-popup-head">
        <span class="bmap-popup-badge district" style="color:${district.color}; border-color:${district.color};">${district.archetype}</span>
        <button type="button" class="bmap-popup-close" id="btn-bmap-popup-close" aria-label="Close">×</button>
      </div>
      <h3 class="bmap-popup-title" style="color:${district.color};">${district.name}</h3>
      <div class="bmap-popup-sub">SECURITY: ${district.securityLevel}</div>
      <p class="bmap-popup-desc">${district.description}</p>
      <div class="bmap-popup-actions">
        <button type="button" class="bmap-mini-btn" id="btn-bmap-district-zoom">ZOOM SECTOR</button>
      </div>
    `;

    this.popupEl.querySelector('#btn-bmap-popup-close')?.addEventListener('click', (e) => {
      e.stopPropagation();
      this.selectedDistrictId = null;
      this.hidePopup();
      eventBus.emit('audio:sfx', { name: 'ui_click' });
    });

    this.popupEl.querySelector('#btn-bmap-district-zoom')?.addEventListener('click', (e) => {
      e.stopPropagation();
      this.focusOnPoint(district.labelPos.x, district.labelPos.y, Math.max(this.targetCamera.zoom, 2.75));
      this.playZoomSfx();
    });

    this.positionPopup();
  }

  private triggerPinTravel(pin: BaystatePin): void {
    eventBus.emit('audio:sfx', { name: 'holo_beep' });
    if (pin.previewOnly) {
      const msg =
        pin.type === 'bunker'
          ? 'PREVIEW: THE BUNKER HUB HOOK READY (LITTLE CHINA)'
          : `PREVIEW: ${pin.title} — ACT II MISSION LAUNCH READY`;
      this.showToast(msg, pin.type === 'bunker' ? '#33ff88' : '#00f0ff');
      return;
    }

    eventBus.emit('map:travel', {
      pinId: pin.id,
      pinType: pin.type,
      districtId: pin.districtId,
      targetLevelId: pin.targetLevelId,
    });
    this.hide();
  }

  private hidePopup(): void {
    this.popupAnchorWorld = null;
    this.popupEl.className = 'bmap-popup hidden';
    this.popupEl.style.borderColor = '';
  }

  private positionPopup(): void {
    if (!this.popupAnchorWorld || this.popupEl.classList.contains('hidden')) return;
    const screen = this.renderer.worldToScreen(
      this.popupAnchorWorld.x,
      this.popupAnchorWorld.y,
      this.camera,
      this.viewW,
      this.viewH,
    );
    const popW = this.popupEl.offsetWidth || 300;
    const popH = this.popupEl.offsetHeight || 190;
    const margin = 16;

    // Prefer right of the pin/click with generous beacon clearance; flip left if near right edge
    const clearance = this.selectedPinId ? 42 : 26;
    let left = screen.x + clearance;
    if (left + popW > this.viewW - margin) {
      left = screen.x - popW - clearance;
    }
    left = Math.max(margin, Math.min(this.viewW - popW - margin, left));

    let top = screen.y - popH * 0.45;
    top = Math.max(66, Math.min(this.viewH - popH - 64, top));

    this.popupEl.style.transform = `translate(${Math.round(left)}px, ${Math.round(top)}px)`;
  }

  private showToast(text: string, color = '#00f0ff'): void {
    this.toastEl.textContent = text;
    this.toastEl.style.borderColor = color;
    this.toastEl.style.color = color;
    this.toastEl.classList.remove('hidden');
    if (this.toastTimer !== null) window.clearTimeout(this.toastTimer);
    this.toastTimer = window.setTimeout(() => {
      this.toastEl.classList.add('hidden');
      this.toastTimer = null;
    }, 2800);
  }

  private zoomAroundScreenPoint(sx: number, sy: number, factor: number): void {
    const oldZoom = this.targetCamera.zoom;
    const nextZoom = Math.max(MIN_ZOOM, Math.min(MAX_ZOOM, oldZoom * factor));
    if (Math.abs(nextZoom - oldZoom) < 0.0005) return;

    // Keep the exact world point under (sx, sy) anchored while zooming
    const worldBefore = this.renderer.screenToWorld(
      sx,
      sy,
      this.targetCamera,
      this.viewW,
      this.viewH,
    );
    this.targetCamera.zoom = nextZoom;
    const newScale = this.renderer.getBaseScale(this.viewW, this.viewH) * nextZoom;
    this.targetCamera.x = worldBefore.x - (sx - this.viewW * 0.5) / newScale;
    this.targetCamera.y = worldBefore.y - (sy - this.viewH * 0.5) / newScale;
    this.clampCamera(this.targetCamera);
  }

  private panByScreenDelta(dxPx: number, dyPx: number): void {
    const scale = this.renderer.getBaseScale(this.viewW, this.viewH) * this.targetCamera.zoom;
    this.targetCamera.x -= dxPx / scale;
    this.targetCamera.y -= dyPx / scale;
    this.clampCamera(this.targetCamera);
    // Responsive direct feel during active drag
    this.camera.x = this.targetCamera.x;
    this.camera.y = this.targetCamera.y;
  }

  private focusOnPoint(wx: number, wy: number, zoom: number): void {
    this.targetCamera.x = wx;
    this.targetCamera.y = wy;
    this.targetCamera.zoom = Math.max(MIN_ZOOM, Math.min(MAX_ZOOM, zoom));
    this.clampCamera(this.targetCamera);
  }

  private clampCamera(cam: MapCameraState): void {
    cam.x = Math.max(-560, Math.min(MAP_WIDTH + 340, cam.x));
    cam.y = Math.max(-180, Math.min(MAP_HEIGHT + 340, cam.y));
    cam.zoom = Math.max(MIN_ZOOM, Math.min(MAX_ZOOM, cam.zoom));
  }

  private playHoverSfx(): void {
    const now = performance.now();
    if (now - this.lastHoverSfxMs < 95) return;
    this.lastHoverSfxMs = now;
    eventBus.emit('audio:sfx', { name: 'map_hover' });
  }

  private playZoomSfx(): void {
    const now = performance.now();
    if (now - this.lastZoomSfxMs < 180) return;
    this.lastZoomSfxMs = now;
    eventBus.emit('audio:sfx', { name: 'map_zoom' });
  }

  private startLoop(): void {
    if (this.rafId !== null) return;
    const tick = (now: number) => {
      if (!this.open) return;
      const dt = Math.min(0.05, Math.max(0.001, (now - this.lastFrameMs) / 1000));
      this.lastFrameMs = now;
      this.elapsedSec += dt;

      // Smooth keyboard WASD / Arrow panning
      let kdx = 0;
      let kdy = 0;
      if (this.pressedKeys.has('a') || this.pressedKeys.has('arrowleft')) kdx -= 1;
      if (this.pressedKeys.has('d') || this.pressedKeys.has('arrowright')) kdx += 1;
      if (this.pressedKeys.has('w') || this.pressedKeys.has('arrowup')) kdy -= 1;
      if (this.pressedKeys.has('s') || this.pressedKeys.has('arrowdown')) kdy += 1;
      if (kdx !== 0 || kdy !== 0) {
        const len = Math.hypot(kdx, kdy);
        const panWorldPerSec = 520 / this.targetCamera.zoom;
        this.targetCamera.x += (kdx / len) * panWorldPerSec * dt;
        this.targetCamera.y += (kdy / len) * panWorldPerSec * dt;
        this.clampCamera(this.targetCamera);
      }

      // Exponential camera smoothing
      const ease = 1 - Math.exp(-12 * dt);
      this.camera.x += (this.targetCamera.x - this.camera.x) * ease;
      this.camera.y += (this.targetCamera.y - this.camera.y) * ease;
      this.camera.zoom += (this.targetCamera.zoom - this.camera.zoom) * ease;

      // Render holomap
      this.renderer.render(this.ctx, this.viewW, this.viewH, {
        camera: this.camera,
        timeSec: this.elapsedSec,
        hoveredDistrictId: this.hoveredDistrictId,
        selectedDistrictId: this.selectedDistrictId,
        hoveredPinId: this.hoveredPinId,
        selectedPinId: this.selectedPinId,
        pins: this.pins,
        playerPos: this.playerPos,
      });

      // Keep zoom readout, dynamic megacity km scale bar, and anchored popup live-synced
      const pxPerUnit = this.renderer.getBaseScale(this.viewW, this.viewH) * this.camera.zoom;
      const scaleInfo = computeScaleBarKm(pxPerUnit);
      this.zoomEl.textContent = `${this.camera.zoom.toFixed(1)}×`;
      this.scaleBarLineEl.style.width = `${Math.round(scaleInfo.barPx)}px`;
      this.scaleBarLabelEl.textContent = scaleInfo.label;

      if (this.popupAnchorWorld) {
        this.positionPopup();
      }

      this.rafId = requestAnimationFrame(tick);
    };
    this.rafId = requestAnimationFrame(tick);
  }

  private stopLoop(): void {
    if (this.rafId !== null) {
      cancelAnimationFrame(this.rafId);
      this.rafId = null;
    }
    if (this.toastTimer !== null) {
      window.clearTimeout(this.toastTimer);
      this.toastTimer = null;
    }
  }
}

import type { LevelId, PortraitId } from '@/core/Types';
import { drawCodecPortrait } from '@/assets/PortraitRenderer';
import { eventBus } from '@/core/EventBus';

interface BusBanterEntry {
  route: string;
  eta: string;
  speaker: string;
  portrait: PortraitId;
  line: string;
  moodNote: string;
}

const ROUTE_LABELS: Partial<Record<LevelId, string>> = {
  act2_flathead: 'EAST MARINA → NORTHSIDE ALL-FOODS',
  act2_interview_joytoys: 'EAST MARINA → MEDICAL CENTER STRIP',
  act2_short_circuit: 'MEDICAL CENTER → ARGUS INC. (60F)',
  act2_kuroshita_heist: 'LITTLE CHINA → JAPANTOWN KUROSHITA',
  act2_little_china: 'MEDICAL CENTER → LITTLE CHINA',
  act2_nanodigital_hq: 'LITTLE CHINA → CORPORATE CENTRE',
};

const BUS_BANTER: BusBanterEntry[] = [
  {
    route: 'MBTA-X ROUTE 42 // LOCAL',
    eta: 'EST. 1 HR 48 MIN (DELAYED — MAELSTROM ON TRACKS)',
    speaker: 'MARCUS',
    portrait: 'marcus',
    line: '“Four mercs hunting a global megacorp conspiracy... and we’re sitting shoulder-to-shoulder next to a bloke eating cold prawn noodles.”',
    moodNote: 'Squeezed against a wet steel stanchion.',
  },
  {
    route: 'MBTA-X ROUTE 19 // EXPRESS',
    eta: 'EST. 1 HR 12 MIN (STOP: EVERY SINGLE BLOCK)',
    speaker: 'HOUSTON',
    portrait: 'houston',
    line: '“...I’ve been on worse transports. Mostly under mortar fire. At least nobody coughed into my bandage.”',
    moodNote: 'Holding his ribs stiffly as the bus hits another pothole.',
  },
  {
    route: 'MBTA-X ROUTE 88 // CROSS-SPRAWL',
    eta: 'EST. 2 HR 04 MIN (AIR CONDITIONING: BROKEN)',
    speaker: 'PLISKIN',
    portrait: 'pliskin',
    line: '“Hm. Nobody shoots at a crowded bus. Too much paperwork.”',
    moodNote: 'Staring deadpan at a flickering holo-ad for synthetic soup.',
  },
  {
    route: 'MBTA-X ROUTE 07 // NIGHT LOOP',
    eta: 'EST. 54 MIN (STANDING ROOM ONLY)',
    speaker: 'SKYE',
    portrait: 'skye',
    line: '“...Next stop’s ours. Maybe.”',
    moodNote: 'Headphones up, forehead resting lightly against the rain-streaked glass.',
  },
];

export class BusTransitOverlay {
  private root: HTMLDivElement;
  private onFinish: (() => void) | null = null;
  private timer: number | null = null;
  private animFrame: number | null = null;
  private banterIdx = 0;
  private active = false;
  private readyToDismiss = false;

  constructor(parent: HTMLElement) {
    this.root = document.createElement('div');
    this.root.className = 'bus-transit-overlay hidden';
    parent.appendChild(this.root);
    this.bindKeys();
    this.root.addEventListener('click', (e) => {
      if (!this.active || !this.readyToDismiss) return;
      if ((e.target as HTMLElement)?.closest('#btn-bus-skip')) return;
      this.finish();
    });
  }

  isActive(): boolean {
    return this.active;
  }

  play(targetLevelId: LevelId, onDone: () => void): void {
    this.cleanup();
    this.active = true;
    this.onFinish = onDone;

    const banter = BUS_BANTER[this.banterIdx % BUS_BANTER.length];
    this.banterIdx++;
    const routeDest = ROUTE_LABELS[targetLevelId] ?? 'BAYSTATE CITY TRANSIT';

    this.root.classList.remove('hidden');
    this.root.innerHTML = `
      <div class="bus-cabin">
        <div class="bus-ticker">
          <span class="bus-badge">${banter.route}</span>
          <span class="bus-route">${routeDest}</span>
          <span class="bus-eta">${banter.eta}</span>
        </div>

        <div class="bus-window-band">
          <div class="bus-skyline-scroll"></div>
          <div class="bus-rain-streak"></div>
          <div class="bus-straps">
            <span class="bus-strap"></span>
            <span class="bus-strap"></span>
            <span class="bus-strap"></span>
            <span class="bus-strap"></span>
            <span class="bus-strap"></span>
          </div>
        </div>

        <div class="bus-bench">
          <div class="bus-npc-sil" title="Tired commuter">
            <div class="bus-sil-head"></div>
            <div class="bus-sil-body"></div>
            <span class="bus-sil-label">COMMUTER</span>
          </div>

          <div class="bus-rider" data-who="pliskin">
            <canvas width="96" height="96"></canvas>
            <span>PLISKIN</span>
          </div>
          <div class="bus-rider" data-who="marcus">
            <canvas width="96" height="96"></canvas>
            <span>MARCUS</span>
          </div>
          <div class="bus-rider" data-who="houston">
            <canvas width="96" height="96"></canvas>
            <span>HOUSTON</span>
          </div>
          <div class="bus-rider" data-who="skye">
            <canvas width="96" height="96"></canvas>
            <span>SKYE</span>
          </div>

          <div class="bus-npc-sil" title="Suspiciously wet shopping bag">
            <div class="bus-sil-head"></div>
            <div class="bus-sil-body"></div>
            <span class="bus-sil-label">NOODLES</span>
          </div>
        </div>

        <div class="bus-caption-box">
          <div class="bus-caption-speaker">${banter.speaker}</div>
          <div class="bus-caption-line">${banter.line}</div>
          <div class="bus-caption-note">${banter.moodNote}</div>
        </div>

        <button type="button" class="bus-skip-btn" id="btn-bus-skip">
          PRESS ANY KEY / CLICK TO CONTINUE ▶
        </button>
      </div>
    `;

    const canvases = Array.from(this.root.querySelectorAll<HTMLCanvasElement>('.bus-rider canvas'));
    const drawAll = (phase: number) => {
      for (const cv of canvases) {
        const who = (cv.parentElement?.dataset.who ?? 'pliskin') as PortraitId;
        const isSpeaking = who === banter.portrait;
        drawCodecPortrait(cv, who, phase, isSpeaking);
      }
    };

    let t = 0;
    const step = () => {
      if (!this.active) return;
      t += 0.08;
      drawAll(t);
      this.animFrame = window.requestAnimationFrame(step);
    };
    drawAll(0);
    this.animFrame = window.requestAnimationFrame(step);

    this.root.querySelector('#btn-bus-skip')?.addEventListener('click', () => {
      eventBus.emit('audio:sfx', { name: 'ui_click' });
      this.finish();
    });

    // Wait for any key or click (short debounce avoids swallowing the launch click/key)
    this.readyToDismiss = false;
    this.timer = window.setTimeout(() => {
      this.readyToDismiss = true;
    }, 250);
  }

  finish(): void {
    if (!this.active) return;
    const cb = this.onFinish;
    this.cleanup();
    cb?.();
  }

  private cleanup(): void {
    this.active = false;
    this.readyToDismiss = false;
    this.onFinish = null;
    if (this.timer !== null) {
      window.clearTimeout(this.timer);
      this.timer = null;
    }
    if (this.animFrame !== null) {
      window.cancelAnimationFrame(this.animFrame);
      this.animFrame = null;
    }
    this.root.classList.add('hidden');
  }

  private bindKeys(): void {
    window.addEventListener('keydown', (e) => {
      if (!this.active || !this.readyToDismiss) return;
      if (e.repeat) return;
      e.preventDefault();
      this.finish();
    });
  }
}

import { eventBus } from '@/core/EventBus';

export interface CutsceneStep {
  durationSec: number;
  onStart?: () => void;
  onUpdate?: (dt: number, elapsed: number, progress: number) => void;
  onEnd?: () => void;
}

export class CutsceneSystem {
  private active = false;
  private steps: CutsceneStep[] = [];
  private stepIndex = 0;
  private stepElapsed = 0;
  private onComplete: (() => void) | null = null;
  private onSkipFinalize: (() => void) | null = null;

  isActive(): boolean {
    return this.active;
  }

  start(
    steps: CutsceneStep[],
    onComplete: () => void,
    onSkipFinalize?: () => void,
  ): void {
    this.active = true;
    this.steps = steps;
    this.stepIndex = 0;
    this.stepElapsed = 0;
    this.onComplete = onComplete;
    this.onSkipFinalize = onSkipFinalize ?? null;
    eventBus.emit('cutscene:active', { active: true });

    if (this.steps.length === 0) {
      this.finish();
      return;
    }
    this.steps[0].onStart?.();
  }

  update(dt: number): void {
    if (!this.active) return;
    const step = this.steps[this.stepIndex];
    if (!step) {
      this.finish();
      return;
    }

    this.stepElapsed += dt;
    const progress = step.durationSec > 0 ? Math.min(1, this.stepElapsed / step.durationSec) : 1;
    step.onUpdate?.(dt, this.stepElapsed, progress);

    if (this.stepElapsed >= step.durationSec) {
      step.onEnd?.();
      this.stepIndex++;
      this.stepElapsed = 0;
      if (this.stepIndex >= this.steps.length) {
        this.finish();
      } else {
        this.steps[this.stepIndex].onStart?.();
      }
    }
  }

  skip(): void {
    if (!this.active) return;
    this.onSkipFinalize?.();
    this.finish();
  }

  cancel(): void {
    if (!this.active) return;
    this.active = false;
    this.steps = [];
    this.onComplete = null;
    this.onSkipFinalize = null;
    eventBus.emit('cutscene:active', { active: false });
  }

  private finish(): void {
    const done = this.onComplete;
    this.active = false;
    this.steps = [];
    this.onComplete = null;
    this.onSkipFinalize = null;
    eventBus.emit('cutscene:active', { active: false });
    done?.();
  }
}

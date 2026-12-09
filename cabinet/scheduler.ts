export interface ScheduledEntry {
  id: string;
  fps: 24 | 60;
  visible: boolean;
  awake: boolean;
  lastStep: number;
  step: (dt: number, elapsed: number) => boolean;
}

const SLACK = 3.5;

/**
 * Shared frame scheduler keeping visible active specimens strictly on 0 / 24 / 60 fps.
 * Sleeps completely (cancels rAF) when every visible specimen settles, when scrolled out of
 * view, or while the tab is hidden.
 */
export class CabinetScheduler {
  private entries = new Map<string, ScheduledEntry>();
  private rafId = 0;
  private inFrame = false;
  private pausedAll = false;
  private startTime = performance.now();
  private onVisibility = () => {
    if (document.hidden) {
      this.stopRaf();
    } else {
      this.schedule();
    }
  };

  constructor() {
    document.addEventListener("visibilitychange", this.onVisibility);
  }

  register(id: string, fps: 24 | 60, step: (dt: number, elapsed: number) => boolean, visible = true): void {
    this.entries.set(id, {
      id,
      fps,
      visible,
      awake: true,
      lastStep: performance.now(),
      step,
    });
    this.schedule();
  }

  unregister(id: string): void {
    this.entries.delete(id);
    if (!this.hasRunnable()) this.stopRaf();
  }

  setVisible(id: string, visible: boolean): void {
    const entry = this.entries.get(id);
    if (!entry) return;
    entry.visible = visible;
    if (visible) {
      entry.lastStep = performance.now();
      entry.awake = true;
      this.schedule();
    } else if (!this.hasRunnable()) {
      this.stopRaf();
    }
  }

  wake(id: string): void {
    const entry = this.entries.get(id);
    if (!entry) return;
    entry.awake = true;
    entry.lastStep = performance.now();
    if (!this.inFrame) this.schedule();
  }

  setPausedAll(paused: boolean): void {
    this.pausedAll = paused;
    if (paused) {
      this.stopRaf();
    } else {
      const now = performance.now();
      for (const entry of this.entries.values()) {
        entry.lastStep = now;
      }
      this.schedule();
    }
  }

  private hasRunnable(): boolean {
    if (this.pausedAll || document.hidden) return false;
    for (const entry of this.entries.values()) {
      if (entry.visible && entry.awake) return true;
    }
    return false;
  }

  private schedule(): void {
    if (this.rafId || !this.hasRunnable()) return;
    this.rafId = requestAnimationFrame(this.tick);
  }

  private stopRaf(): void {
    if (!this.rafId) return;
    cancelAnimationFrame(this.rafId);
    this.rafId = 0;
  }

  private tick = (now: number): void => {
    this.rafId = 0;
    if (this.pausedAll || document.hidden) return;
    this.inFrame = true;
    const elapsed = (now - this.startTime) / 1000;
    let anyAwake = false;

    for (const entry of this.entries.values()) {
      if (!entry.visible || !entry.awake) continue;
      const minStep = 1000 / entry.fps;
      const deltaMs = now - entry.lastStep;
      if (deltaMs + SLACK < minStep) {
        anyAwake = true;
        continue;
      }
      entry.lastStep = now;
      const dt = Math.min(0.05, Math.max(0.001, deltaMs / 1000));
      const stillRunning = entry.step(dt, elapsed);
      entry.awake = Boolean(stillRunning);
      if (entry.awake) anyAwake = true;
    }

    this.inFrame = false;
    if (anyAwake && this.hasRunnable()) {
      this.rafId = requestAnimationFrame(this.tick);
    }
  };

  destroy(): void {
    this.stopRaf();
    this.entries.clear();
    document.removeEventListener("visibilitychange", this.onVisibility);
  }
}

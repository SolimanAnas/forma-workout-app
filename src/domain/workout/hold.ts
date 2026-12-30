import type { WorkoutEngine, WorkoutResult, WorkoutSnapshot } from './types';

/** User-timed hold, not a measurement of posture or sensor-detected repetitions. */
export class HoldEngine implements WorkoutEngine {
  private startedAt: number | null = null;
  private endedAt: number | null = null;

  constructor(private readonly targetMs: number) {}

  start(now: number): void {
    this.startedAt = now;
    this.endedAt = null;
  }

  registerRep(): void {
    // A static hold never invents repetitions.
  }

  tick(now: number): void {
    if (this.startedAt !== null && !this.finished && now - this.startedAt >= this.targetMs) {
      this.finish(this.startedAt + this.targetMs);
    }
  }

  finish(now: number): void {
    if (this.startedAt !== null && !this.finished) {
      this.endedAt = Math.max(this.startedAt, Math.min(now, this.startedAt + this.targetMs));
    }
  }

  get finished(): boolean {
    return this.endedAt !== null;
  }

  private elapsed(now: number): number {
    return this.startedAt === null
      ? 0
      : Math.max(0, Math.min(this.targetMs, (this.endedAt ?? now) - this.startedAt));
  }

  snapshot(now: number): WorkoutSnapshot {
    return {
      mode: 'free',
      phase: this.finished ? 'DONE' : 'RUNNING',
      primaryValue: Math.floor(this.elapsed(now) / 1000),
      primaryLabel: 'seconds',
      detail: `Target ${this.targetMs / 1000}s · manual timer`,
      finished: this.finished,
    };
  }

  result(): WorkoutResult {
    return {
      mode: 'free',
      totalReps: 0,
      validReps: 0,
      durationMs: this.endedAt === null ? 0 : this.elapsed(this.endedAt),
      detail: {},
    };
  }
}

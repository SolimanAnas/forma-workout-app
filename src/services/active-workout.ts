import type { SensorManager } from '../sensors/SensorManager';
import { getSensorManager } from '../sensors/SensorManager';
import { getDetectionProfile } from '../domain/exercise/detection-profiles';
import type { WorkoutEngine, WorkoutSnapshot } from '../domain/workout/types';
import { RepDetector } from './detection';

export type SnapshotListener = (snapshot: WorkoutSnapshot) => void;

/**
 * Drives a live workout: binds the exercise's sensor through the RepDetector into the workout
 * engine, ticks on animation frames, and emits UI snapshots (spec §23/§34). Keeps sensor coupling
 * out of the engine. Rep detection is automatic; a manual `simulateRep` exists for devices/tests
 * without live motion sensors.
 */
export class ActiveWorkout {
  private detector: RepDetector | null = null;
  private unsubscribe: (() => void) | null = null;
  private rafId = 0;
  private started = false;
  private stopped = false;
  private sensorStarted = false;
  private sensorEnabled = false;
  private samples = 0;
  private resting = false;
  private motionSuspended = false;
  private calibratedOnce = false;
  private readonly updateListeners = new Set<SnapshotListener>();
  private readonly finishListeners = new Set<() => void>();

  constructor(
    private readonly engine: WorkoutEngine,
    private readonly exerciseId: string,
    private readonly manager: SensorManager = getSensorManager(),
  ) {}

  onUpdate(fn: SnapshotListener): void {
    this.updateListeners.add(fn);
  }
  onFinish(fn: () => void): void {
    this.finishListeners.add(fn);
  }

  async start(useSensor = true): Promise<void> {
    if (this.started || this.stopped) return;
    this.started = true;
    this.engine.start(this.now());
    this.loop(); // Timer/manual controls must work even while hardware is starting.

    const profile = getDetectionProfile(this.exerciseId);
    if (!this.stopped && profile && useSensor) {
      this.sensorEnabled = true;
      this.detector = new RepDetector(profile);
      try {
        await this.manager.start(profile.sensor);
        if (this.stopped || !this.sensorEnabled) {
          this.manager.stop(profile.sensor);
          return;
        }
        this.sensorStarted = true;
        this.unsubscribe = this.manager.subscribe(profile.sensor, (sample) => {
          if (!this.sensorEnabled || this.stopped || this.motionSuspended || this.engine.finished)
            return;
          this.samples++;
          if (this.engine.snapshot(this.now()).phase === 'RESTING') {
            if (!this.resting) this.detector?.reset();
            this.resting = true;
            return;
          }
          if (this.resting) {
            this.resting = false;
            this.detector?.reset();
          }
          const rep = this.detector?.push(sample);
          if (this.detector?.ready) this.calibratedOnce = true;
          if (rep?.valid) this.engine.registerRep(this.now());
        });
      } catch {
        // Sensor unavailable (e.g. desktop) — the workout still runs; use manual/simulated reps.
      }
    }
  }

  /** Number of sensor samples received so far — used to detect a dead sensor feed. */
  get sampleCount(): number {
    return this.samples;
  }

  get sensorCalibratedOnce(): boolean {
    return this.calibratedOnce;
  }

  get sensorReady(): boolean {
    return this.detector?.ready ?? false;
  }

  suspendMotion(hidden: boolean): void {
    this.motionSuspended = hidden;
    this.detector?.reset();
  }

  /** Manual rep — used on devices without motion sensors and in tests. */
  simulateRep(): void {
    if (this.started && !this.stopped && !this.engine.finished) this.engine.registerRep(this.now());
  }

  /** End early. Every mode engine supports this; reps counted so far are kept. */
  finish(): void {
    if (!this.started || this.stopped) return;
    (this.engine as { finish?: (now: number) => void }).finish?.(this.now());
  }

  pause(): void {
    (this.engine as { pause?: (now: number) => void }).pause?.(this.now());
  }
  resume(): void {
    (this.engine as { resume?: (now: number) => void }).resume?.(this.now());
  }
  skipRest(): void {
    (this.engine as { skipRest?: (now: number) => void }).skipRest?.(this.now());
  }
  addRest(ms: number): void {
    (this.engine as { addRest?: (ms: number) => void }).addRest?.(ms);
  }

  snapshot(): WorkoutSnapshot {
    return this.engine.snapshot(this.now());
  }

  result(): ReturnType<WorkoutEngine['result']> {
    return this.engine.result();
  }

  /** Explicit manual fallback: never count the same movement from two input sources. */
  disableSensor(): void {
    this.sensorEnabled = false;
    this.unsubscribe?.();
    this.unsubscribe = null;
    const profile = getDetectionProfile(this.exerciseId);
    if (profile && this.sensorStarted) this.manager.stop(profile.sensor);
    this.sensorStarted = false;
  }

  stop(): void {
    this.stopped = true;
    cancelAnimationFrame(this.rafId);
    this.disableSensor();
  }

  private loop = (): void => {
    if (this.stopped) return;
    const now = this.now();
    this.engine.tick(now);
    const snapshot = this.engine.snapshot(now);
    const rest = snapshot.phase === 'RESTING';
    if (this.resting !== rest) {
      this.resting = rest;
      this.detector?.reset();
    }
    for (const fn of this.updateListeners) fn(snapshot);
    if (this.engine.finished) {
      this.stop();
      for (const fn of this.finishListeners) fn();
      return;
    }
    this.rafId = requestAnimationFrame(this.loop);
  };

  private now(): number {
    return performance.now();
  }
}

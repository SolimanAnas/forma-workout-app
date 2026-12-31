import type { RepResult } from './types';

export type CycleKind = 'pose' | 'yaw' | 'burpee' | 'jump' | 'jump-squat' | 'translation';
export interface CycleConfig {
  kind: CycleKind;
  /** Angular degrees for pose/yaw; metres for translation. */
  excursion: number;
  minMs: number;
  maxMs: number;
  returnTolerance: number;
}

type Vec = [number, number, number];
const magnitude = (v: Vec): number => Math.hypot(...v);
const dot = (a: Vec, b: Vec): number => a[0] * b[0] + a[1] * b[1] + a[2] * b[2];
const unit = (v: Vec): Vec => {
  const n = magnitude(v) || 1;
  return v.map((x) => x / n) as Vec;
};
const angle = (a: Vec, b: Vec): number =>
  (Math.acos(Math.max(-1, Math.min(1, dot(unit(a), unit(b))))) * 180) / Math.PI;
const yawDelta = (h: number, baseline: number): number =>
  Math.abs(((h - baseline + 540) % 360) - 180);
const mix = (a: Vec, b: Vec, f: number): Vec => a.map((x, i) => x + (b[i] - x) * f) as Vec;

/**
 * State-based estimate of a complete movement. No acceleration peak alone is a repetition.
 * Initial stable position is the neutral reference; a discontinuity discards partial cycles.
 * On-device recordings are still needed to establish sensitivity for each mounting position.
 */
export class MotionCycleDetector {
  private origin: Vec | null = null;
  private originStart = 0;
  private baseline: Vec | null = null;
  private smooth: Vec | null = null;
  private lastT: number | null = null;
  private started: number | null = null;
  private peak = 0;
  private farSince: number | null = null;
  private nearSince: number | null = null;
  private reached = false;
  private returnedMid = false;
  private passedMid = false;
  private flightSince: number | null = null;
  private inFlight = false;
  private landed = false;
  private blocked = false;
  private lastCount = -Infinity;
  private velocity = 0;
  private displacement = 0;
  private reversing = false;
  private valid = 0;
  private total = 0;

  constructor(private readonly cfg: CycleConfig) {}
  get count(): number {
    return this.valid;
  }
  get attempts(): number {
    return this.total;
  }
  get ready(): boolean {
    return this.baseline !== null;
  }

  reset(): void {
    this.valid = 0;
    this.total = 0;
    this.lastCount = -Infinity;
    this.recalibrate();
  }
  recalibrate(): void {
    this.origin = null;
    this.baseline = null;
    this.smooth = null;
    this.lastT = null;
    this.blocked = false;
    this.clearCycle();
  }

  private clearCycle(): void {
    this.started = null;
    this.peak = 0;
    this.farSince = null;
    this.nearSince = null;
    this.reached = false;
    this.returnedMid = false;
    this.passedMid = false;
    this.flightSince = null;
    this.inFlight = false;
    this.landed = false;
    this.velocity = 0;
    this.displacement = 0;
    this.reversing = false;
  }

  push(t: number, raw: Vec): RepResult | null {
    if (![t, ...raw].every(Number.isFinite)) return null;
    const previous = this.lastT;
    if (previous !== null && t <= previous) return null;
    if (previous !== null && t - previous > 400) {
      if (this.baseline) {
        // Keep the original neutral reference. A resumed sample at the bottom is not a new top.
        this.clearCycle();
        this.blocked = true;
        this.lastT = null;
      } else this.recalibrate();
    }
    const dt = this.lastT === null ? 0 : Math.min(0.25, (t - this.lastT) / 1000);
    this.lastT = t;
    const yaw = this.cfg.kind === 'yaw';
    const mag = magnitude(raw);
    // Gravity-based positions only make sense when the acceleration magnitude is plausible.
    const plausible = yaw || (mag >= 7 && mag <= 12.5);
    if (!this.baseline) {
      if (!plausible) {
        this.origin = null;
        return null;
      }
      const distance = this.origin
        ? yaw
          ? yawDelta(raw[2], this.origin[2])
          : angle(raw, this.origin)
        : Infinity;
      if (!this.origin || distance > 7 || (!yaw && Math.abs(mag - magnitude(this.origin)) > 0.8)) {
        this.origin = raw;
        this.originStart = t;
        return null;
      }
      if (t - this.originStart >= 300) {
        this.baseline = raw;
        this.smooth = raw;
      }
      return null;
    }

    const reference = this.baseline;
    const g = magnitude(reference);
    if (this.cfg.kind === 'translation') return this.translation(t, raw, dt, reference);
    if (this.cfg.kind === 'jump') {
      if (this.blocked) {
        if (Math.abs(mag - g) < 1) this.blocked = false;
        return null;
      }
      if (t - this.lastCount < 180) return null;
      if (this.started === null && mag < g * 0.55) this.started = t;
      if (this.started !== null && t - this.started > this.cfg.maxMs) {
        this.clearCycle();
        return null;
      }
      this.observeFlight(t, mag, g);
      return this.landed && this.started !== null ? this.finish(t) : null;
    }

    // Jump-squat must see a flight and landing AFTER the squat, not just a squat or jump.
    if (this.cfg.kind === 'jump-squat' && this.reached) this.observeFlight(t, mag, g);
    if (this.started !== null && t - this.started > this.cfg.maxMs) {
      this.total++;
      this.clearCycle();
      this.blocked = true;
    }
    if (!plausible) return null;
    if (!yaw) this.smooth = mix(this.smooth ?? raw, raw, Math.min(1, dt / 0.1));
    const movement = yaw ? yawDelta(raw[2], reference[2]) : angle(this.smooth ?? raw, reference);
    const near = movement <= this.cfg.returnTolerance;
    const far = movement >= this.cfg.excursion;
    if (this.blocked) {
      if (near && t - this.lastCount >= 140) this.blocked = false;
      return null;
    }
    if (this.started === null) {
      if (movement > this.cfg.returnTolerance * 1.5 && t - this.lastCount >= 140) this.started = t;
      return null;
    }
    this.peak = Math.max(this.peak, movement);
    if (this.cfg.kind === 'burpee' && movement >= 25 && movement < this.cfg.excursion) {
      if (this.reached) this.returnedMid = true;
      else this.passedMid = true;
    }
    if (far) {
      this.farSince ??= t;
      if (t - this.farSince >= (this.cfg.kind === 'burpee' ? 160 : 70)) this.reached = true;
    } else this.farSince = null;
    if (!near) {
      this.nearSince = null;
      return null;
    }
    this.nearSince ??= t;
    if (t - this.nearSince < 70) return null;
    const complete =
      this.reached &&
      (this.cfg.kind !== 'burpee' || (this.passedMid && this.returnedMid)) &&
      (this.cfg.kind !== 'jump-squat' || this.landed);
    if (this.cfg.kind === 'jump-squat' && this.reached && !this.landed && t - this.nearSince < 250)
      return null;
    if (!complete) {
      this.total++;
      this.clearCycle();
      return null;
    }
    return this.finish(t);
  }

  private observeFlight(t: number, mag: number, g: number): void {
    if (mag < g * 0.55) {
      this.flightSince ??= t;
      if (t - this.flightSince >= 45) this.inFlight = true;
    } else if (!this.inFlight) this.flightSince = null;
    if (this.inFlight && mag > g * 1.15) this.landed = true;
  }

  private translation(t: number, raw: Vec, dt: number, reference: Vec): RepResult | null {
    // Require a stable mounting orientation. Integrate acceleration projected on the calibrated
    // vertical direction, not its absolute value. A lift alone does not count: velocity must
    // reverse and return near the starting elevation. This remains an estimate.
    const a = dot(raw, unit(reference)) - magnitude(reference);
    if (angle(raw, reference) > 18 || Math.abs(a) > 9) {
      this.clearCycle();
      this.blocked = true;
      return null;
    }
    if (this.blocked) {
      if (Math.abs(a) < 0.2) this.blocked = false;
      return null;
    }
    if (this.started === null) {
      if (a > 0.3 && t - this.lastCount >= 150) this.started = t;
      else return null;
    }
    if (t - this.started > this.cfg.maxMs) {
      this.total++;
      this.clearCycle();
      this.blocked = true;
      return null;
    }
    this.velocity += (Math.abs(a) < 0.07 ? 0 : a) * dt;
    this.displacement += this.velocity * dt;
    this.peak = Math.max(this.peak, this.displacement);
    if (this.peak >= this.cfg.excursion && this.velocity < -0.04) this.reversing = true;
    if (
      !this.reversing ||
      Math.abs(this.displacement) > this.cfg.returnTolerance ||
      Math.abs(this.velocity) > 0.09 ||
      Math.abs(a) > 0.25
    ) {
      this.nearSince = null;
      return null;
    }
    this.nearSince ??= t;
    if (t - this.nearSince < 80) return null;
    return this.finish(t);
  }

  private finish(t: number): RepResult | null {
    const start = this.started ?? t,
      duration = t - start,
      peak = this.peak;
    this.total++;
    this.clearCycle();
    if (duration < this.cfg.minMs || duration > this.cfg.maxMs || t - this.lastCount < 140)
      return null;
    this.lastCount = t;
    this.valid++;
    return {
      index: this.valid,
      startT: start,
      endT: t,
      durationMs: duration,
      amplitude: peak,
      quality: 0,
      valid: true,
    };
  }
}

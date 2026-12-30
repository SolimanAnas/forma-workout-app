import { describe, it, expect } from 'vitest';
import {
  getDetectionProfile,
  DETECTION_PROFILES,
} from '../../src/domain/exercise/detection-profiles';
import { RepDetector } from '../../src/services/detection';
import type { SensorSample } from '../../src/sensors/types';
import pushupLegacy from '../fixtures/recordings/pushup.synthetic.json';

const G = 9.81;
class Trace {
  t = 0;
  values: number[] = [];
  constructor(
    readonly detector: RepDetector,
    readonly kind: 'accelerometer' | 'orientation' = 'accelerometer',
  ) {}
  push(x: number, y: number, z: number) {
    const s: SensorSample = { kind: this.kind, t: this.t, x, y, z, source: 'replay' };
    const rep = this.detector.push(s);
    if (rep?.valid) this.values.push(this.t);
    this.t += 20;
  }
  pose(degrees: number, ms: number, grav = G) {
    for (let i = 0; i < ms / 20; i++)
      this.push(
        grav * Math.sin((degrees * Math.PI) / 180),
        0,
        grav * Math.cos((degrees * Math.PI) / 180),
      );
  }
  sweep(from: number, to: number, ms: number) {
    const count = Math.ceil(ms / 20);
    for (let i = 1; i <= count; i++) this.pose(from + ((to - from) * i) / count, 20);
  }
  yaw(degrees: number, ms: number) {
    for (let i = 0; i < ms / 20; i++) this.push(0, 0, ((degrees % 360) + 360) % 360);
  }
  ready() {
    this.pose(0, 500);
    expect(this.detector.ready).toBe(true);
  }
  outBack(peak: number) {
    this.sweep(0, peak, 400);
    this.pose(peak, 160);
    this.sweep(peak, 0, 400);
    this.pose(0, 240);
  }
  flight() {
    this.pose(0, 120, 2);
    this.pose(0, 60, 16);
    this.pose(0, 260);
  }
}
function trace(id: string) {
  const p = getDetectionProfile(id)!;
  return new Trace(
    new RepDetector(p),
    p.sensor === 'orientation' ? 'orientation' : 'accelerometer',
  );
}
describe('complete-cycle exercise detection', () => {
  for (const profile of Object.values(DETECTION_PROFILES).filter((p) => p.cycle?.kind === 'pose')) {
    it(`${profile.id}: counts only an out-and-back cycle, never a single phase or shallow partial`, () => {
      const t = trace(profile.id);
      const peak = profile.cycle!.excursion * 1.4;
      t.ready();
      t.outBack(profile.cycle!.excursion * 0.65);
      expect(t.detector.count).toBe(0);
      t.sweep(0, peak, 400);
      t.pose(peak, 240);
      expect(t.detector.count).toBe(0);
      t.sweep(peak, 0, 400);
      t.pose(0, 240);
      expect(t.detector.count).toBe(1);
      t.outBack(peak);
      expect(t.detector.count).toBe(2);
    });
  }
  it('rejects the old push-up acceleration-only fixture and opposite acceleration pulses', () => {
    const p = getDetectionProfile('pushup')!;
    const d = new RepDetector(p);
    for (const s of pushupLegacy.samples as SensorSample[]) d.push(s);
    expect(d.count).toBe(0);
    const t = trace('pushup');
    t.ready();
    t.pose(0, 500, 15);
    t.pose(0, 500, 4);
    t.pose(0, 500);
    expect(t.detector.count).toBe(0);
  });
  it('does not finish a push-up across a sensor interruption', () => {
    const t = trace('pushup');
    t.ready();
    t.sweep(0, 55, 400);
    t.pose(55, 240);
    t.t += 1000;
    t.pose(0, 500);
    expect(t.detector.count).toBe(0);
    t.outBack(55);
    expect(t.detector.count).toBe(1);
  });
  it('burpee requires intermediate descent, floor position, return through intermediate and standing', () => {
    const t = trace('burpee');
    t.ready();
    t.outBack(45);
    expect(t.detector.count).toBe(0);
    t.sweep(0, 40, 400);
    t.pose(40, 120);
    t.sweep(40, 85, 400);
    t.pose(85, 300);
    t.pose(80, 160);
    t.pose(85, 200);
    expect(t.detector.count).toBe(0);
    t.sweep(85, 40, 400);
    t.pose(40, 120);
    expect(t.detector.count).toBe(0);
    t.sweep(40, 0, 400);
    t.pose(0, 250);
    expect(t.detector.count).toBe(1);
    t.sweep(0, 40, 400);
    t.sweep(40, 85, 400);
    t.pose(85, 300);
    t.sweep(85, 40, 400);
    t.sweep(40, 0, 400);
    t.pose(0, 250);
    expect(t.detector.count).toBe(2);
  });
  it('jump rope requires flight followed by landing; impacts alone do not count', () => {
    const t = trace('jump-rope');
    t.ready();
    t.pose(0, 160, 16);
    t.pose(0, 400);
    expect(t.detector.count).toBe(0);
    t.pose(0, 120, 2);
    expect(t.detector.count).toBe(0);
    t.pose(0, 60, 16);
    t.pose(0, 260);
    expect(t.detector.count).toBe(1);
    t.flight();
    expect(t.detector.count).toBe(2);
  });
  it('jump squat requires both squat excursion and completed jump', () => {
    const t = trace('jump-squat');
    t.ready();
    t.outBack(55);
    t.pose(0, 350);
    expect(t.detector.count).toBe(0);
    t.flight();
    expect(t.detector.count).toBe(0);
    t.sweep(0, 55, 400);
    t.pose(55, 160);
    t.sweep(55, 25, 180);
    t.flight();
    t.pose(0, 400);
    expect(t.detector.count).toBe(1);
  });
  it('Russian twist counts departure from and return to neutral across heading wrap', () => {
    const t = trace('russian-twist');
    t.yaw(350, 500);
    expect(t.detector.ready).toBe(true);
    t.yaw(20, 460);
    expect(t.detector.count).toBe(0);
    t.yaw(350, 180);
    expect(t.detector.count).toBe(1);
    t.yaw(315, 460);
    t.yaw(350, 180);
    expect(t.detector.count).toBe(2);
  });
  it('calf raises require signed elevation rise and return, not a single rise or two acceleration peaks', () => {
    const t = trace('calf-raises');
    t.ready();
    t.pose(0, 200, G + 1);
    t.pose(0, 200, G - 1);
    t.pose(0, 120);
    expect(t.detector.count).toBe(0);
    t.pose(0, 200, G - 1);
    t.pose(0, 200, G + 1);
    t.pose(0, 260);
    expect(t.detector.count).toBe(1);
  });
});

describe('mounting orientation and interruption safety', () => {
  it('is invariant to the calibrated phone axis and does not count a rebased bottom after a gap', () => {
    const d = new RepDetector(getDetectionProfile('pushup')!);
    let t = 0;
    function move(from: number, to: number, ms: number) {
      const n = Math.ceil(ms / 20);
      for (let i = 1; i <= n; i++) {
        const a = ((from + ((to - from) * i) / n) * Math.PI) / 180;
        d.push({
          kind: 'accelerometer',
          source: 'replay',
          t,
          x: 9.81 * Math.cos(a),
          y: 9.81 * Math.sin(a),
          z: 0,
        });
        t += 20;
      }
    }
    move(0, 0, 500);
    move(0, 55, 500);
    move(55, 55, 200);
    t += 1000;
    move(55, 55, 500);
    move(55, 0, 500);
    move(0, 0, 250);
    expect(d.count).toBe(0);
    move(0, 55, 500);
    move(55, 55, 200);
    move(55, 0, 500);
    move(0, 0, 250);
    expect(d.count).toBe(1);
  });

  it('every non-hold motion profile is gated by a complete-cycle strategy', () => {
    expect(
      Object.values(DETECTION_PROFILES).filter((p) => p.type !== 'duration' && p.cycle),
    ).toHaveLength(16);
    expect(
      Object.values(DETECTION_PROFILES).filter((p) => p.type !== 'duration' && !p.cycle),
    ).toHaveLength(0);
  });
});

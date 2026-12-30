import { afterEach, describe, expect, it, vi } from 'vitest';
import { WorkoutWakeLock } from '../../src/services/workout-wake-lock';

class TestLock extends EventTarget {
  released = false;
  release = vi.fn(async () => {
    this.released = true;
    this.dispatchEvent(new Event('release'));
  });
}
const settle = async () => {
  await Promise.resolve();
  await Promise.resolve();
};
afterEach(() => vi.restoreAllMocks());

describe('workout wake lock', () => {
  it('requests while visible and releases on cleanup; reacquires when visible again', async () => {
    let hidden = false;
    vi.spyOn(document, 'hidden', 'get').mockImplementation(() => hidden);
    const first = new TestLock();
    const second = new TestLock();
    const request = vi.fn().mockResolvedValueOnce(first).mockResolvedValueOnce(second);
    Object.defineProperty(navigator, 'wakeLock', { configurable: true, value: { request } });
    const onChange = vi.fn();
    const wake = new WorkoutWakeLock(onChange);
    wake.start();
    await settle();
    expect(request).toHaveBeenCalledWith('screen');
    expect(onChange).toHaveBeenLastCalledWith(true);
    hidden = true;
    wake.syncVisibility();
    expect(first.release).toHaveBeenCalledTimes(1);
    hidden = false;
    wake.syncVisibility();
    await settle();
    expect(request).toHaveBeenCalledTimes(2);
    wake.stop();
    expect(second.release).toHaveBeenCalledTimes(1);
    Reflect.deleteProperty(navigator, 'wakeLock');
  });

  it('releases a late lock after leaving and does not retry', async () => {
    vi.spyOn(document, 'hidden', 'get').mockReturnValue(false);
    let resolve!: (lock: TestLock) => void;
    const request = vi.fn(
      () =>
        new Promise<TestLock>((r) => {
          resolve = r;
        }),
    );
    Object.defineProperty(navigator, 'wakeLock', { configurable: true, value: { request } });
    const wake = new WorkoutWakeLock(vi.fn());
    wake.start();
    wake.stop();
    const lock = new TestLock();
    resolve(lock);
    await settle();
    expect(lock.release).toHaveBeenCalledTimes(1);
    expect(request).toHaveBeenCalledTimes(1);
    Reflect.deleteProperty(navigator, 'wakeLock');
  });

  it('handles denial and revocation without a retry loop', async () => {
    vi.spyOn(document, 'hidden', 'get').mockReturnValue(false);
    const lock = new TestLock();
    const request = vi.fn().mockRejectedValueOnce(new Error('denied')).mockResolvedValueOnce(lock);
    Object.defineProperty(navigator, 'wakeLock', { configurable: true, value: { request } });
    const status = vi.fn();
    const wake = new WorkoutWakeLock(status);
    wake.start();
    await settle();
    expect(status).toHaveBeenLastCalledWith(false);
    wake.syncVisibility();
    await settle();
    expect(status).toHaveBeenLastCalledWith(true);
    await lock.release();
    expect(status).toHaveBeenLastCalledWith(false);
    expect(request).toHaveBeenCalledTimes(2);
    wake.stop();
    Reflect.deleteProperty(navigator, 'wakeLock');
  });
});

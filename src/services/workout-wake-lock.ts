/** Keep the display awake while a workout is visible. Browsers may deny or revoke the lock. */
export class WorkoutWakeLock {
  private active = false;
  private pending = false;
  private generation = 0;
  private lock: WakeLockSentinel | null = null;

  constructor(private readonly onChange: (held: boolean) => void) {}

  start(): void {
    this.active = true;
    this.syncVisibility();
  }

  syncVisibility(): void {
    if (!this.active || document.hidden) {
      this.generation++;
      this.release();
      return;
    }
    if (this.pending || this.lock) return;
    if (!navigator.wakeLock) {
      this.onChange(false);
      return;
    }
    const generation = this.generation;
    this.pending = true;
    void navigator.wakeLock.request('screen').then(
      (lock) => {
        this.pending = false;
        if (!this.active || document.hidden || generation !== this.generation || lock.released) {
          void lock.release().catch(() => {});
          if (this.active && !document.hidden && generation !== this.generation)
            this.syncVisibility();
          else if (this.active && !document.hidden) this.onChange(false);
          return;
        }
        this.lock = lock;
        lock.addEventListener(
          'release',
          () => {
            if (this.lock !== lock) return;
            this.lock = null;
            if (this.active && !document.hidden) this.onChange(false);
          },
          { once: true },
        );
        this.onChange(true);
      },
      () => {
        this.pending = false;
        if (this.active && !document.hidden && generation !== this.generation)
          this.syncVisibility();
        else if (this.active && !document.hidden) this.onChange(false);
      },
    );
  }

  stop(): void {
    this.active = false;
    this.generation++;
    this.release();
  }

  private release(): void {
    const lock = this.lock;
    this.lock = null;
    if (lock && !lock.released) void lock.release().catch(() => {});
  }
}

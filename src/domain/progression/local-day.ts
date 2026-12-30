const DAY_MS = 86_400_000;

/** Ordinal of the user's local calendar day, independent of DST day length. */
export function localDayIndex(ts: number): number {
  const d = new Date(ts);
  return Math.floor(Date.UTC(d.getFullYear(), d.getMonth(), d.getDate()) / DAY_MS);
}

export function localDayKey(ts: number): string {
  return new Date(localDayIndex(ts) * DAY_MS).toISOString().slice(0, 10);
}

export function localDayLabel(index: number): number {
  return new Date(index * DAY_MS).getUTCDay();
}

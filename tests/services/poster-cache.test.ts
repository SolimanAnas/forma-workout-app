import { describe, expect, it, vi } from 'vitest';
import { migrateLegacyPosters } from '../../src/app/poster-cache';

const base = new URL('https://example.org/forma-workout-app/');
const own = { url: new URL('exercises/squat-poster.webp', base).href };
const newer = { url: new URL('exercises/plank-poster.webp', base).href };
const sibling = { url: 'https://example.org/Other/exercises/squat-poster.webp' };
const foreign = { url: 'https://other.example/forma-workout-app/exercises/squat-poster.webp' };

function setup() {
  const response = { ok: true };
  const legacy = {
    keys: vi.fn().mockResolvedValue([own, newer, sibling, foreign]),
    match: vi.fn().mockResolvedValue(response),
    delete: vi.fn().mockResolvedValue(true),
  };
  const current = {
    match: vi.fn(async (request) => (request === newer ? response : undefined)),
    put: vi.fn().mockResolvedValue(undefined),
  };
  const storage = {
    has: vi.fn().mockResolvedValue(true),
    open: vi.fn(async (name) => (name === 'exercise-posters' ? legacy : current)),
    delete: vi.fn(),
  };
  return { legacy, current, storage, response };
}

describe('legacy poster migration', () => {
  it('moves only Forma posters and preserves existing newer responses and sibling cache', async () => {
    const { legacy, current, storage, response } = setup();
    await migrateLegacyPosters(storage as unknown as CacheStorage, base);
    expect(current.put).toHaveBeenCalledExactlyOnceWith(own, response);
    expect(legacy.delete.mock.calls).toEqual([[own], [newer]]);
    expect(storage.delete).not.toHaveBeenCalled();
  });

  it('leaves the old copy if copying fails', async () => {
    const { legacy, current, storage } = setup();
    current.put.mockRejectedValueOnce(new Error('quota'));
    await expect(migrateLegacyPosters(storage as unknown as CacheStorage, base)).rejects.toThrow(
      'quota',
    );
    expect(legacy.delete).not.toHaveBeenCalled();
  });

  it('does not recreate an absent legacy cache', async () => {
    const { storage } = setup();
    storage.has.mockResolvedValue(false);
    await migrateLegacyPosters(storage as unknown as CacheStorage, base);
    expect(storage.open).not.toHaveBeenCalled();
  });
});

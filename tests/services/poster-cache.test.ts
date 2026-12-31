import { describe, expect, it, vi } from 'vitest';
import { removePosterCaches } from '../../src/app/poster-cache';

const base = new URL('https://example.org/forma-workout-app/');
const own = { url: new URL('exercises/squat-poster.webp', base).href };
const illustration = { url: new URL('exercises/squat.webp', base).href };
const sibling = { url: 'https://example.org/Other/exercises/squat-poster.webp' };
const foreign = { url: 'https://other.example/forma-workout-app/exercises/squat-poster.webp' };

function setup() {
  const legacy = {
    keys: vi.fn().mockResolvedValue([own, illustration, sibling, foreign]),
    delete: vi.fn().mockResolvedValue(true),
  };
  const storage = {
    has: vi.fn().mockResolvedValue(true),
    open: vi.fn().mockResolvedValue(legacy),
    delete: vi.fn().mockResolvedValue(true),
  };
  return { legacy, storage };
}

describe('retired poster cleanup', () => {
  it('removes the Forma poster cache and only Forma posters from the shared legacy cache', async () => {
    const { legacy, storage } = setup();
    await removePosterCaches(storage as unknown as CacheStorage, base);
    expect(storage.delete.mock.calls).toEqual([['forma-exercise-posters-v1']]);
    expect(legacy.delete.mock.calls).toEqual([[own]]);
  });

  it('does not recreate an absent legacy cache', async () => {
    const { storage } = setup();
    storage.has.mockResolvedValue(false);
    await removePosterCaches(storage as unknown as CacheStorage, base);
    expect(storage.open).not.toHaveBeenCalled();
  });
});

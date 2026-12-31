/** Frees storage used by the retired exercise posters, which no screen shows any more. */
export async function removePosterCaches(storage: CacheStorage, base: URL): Promise<void> {
  await storage.delete('forma-exercise-posters-v1');

  // The old generic cache may contain sibling apps' assets on a shared Pages origin, so remove
  // only Forma's entries and leave the container alone.
  const legacyName = 'exercise-posters';
  if (!(await storage.has(legacyName))) return;
  const legacy = await storage.open(legacyName);
  const prefix = new URL('exercises/', base).pathname;
  for (const request of await legacy.keys()) {
    const url = new URL(request.url);
    if (
      url.origin === base.origin &&
      url.pathname.startsWith(prefix) &&
      /^[a-z0-9-]+-poster\.webp$/.test(url.pathname.slice(prefix.length))
    ) {
      await legacy.delete(request);
    }
  }
}

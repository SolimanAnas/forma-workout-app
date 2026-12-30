/** The old generic cache may contain sibling apps' assets on a shared Pages origin. */
export async function migrateLegacyPosters(storage: CacheStorage, base: URL): Promise<void> {
  const legacyName = 'exercise-posters';
  if (!(await storage.has(legacyName))) return;
  const legacy = await storage.open(legacyName);
  const prefix = new URL('exercises/', base).pathname;
  const requests = (await legacy.keys()).filter((request) => {
    const url = new URL(request.url);
    return (
      url.origin === base.origin &&
      url.pathname.startsWith(prefix) &&
      /^[a-z0-9-]+-poster\.webp$/.test(url.pathname.slice(prefix.length))
    );
  });
  if (!requests.length) return;
  const current = await storage.open('forma-exercise-posters-v1');
  for (const request of requests) {
    // Never overwrite a newer entry, or delete the old copy before a successful copy.
    if (!(await current.match(request))) {
      const response = await legacy.match(request);
      if (!response?.ok) continue;
      await current.put(request, response);
    }
    await legacy.delete(request);
  }
  // Leave the generic cache container alone: another app could be writing into it.
}

// Jediný zápis na dávku změn. Čtenáři mezitím vidí aktuální data v paměti.
export function persistentMap<T extends { t: number }>(key: string, limit: number, delay = 100) {
  let entries: Record<string, T> | undefined;
  let timer: ReturnType<typeof setTimeout>;
  let dirty = false;

  function read() {
    if (!entries) {
      try {
        const data = JSON.parse(localStorage.getItem(key) || 'null');
        if (data && typeof data === 'object' && !Array.isArray(data)) entries = data;
      } catch { /* nedostupné úložiště nebo neúplný zápis */ }
      if (!entries) entries = Object.create(null);
    }
    return entries!;
  }

  function flush() {
    if (!dirty) return;
    clearTimeout(timer);
    dirty = false;
    const entries = read();
    const keys = Object.keys(entries);
    if (keys.length > limit) {
      keys.sort((a, b) => entries[a].t - entries[b].t);
      for (let i = 0; i < keys.length - limit; i++) delete entries[keys[i]];
    }
    try { localStorage.setItem(key, JSON.stringify(entries)); } catch { /* stačí cache v paměti */ }
  }

  return {
    get(id: string) { return read()[id]; },
    set(id: string, entry: T) {
      read()[id] = entry;
      if (!dirty) timer = setTimeout(flush, delay);
      dirty = true;
      return entry;
    },
    removeWhere(predicate: (entry: T) => boolean) {
      const current = read();
      for (const id of Object.keys(current)) {
        if (predicate(current[id])) {
          delete current[id];
          dirty = true;
        }
      }
    },
    reload() { entries = undefined; dirty = false; clearTimeout(timer); },
    flush,
  };
}

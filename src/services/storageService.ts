const PREFIX = 'ecoexchange_ai_';

export const storageService = {
  get<T>(key: string, fallback: T): T {
    try {
      const raw = window.localStorage.getItem(`${PREFIX}${key}`);
      if (!raw) return fallback;
      return JSON.parse(raw) as T;
    } catch {
      return fallback;
    }
  },

  set<T>(key: string, value: T): void {
    try {
      window.localStorage.setItem(`${PREFIX}${key}`, JSON.stringify(value));
    } catch {
      // Ignore storage quota errors in restricted environments
    }
  },

  remove(key: string): void {
    try {
      window.localStorage.removeItem(`${PREFIX}${key}`);
    } catch {
      // Ignore storage errors
    }
  },
};

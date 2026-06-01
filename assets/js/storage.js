const HISTORY_STORAGE_KEY = "aotearoa-match3-history";
const MAX_HISTORY_ENTRIES = 200;

const GameHistory = {
  getAll() {
    try {
      const raw = localStorage.getItem(HISTORY_STORAGE_KEY);
      const parsed = raw ? JSON.parse(raw) : [];
      return Array.isArray(parsed) ? parsed : [];
    } catch {
      return [];
    }
  },

  save(entry) {
    const records = this.getAll();
    const record = {
      id: `${Date.now()}-${Math.random().toString(36).slice(2, 9)}`,
      result: entry.result,
      levelId: entry.levelId,
      levelName: entry.levelName,
      score: entry.score,
      targetScore: entry.targetScore,
      movesLeft: entry.movesLeft,
      playedAt: new Date().toISOString(),
    };

    records.unshift(record);

    if (records.length > MAX_HISTORY_ENTRIES) {
      records.length = MAX_HISTORY_ENTRIES;
    }

    localStorage.setItem(HISTORY_STORAGE_KEY, JSON.stringify(records));
    return record;
  },

  clear() {
    localStorage.removeItem(HISTORY_STORAGE_KEY);
  },

  getSummary() {
    const records = this.getAll();
    const wins = records.filter((r) => r.result === "win").length;
    const fails = records.filter((r) => r.result === "fail").length;
    const total = wins + fails;

    return {
      wins,
      fails,
      total,
      winRate: total > 0 ? Math.round((wins / total) * 100) : 0,
    };
  },
};

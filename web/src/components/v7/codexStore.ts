import type { Stance } from "../../types/domain";

export interface CodexRunEntry {
  id: string;
  timestamp: number;
  topicId: string;
  topicTitle: string;
  openingLine: string;
  archetypeId: string;
  archetypeName: string;
  endingId: string;
  endingTitle: string;
  endingStance: Stance;
}

export interface ParallelCodexState {
  unlockedArchetypeIds: string[];
  unlockedEndingKeys: string[];
  recentRuns: CodexRunEntry[];
}

const STORAGE_KEY = "zhihu_parallel_life_codex_v7";

const EMPTY_CODEX: ParallelCodexState = {
  unlockedArchetypeIds: [],
  unlockedEndingKeys: [],
  recentRuns: [],
};

export function loadCodex(): ParallelCodexState {
  try {
    const raw = window.localStorage.getItem(STORAGE_KEY);
    if (!raw) return EMPTY_CODEX;
    const parsed = JSON.parse(raw) as Partial<ParallelCodexState>;
    return {
      unlockedArchetypeIds: Array.isArray(parsed.unlockedArchetypeIds)
        ? parsed.unlockedArchetypeIds
        : [],
      unlockedEndingKeys: Array.isArray(parsed.unlockedEndingKeys)
        ? parsed.unlockedEndingKeys
        : [],
      recentRuns: Array.isArray(parsed.recentRuns) ? parsed.recentRuns.slice(0, 12) : [],
    };
  } catch {
    return EMPTY_CODEX;
  }
}

export function recordArchetypeUnlock(archetypeId: string): ParallelCodexState {
  const cur = loadCodex();
  if (cur.unlockedArchetypeIds.includes(archetypeId)) return cur;
  const next: ParallelCodexState = {
    ...cur,
    unlockedArchetypeIds: [...cur.unlockedArchetypeIds, archetypeId],
  };
  try {
    window.localStorage.setItem(STORAGE_KEY, JSON.stringify(next));
  } catch {
    // ignore storage quota error
  }
  return next;
}

export function recordEndingRun(entry: Omit<CodexRunEntry, "id" | "timestamp">): ParallelCodexState {
  const cur = loadCodex();
  const endingKey = `${entry.topicId}::${entry.endingId}`;
  const next: ParallelCodexState = {
    unlockedArchetypeIds: Array.from(
      new Set([...cur.unlockedArchetypeIds, entry.archetypeId]),
    ),
    unlockedEndingKeys: Array.from(new Set([...cur.unlockedEndingKeys, endingKey])),
    recentRuns: [
      {
        ...entry,
        id: `${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
        timestamp: Date.now(),
      },
      ...cur.recentRuns,
    ].slice(0, 12),
  };
  try {
    window.localStorage.setItem(STORAGE_KEY, JSON.stringify(next));
  } catch {
    // ignore
  }
  return next;
}

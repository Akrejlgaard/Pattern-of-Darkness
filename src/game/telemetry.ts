import {
  DEMO_CLASS_SESSIONS,
  type DarkPatternKind,
  type DecisionEvent,
  type StudentSessionRecord,
} from './gameData';

const STORAGE_KEY_ACTIVE = 'guldfaelden_active_session_v1';
const STORAGE_KEY_SAVED = 'guldfaelden_saved_sessions_v1';

export function createNewSession(studentName: string): StudentSessionRecord {
  const cleanName = studentName.trim() || 'Elev';
  return {
    id: `session-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`,
    studentName: cleanName,
    createdAt: new Date().toISOString(),
    isDemo: false,
    totalPlaySeconds: 0,
    currentLevel: 1,
    battlesWon: 0,
    battlesLost: 0,
    bossesDefeated: 0,
    goldEarned: 0,
    goldSpent: 0,
    crystalsSpent: 0,
    lootboxesOpened: 0,
    lootboxGoldSpent: 0,
    lootboxValueWon: 0,
    levelTimings: [],
    events: [],
  };
}

export function appendDecisionEvent(
  session: StudentSessionRecord,
  params: Omit<DecisionEvent, 'id'>
): StudentSessionRecord {
  const event: DecisionEvent = {
    id: `ev-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
    ...params,
  };
  return {
    ...session,
    events: [...session.events, event],
  };
}

export function saveActiveSession(session: StudentSessionRecord): void {
  try {
    localStorage.setItem(STORAGE_KEY_ACTIVE, JSON.stringify(session));
  } catch {
    // Ignore storage quota errors in restricted iframe environments
  }
}

export function loadActiveSession(): StudentSessionRecord | null {
  try {
    const raw = localStorage.getItem(STORAGE_KEY_ACTIVE);
    if (!raw) return null;
    const parsed = JSON.parse(raw) as StudentSessionRecord;
    if (parsed && typeof parsed.id === 'string' && Array.isArray(parsed.levelTimings)) {
      return parsed;
    }
    return null;
  } catch {
    return null;
  }
}

export function loadImportedSessions(): StudentSessionRecord[] {
  try {
    const raw = localStorage.getItem(STORAGE_KEY_SAVED);
    if (!raw) return [];
    const parsed = JSON.parse(raw) as StudentSessionRecord[];
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return [];
  }
}

export function saveImportedSessions(sessions: StudentSessionRecord[]): void {
  try {
    localStorage.setItem(STORAGE_KEY_SAVED, JSON.stringify(sessions));
  } catch {
    // Ignore storage quota errors
  }
}

export function getAllDashboardSessions(
  activeSession: StudentSessionRecord | null,
  importedSessions: StudentSessionRecord[],
  includeDemo: boolean
): StudentSessionRecord[] {
  const list: StudentSessionRecord[] = [];
  if (activeSession) {
    list.push(activeSession);
  }
  for (const s of importedSessions) {
    if (!list.some((existing) => existing.id === s.id)) {
      list.push(s);
    }
  }
  if (includeDemo) {
    for (const demo of DEMO_CLASS_SESSIONS) {
      list.push(demo);
    }
  }
  return list;
}

export interface PatternSummaryStat {
  pattern: DarkPatternKind;
  shown: number;
  accepted: number;
  resisted: number;
  acceptRate: number;
}

export function aggregatePatternStats(
  sessions: StudentSessionRecord[]
): PatternSummaryStat[] {
  const kinds: DarkPatternKind[] = [
    'energy_wall',
    'lootbox',
    'fomo_offer',
    'streak_save',
    'currency_pack',
    'one_more_nudge',
  ];

  return kinds.map((pattern) => {
    let shown = 0;
    let accepted = 0;
    let resisted = 0;

    for (const session of sessions) {
      for (const ev of session.events) {
        if (ev.pattern !== pattern) continue;
        if (ev.action === 'shown') shown += 1;
        else if (ev.action === 'accepted') accepted += 1;
        else if (ev.action === 'resisted') resisted += 1;
      }
    }

    const totalDecisions = accepted + resisted;
    const effectiveShown = Math.max(shown, totalDecisions);
    const acceptRate =
      totalDecisions > 0
        ? Math.round((accepted / totalDecisions) * 100)
        : 0;

    return {
      pattern,
      shown: effectiveShown,
      accepted,
      resisted,
      acceptRate,
    };
  });
}

export function sessionsToCsv(sessions: StudentSessionRecord[]): string {
  const headers = [
    'Elev',
    'Spilletid (sek)',
    'Level',
    'Sejre',
    'Nederlag',
    'Bosser',
    'Guld brugt',
    'Krystaller brugt',
    'Lootboxes',
    'Lootbox Brugt (Guld)',
    'Lootbox Værdi (Guld)',
    'Dark Pattern Valg (Accepteret)',
    'Dark Pattern Valg (Modstået)',
  ];

  const rows = sessions.map((s) => {
    const accepted = s.events.filter((e) => e.action === 'accepted').length;
    const resisted = s.events.filter((e) => e.action === 'resisted').length;
    return [
      `"${s.studentName.replace(/"/g, '""')}"`,
      Math.round(s.totalPlaySeconds),
      s.currentLevel,
      s.battlesWon,
      s.battlesLost,
      s.bossesDefeated,
      s.goldSpent,
      s.crystalsSpent,
      s.lootboxesOpened,
      s.lootboxGoldSpent,
      s.lootboxValueWon,
      accepted,
      resisted,
    ].join(';');
  });

  return [headers.join(';'), ...rows].join('\n');
}

export function parseImportedSessionsJson(rawJson: string): StudentSessionRecord[] {
  const parsed = JSON.parse(rawJson);
  const items = Array.isArray(parsed) ? parsed : [parsed];
  return items.filter(
    (item): item is StudentSessionRecord =>
      item &&
      typeof item === 'object' &&
      typeof item.studentName === 'string' &&
      typeof item.currentLevel === 'number' &&
      Array.isArray(item.levelTimings) &&
      Array.isArray(item.events)
  );
}

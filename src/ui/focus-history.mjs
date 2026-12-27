// A local calendar day is independent of UTC offset and daylight saving transitions.
export function dayKey(now = new Date()) {
  return [now.getFullYear(), String(now.getMonth() + 1).padStart(2, '0'),
    String(now.getDate()).padStart(2, '0')].join('-');
}

export function focusStats(previous, now = new Date()) {
  const today = dayKey(now);
  const yesterday = dayKey(new Date(now.getFullYear(), now.getMonth(), now.getDate() - 1));
  const records = Array.isArray(previous?.history) ? previous.history : [];
  const history = records.filter(row => row && !String(row.id).startsWith('sess-seed-'))
    .map(row => {
      if (row.day) return row;
      // v2.0 recorded a local completion timestamp in the ID. Keep undated entries in history.
      const stamp = /^sess-([a-z0-9]+)$/.exec(row.id)?.[1];
      const ms = Number.parseInt(stamp, 36);
      return { ...row, day: ms > 0 && ms <= now.getTime() ? dayKey(new Date(ms)) : null };
    });
  const days = new Set(history.map(row => row.day));
  const current = history.filter(row => row.day === today);
  const sameDay = previous?.day === today;
  let streakDays = 0;
  if (previous?.lastActiveDay === today || previous?.lastActiveDay === yesterday) {
    streakDays = previous.streakDays || 0;
  } else {
    const cursor = new Date(now);
    if (!days.has(today)) cursor.setDate(cursor.getDate() - 1);
    while (days.has(dayKey(cursor))) {
      streakDays++;
      cursor.setDate(cursor.getDate() - 1);
    }
  }
  return {
    day: today,
    todayMinutes: sameDay ? previous.todayMinutes : current.reduce((sum, row) => sum + Number(row.minutes), 0),
    completedSessions: sameDay ? previous.completedSessions : current.length,
    goalMinutes: previous?.goalMinutes || 90,
    lastActiveDay: previous?.lastActiveDay || (days.has(today) ? today : days.has(yesterday) ? yesterday : null),
    streakDays,
    history,
  };
}

export function addSession(previous, entry, now = new Date()) {
  const stats = focusStats(previous, now);
  const yesterday = dayKey(new Date(now.getFullYear(), now.getMonth(), now.getDate() - 1));
  if (!stats.completedSessions) {
    stats.streakDays = stats.lastActiveDay === yesterday ? stats.streakDays + 1 : 1;
  }
  stats.lastActiveDay = stats.day;
  stats.todayMinutes += entry.minutes;
  stats.completedSessions++;
  stats.history = [{ ...entry, day: stats.day }, ...stats.history].slice(0, 12);
  return stats;
}

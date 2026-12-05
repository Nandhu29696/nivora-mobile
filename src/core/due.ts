const pad = (n: number) => String(n).padStart(2, '0');

/**
 * "Later today" for a new task: 18:00 until late afternoon, then a time still ahead tonight,
 * so a task added in the evening isn't overdue the moment it's saved.
 */
export function laterToday(now = new Date()): { label: string; at: Date } {
  const at = new Date(now);
  if (now.getHours() < 17) {
    at.setHours(18, 0, 0, 0);
    return { label: 'Today 18:00', at };
  }
  const hour = Math.min(23, Math.max(21, now.getHours() + 2));
  const minute = hour === 23 ? 59 : 0;
  at.setHours(hour, minute, 0, 0);
  return { label: `Tonight ${pad(hour)}:${pad(minute)}`, at };
}

const MINUTE = 60_000;
export const DAY = 86_400_000;

export const startOfDay = (offset = 0) => {
  const d = new Date();
  d.setHours(0, 0, 0, 0);
  d.setDate(d.getDate() + offset);
  return d.getTime();
};

export const money = (n: number) => '$' + Math.round(n).toLocaleString('en-US');
export const shortMoney = (n: number) => (n >= 1000 ? `$${(n / 1000).toFixed(n % 1000 && n < 100_000 ? 1 : 0)}k` : `$${n}`);

/** Whole days between today and a timestamp. Negative means the past. */
export const dayOffset = (at: number) => Math.round((new Date(at).setHours(0, 0, 0, 0) - startOfDay()) / DAY);

export const ago = (at: number) => {
  const m = (Date.now() - at) / MINUTE;
  if (m < 1) return 'now';
  if (m < 60) return `${Math.floor(m)}m`;
  if (m < 1440) return `${Math.floor(m / 60)}h`;
  return `${Math.floor(m / 1440)}d`;
};

export const clock = (at: number) =>
  new Date(at).toLocaleTimeString('en-US', { hour: 'numeric', minute: '2-digit' }).toLowerCase();

export const shortDate = (at: number) => new Date(at).toLocaleDateString('en-US', { month: 'short', day: 'numeric' });

export const dayName = (at: number) => {
  const d = dayOffset(at);
  if (d === 0) return 'Today';
  if (d === -1) return 'Yesterday';
  return new Date(at).toLocaleDateString('en-US', { weekday: 'long', month: 'short', day: 'numeric' });
};

export const dueLabel = (at: number) => {
  const d = dayOffset(at);
  if (d < -1) return `${-d} days late`;
  if (d === -1) return '1 day late';
  if (d === 0) return 'Today';
  if (d === 1) return 'Tomorrow';
  return shortDate(at);
};

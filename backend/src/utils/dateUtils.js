import { env } from '../config/env.js';

export function getMonthKey(date = new Date()) {
  const year = date.getUTCFullYear();
  const month = String(date.getUTCMonth() + 1).padStart(2, '0');
  return `${year}-${month}`;
}

export function isPastGracePeriod(monthKey, now = new Date(), graceDays = env.rentGraceDays) {
  const currentMonthKey = getMonthKey(now);
  if (monthKey < currentMonthKey) return true;
  if (monthKey > currentMonthKey) return false;
  return now.getUTCDate() > graceDays;
}

export function computeRentStatus(monthlyRent, paidTotal, monthKey, now = new Date(), graceDays = env.rentGraceDays) {
  if (paidTotal === monthlyRent) return 'Matched';
  if (paidTotal > monthlyRent) return 'Overpaid';
  const overdue = isPastGracePeriod(monthKey, now, graceDays);
  if (paidTotal > 0) {
    return overdue ? 'Overdue (Partial)' : 'Partial (Grace)';
  }
  return overdue ? 'Overdue' : 'Pending (Grace)';
}

export function getLastNWeekBuckets(n = 8, now = new Date()) {
  const buckets = [];
  // Start of current UTC week (Monday)
  const day = now.getUTCDay(); // 0=Sun..6=Sat
  const diffToMonday = day === 0 ? -6 : 1 - day;
  const currentWeekStart = new Date(
    Date.UTC(now.getUTCFullYear(), now.getUTCMonth(), now.getUTCDate() + diffToMonday)
  );

  for (let i = n - 1; i >= 0; i -= 1) {
    const start = new Date(currentWeekStart);
    start.setUTCDate(start.getUTCDate() - i * 7);
    const end = new Date(start);
    end.setUTCDate(end.getUTCDate() + 7);
    const label = `${start.toLocaleString('en-US', { month: 'short', timeZone: 'UTC' })} ${start.getUTCDate()}`;
    buckets.push({ start, end, label, count: 0 });
  }
  return buckets;
}

export function parseDate(value) {
  if (!value) return null;
  const date = new Date(value);
  return Number.isNaN(date.getTime()) ? null : date;
}

export function formatDate(value, options = { month: 'short', day: 'numeric', year: 'numeric' }) {
  const date = parseDate(value);
  if (!date) return 'No date';
  return date.toLocaleDateString('en-US', options);
}

export function formatShortDate(value) {
  return formatDate(value, { month: 'short', day: 'numeric' });
}

export function formatDateTime(value) {
  const date = parseDate(value);
  if (!date) return 'No date';
  return date.toLocaleString('en-US', {
    month: 'short',
    day: 'numeric',
    year: 'numeric',
    hour: 'numeric',
    minute: '2-digit',
  });
}

/** Convert a date value to the YYYY-MM-DD value expected by <input type="date">. */
export function toDateInput(value) {
  const date = parseDate(value);
  if (!date) return '';
  const year = date.getFullYear();
  const month = String(date.getMonth() + 1).padStart(2, '0');
  const day = String(date.getDate()).padStart(2, '0');
  return `${year}-${month}-${day}`;
}

/** Convert a YYYY-MM-DD input value to an ISO timestamp at local start or end of day. */
export function toApiDate(value, { endOfDay = false } = {}) {
  if (!value) return null;
  const time = endOfDay ? 'T23:59:59.999' : 'T00:00:00.000';
  return new Date(`${value}${time}`).toISOString();
}

/** A YYYY-MM-DD value for a day offset from today, used as a form default. */
export function dateInputFromNow(days = 0) {
  return toDateInput(new Date(Date.now() + days * 24 * 60 * 60 * 1000));
}

/** Whole calendar days from today. Negative means the date has passed. */
export function daysFromToday(value) {
  const date = parseDate(value);
  if (!date) return null;
  const today = new Date();
  today.setHours(0, 0, 0, 0);
  const target = new Date(date);
  target.setHours(0, 0, 0, 0);
  return Math.round((target.getTime() - today.getTime()) / (24 * 60 * 60 * 1000));
}

/** Human-friendly deadline label and tone used by cards and lists. */
export function getDueMeta(task) {
  const date = parseDate(task?.dueDate);
  if (!date) return { label: 'No due date', tone: 'neutral' };

  const formatted = formatShortDate(date);
  if (task.status === 'Completed') {
    return { label: `Completed · due ${formatted}`, tone: 'done' };
  }

  const days = daysFromToday(date);
  if (days < 0) return { label: `${Math.abs(days)}d overdue · ${formatted}`, tone: 'danger' };
  if (days === 0) return { label: `Due today · ${formatted}`, tone: 'warning' };
  if (days === 1) return { label: `Due tomorrow · ${formatted}`, tone: 'warning' };
  if (days <= 7) return { label: `Due in ${days}d · ${formatted}`, tone: 'warning' };
  return { label: `Due ${formatted}`, tone: 'neutral' };
}

export function formatRelativeTime(value) {
  const date = parseDate(value);
  if (!date) return '';
  const seconds = Math.round((Date.now() - date.getTime()) / 1000);
  if (seconds < 60) return 'just now';
  const minutes = Math.round(seconds / 60);
  if (minutes < 60) return `${minutes}m ago`;
  const hours = Math.round(minutes / 60);
  if (hours < 24) return `${hours}h ago`;
  const days = Math.round(hours / 24);
  if (days < 7) return `${days}d ago`;
  return formatShortDate(date);
}

export function getInitials(name = '') {
  const parts = String(name).trim().split(/\s+/).filter(Boolean);
  if (!parts.length) return 'U';
  return parts
    .slice(0, 2)
    .map((part) => part[0].toUpperCase())
    .join('');
}

export function getGreeting() {
  const hour = new Date().getHours();
  if (hour < 12) return 'Good morning';
  if (hour < 18) return 'Good afternoon';
  return 'Good evening';
}

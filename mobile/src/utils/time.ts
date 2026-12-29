/**
 * Relative-time formatting ("Just now", "5m ago", "3h ago", "2d ago",
 * then a locale date). Extracted from NotificationScreen so it can be
 * reused and unit tested. Invalid timestamps render as an empty string
 * instead of "NaN" output.
 */
export function formatRelativeTime(timestamp: string, now: Date = new Date()): string {
  const date = new Date(timestamp);
  if (Number.isNaN(date.getTime())) return '';

  const diff = now.getTime() - date.getTime();
  if (diff < 0) return 'Just now';
  if (diff < 60000) return 'Just now';
  if (diff < 3600000) return `${Math.floor(diff / 60000)}m ago`;
  if (diff < 86400000) return `${Math.floor(diff / 3600000)}h ago`;
  if (diff < 604800000) return `${Math.floor(diff / 86400000)}d ago`;
  return date.toLocaleDateString();
}

const dateFmt = new Intl.DateTimeFormat('es-MX', { day: '2-digit', month: 'short' });
const timeFmt = new Intl.DateTimeFormat('es-MX', { hour: '2-digit', minute: '2-digit', hour12: false });
const longDateFmt = new Intl.DateTimeFormat('es-MX', {
  weekday: 'long',
  day: 'numeric',
  month: 'long',
});

export function isToday(iso: string, now: Date = new Date()): boolean {
  const d = new Date(iso);
  return (
    d.getFullYear() === now.getFullYear() &&
    d.getMonth() === now.getMonth() &&
    d.getDate() === now.getDate()
  );
}

export function formatDate(iso: string): string {
  return dateFmt.format(new Date(iso)).replace('.', '');
}

export function formatTime(iso: string): string {
  return timeFmt.format(new Date(iso));
}

export function formatDateTime(iso: string): string {
  return isToday(iso) ? `Hoy ${formatTime(iso)}` : `${formatDate(iso)} ${formatTime(iso)}`;
}

export function formatLongDate(d: Date = new Date()): string {
  const s = longDateFmt.format(d);
  return s.charAt(0).toUpperCase() + s.slice(1);
}

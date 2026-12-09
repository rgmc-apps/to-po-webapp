export function formatCurrency(amount: number | undefined | null): string {
  return `₱${(amount ?? 0).toLocaleString('en-PH', {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  })}`;
}

export function formatDate(iso: string): string {
  if (!iso) return 'Unknown date';
  const d = new Date(iso);
  // BC's zero-date sentinel (e.g. "0001-01-01") parses as a *valid* Date, not NaN.
  if (Number.isNaN(d.getTime()) || d.getFullYear() < 1900) return 'Unknown date';
  return d.toLocaleDateString('en-PH', {
    month: 'short',
    day: 'numeric',
    year: 'numeric',
  });
}

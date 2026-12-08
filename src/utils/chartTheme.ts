/** Lee tokens CSS de gráficos para Recharts (respeta tema/paleta). */
export function getChartColor(index = 1): string {
  if (typeof window === 'undefined') return '#7c3aed';
  const n = ((index - 1) % 5) + 1;
  const v = getComputedStyle(document.documentElement).getPropertyValue(`--chart-${n}`).trim();
  return v || '#7c3aed';
}

export function getChartPalette(count = 6): string[] {
  const base = [1, 2, 3, 4, 5].map((i) => getChartColor(i));
  while (base.length < count) base.push(base[base.length % 5]);
  return base.slice(0, count);
}

export function getChartMutedStroke(): string {
  if (typeof window === 'undefined') return '#94a3b8';
  const border = getComputedStyle(document.documentElement).getPropertyValue('--border').trim();
  const muted = getComputedStyle(document.documentElement).getPropertyValue('--muted-foreground').trim();
  return muted || border || '#94a3b8';
}

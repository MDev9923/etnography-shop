export const threadSizes = [
  19, 22, 24, 25, 25.5, 26, 27, 28, 28.5, 29, 30, 30.5, 31, 31.5, 32,
  33, 34, 35, 35.5, 36, 37, 37.5, 38, 39, 40, 40.5, 41, 42, 43, 43.5,
  44, 45, 46, 47, 48, 49, 50, 52, 53, 54, 55, 56, 58, 60, 62, 63, 64,
  67, 70, 72, 75, 77, 82, 86, 95, 100, 105, 107, 110, 112, 114, 120,
  122, 127, 150,
];

export function getThreadSize(product: { category: string; specs?: Record<string, unknown> }) {
  if (product.category !== 'lensFilter') return '';
  const raw = String(product.specs?.threadSize ?? '').replace(/mm$/i, '').trim().replace(',', '.');
  const size = Number(raw);
  return Number.isFinite(size) && size > 0 ? String(size) : '';
}

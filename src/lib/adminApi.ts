export const ADMIN_API_URL = (
  process.env.NEXT_PUBLIC_ADMIN_API_URL ||
  process.env.NEXT_PUBLIC_API_URL ||
  'http://localhost:3003'
).replace(/\/+$/, '');

import dotenv from 'dotenv';

dotenv.config();

const PLACEHOLDER_KEYS = new Set(['', 'MY_GEMINI_API_KEY', 'YOUR_API_KEY']);

export function getPort(): number {
  const raw = process.env.PORT;
  const parsed = raw ? Number.parseInt(raw, 10) : 3000;
  return Number.isFinite(parsed) && parsed > 0 ? parsed : 3000;
}

export function getAppUrl(fallbackOrigin?: string): string {
  const raw = (process.env.APP_URL || '').trim();
  if (raw && raw !== 'MY_APP_URL' && /^https?:\/\//i.test(raw)) {
    return raw.replace(/\/+$/, '');
  }
  if (fallbackOrigin && /^https?:\/\//i.test(fallbackOrigin)) {
    return fallbackOrigin.replace(/\/+$/, '');
  }
  return 'http://localhost:3000';
}

export function isGeminiLiveEnabled(): boolean {
  const liveFlag = (process.env.ENABLE_LIVE_GEMINI || '').trim().toLowerCase();
  if (liveFlag === 'false' || liveFlag === '0') {
    return false;
  }
  const key = (process.env.GEMINI_API_KEY || '').trim();
  return key.length > 0 && !PLACEHOLDER_KEYS.has(key);
}

import type { TimeZoneMode } from '../types';

export const FLIGHT_START = Date.parse('2014-03-07T16:20:00Z');
export const FLIGHT_END = Date.parse('2014-03-08T01:30:00Z');
export const TAKEOFF = Date.parse('2014-03-07T16:42:00Z');
export const LAST_VOICE = Date.parse('2014-03-07T17:19:30Z');
export const LAST_RADAR = Date.parse('2014-03-07T18:22:12Z');
export const LAST_SIGNAL = Date.parse('2014-03-08T00:19:37Z');
export const FAILED_PING = Date.parse('2014-03-08T01:15:56Z');
export const MYT_OFFSET_MS = 8 * 3600 * 1000;

export function shifted(ms: number, tz: TimeZoneMode): Date {
  return new Date(ms + (tz === 'MYT' ? MYT_OFFSET_MS : 0));
}

export function fmtClock(ms: number, tz: TimeZoneMode = 'UTC', seconds = true): string {
  const iso = shifted(ms, tz).toISOString();
  return iso.slice(11, seconds ? 19 : 16);
}

export function fmtDate(ms: number, tz: TimeZoneMode = 'UTC'): string {
  const iso = shifted(ms, tz).toISOString();
  return iso.slice(0, 10);
}

export function fmtDayMonth(ms: number, tz: TimeZoneMode = 'UTC'): string {
  const d = shifted(ms, tz);
  return d.toLocaleDateString('en-GB', { day: '2-digit', month: 'short', timeZone: 'UTC' });
}

export function fmtDateTime(ms: number, tz: TimeZoneMode = 'UTC', seconds = false): string {
  return `${fmtDayMonth(ms, tz)} ${shifted(ms, tz).getUTCFullYear()} · ${fmtClock(ms, tz, seconds)} ${tz}`;
}

export function fmtDuration(ms: number, short = false): string {
  const total = Math.max(0, Math.floor(ms / 1000));
  const h = Math.floor(total / 3600);
  const m = Math.floor((total % 3600) / 60);
  const s = total % 60;
  if (short) return h > 0 ? `${h}h ${String(m).padStart(2, '0')}m` : `${m}m ${String(s).padStart(2, '0')}s`;
  return `${h}h ${String(m).padStart(2, '0')}m ${String(s).padStart(2, '0')}s`;
}

export function tzSuffix(tz: TimeZoneMode): string {
  return tz === 'UTC' ? 'UTC' : 'MYT (UTC+8)';
}

export function parseUtc(s: string): number {
  return Date.parse(s);
}

/** Convert UTC ISO string to an MYT date part, for labels. */
export function localDateLabel(utcIso: string, tz: TimeZoneMode): string {
  return fmtDate(Date.parse(utcIso), tz);
}

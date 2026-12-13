import { badRequest } from './errors.js';
import { isValidDate } from './dates.js';

export function reqString(v, label, max = 80) {
  if (typeof v !== 'string' || !v.trim()) throw badRequest(`${label} is required.`);
  if (v.trim().length > max) throw badRequest(`${label} must be at most ${max} characters.`);
  return v.trim();
}

export function optString(v, label, max = 120) {
  if (v == null || v === '') return '';
  if (typeof v !== 'string') throw badRequest(`${label} must be text.`);
  if (v.trim().length > max) throw badRequest(`${label} must be at most ${max} characters.`);
  return v.trim();
}

const toNum = (v) => (typeof v === 'string' && v.trim() !== '' ? Number(v) : v);

export function positive(v, label) {
  const n = toNum(v);
  if (typeof n !== 'number' || !Number.isFinite(n) || n <= 0 || n > 1e12) throw badRequest(`${label} must be a number greater than zero.`);
  return n;
}

export function nonNegative(v, label) {
  const n = toNum(v);
  if (typeof n !== 'number' || !Number.isFinite(n) || n < 0 || n > 1e12) throw badRequest(`${label} must be zero or more.`);
  return n;
}

export function oneOf(v, list, label) {
  if (!list.includes(v)) throw badRequest(`${label} is not valid.`);
  return v;
}

export function dateStr(v, label) {
  if (!isValidDate(v)) throw badRequest(`${label} must be a valid date (YYYY-MM-DD).`);
  return v;
}

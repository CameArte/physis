import { get, put } from '@vercel/blob';
import crypto from 'node:crypto';

const PATH = 'agenda/datos.json';
const DAY = /^\d{4}-\d{2}-\d{2}_\d{4}$/;

export const DEF = {
  wa: '527531249206', dur: 60, dias: 14,
  horario: { 0: '', 1: '09:00-20:00', 2: '09:00-20:00', 3: '09:00-20:00', 4: '09:00-20:00', 5: '09:00-20:00', 6: '09:00-15:00' }
};

export function json(data, status = 200) {
  return new Response(JSON.stringify(data), {
    status,
    headers: { 'content-type': 'application/json; charset=utf-8', 'cache-control': 'no-store' }
  });
}

export async function load() {
  let r;
  try {
    r = await get(PATH, { access: 'private', useCache: false });
  } catch (e) {
    if (e && e.name === 'BlobNotFoundError') r = null; else throw e;
  }
  if (!r || r.statusCode !== 200) return { cfg: { ...DEF }, ocupados: {}, privado: {} };
  const d = JSON.parse(await new Response(r.stream).text());
  return { cfg: { ...DEF, ...(d.cfg || {}) }, ocupados: d.ocupados || {}, privado: d.privado || {} };
}

export async function save(d) {
  await put(PATH, JSON.stringify(d), {
    access: 'private', allowOverwrite: true, addRandomSuffix: false,
    contentType: 'application/json', cacheControlMaxAge: 60
  });
}

function key() {
  return crypto.createHash('sha256')
    .update('physis:' + (process.env.ADMIN_PASSWORD || '') + ':' + (process.env.BLOB_READ_WRITE_TOKEN || ''))
    .digest();
}
const sign = (s) => crypto.createHmac('sha256', key()).update(s).digest('base64url');

export function checkPassword(p) {
  const real = process.env.ADMIN_PASSWORD;
  if (!real || typeof p !== 'string') return false;
  const a = crypto.createHash('sha256').update(p).digest();
  const b = crypto.createHash('sha256').update(real).digest();
  return crypto.timingSafeEqual(a, b);
}

export function makeToken() {
  const exp = String(Date.now() + 30 * 24 * 3600 * 1000);
  return exp + '.' + sign(exp);
}

export function isAdmin(request) {
  const h = request.headers.get('authorization') || '';
  const t = h.startsWith('Bearer ') ? h.slice(7) : '';
  const [exp, sig] = t.split('.');
  if (!exp || !sig || !process.env.ADMIN_PASSWORD) return false;
  if (Number(exp) < Date.now()) return false;
  const good = sign(exp);
  return good.length === sig.length && crypto.timingSafeEqual(Buffer.from(good), Buffer.from(sig));
}

export const validId = (id) => typeof id === 'string' && DAY.test(id);
export const clip = (v, n) => (typeof v === 'string' ? v.trim().slice(0, n) : '');

// SIPELA — penyimpanan data publikasi di server Netlify (Netlify Blobs).
//   GET    /api/data?key=systems | sys-<id> | sys-<id>-cust   → baca (publik, untuk tamu)
//   POST   /api/data?check=1                                   → uji sandi admin
//   PUT    /api/data?key=…        (body JSON)                  → simpan (admin)
//   DELETE /api/data?key=…                                     → hapus (admin)
// Admin dikenali dari header x-sipela-user / x-sipela-pass; server membandingkan sha256("user:sandi")
// dengan SIPELA_ADMIN_HASH (variabel lingkungan) atau nilai bawaan di bawah.
import { getStore } from '@netlify/blobs';
import { createHash } from 'node:crypto';

const ADMIN_HASH = process.env.SIPELA_ADMIN_HASH || '804dea4160afaf14caf51f0181dc3fadc1691fe9ae49b50f84307703cfa2dfe3';
const KEY = /^(systems|sys-[A-Za-z0-9]+(-cust)?)$/;
const json = (o, status = 200) => new Response(JSON.stringify(o), { status, headers: { 'content-type': 'application/json; charset=utf-8', 'cache-control': 'no-store' } });

function isAdmin(req) {
  const u = req.headers.get('x-sipela-user') || '', p = req.headers.get('x-sipela-pass') || '';
  if (!u || !p) return false;
  let user = u, pass = p;
  try { user = decodeURIComponent(u); pass = decodeURIComponent(p); } catch {}
  return createHash('sha256').update(`${user}:${pass}`).digest('hex') === ADMIN_HASH;
}

export default async (req) => {
  const url = new URL(req.url);
  const key = url.searchParams.get('key') || '';
  const store = getStore('sipela');

  if (req.method === 'GET') {
    if (!KEY.test(key)) return json({ error: 'key tidak valid' }, 400);
    const v = await store.get(key);
    if (v == null) return json({ error: 'tidak ditemukan' }, 404);
    return new Response(v, { headers: { 'content-type': 'application/json; charset=utf-8', 'cache-control': 'no-store' } });
  }

  if (!isAdmin(req)) {
    await new Promise(r => setTimeout(r, 700));   // perlambat tebak-tebakan sandi
    return json({ error: 'Nama pengguna atau sandi admin salah' }, 401);
  }
  if (req.method === 'POST') return json({ ok: true });
  if (!KEY.test(key)) return json({ error: 'key tidak valid' }, 400);

  if (req.method === 'PUT') {
    const body = await req.text();
    try { JSON.parse(body); } catch { return json({ error: 'isi bukan JSON' }, 400); }
    await store.set(key, body);
    return json({ ok: true, bytes: body.length });
  }
  if (req.method === 'DELETE') { await store.delete(key); return json({ ok: true }); }
  return json({ error: 'metode tidak didukung' }, 405);
};

export const config = { path: '/api/data' };

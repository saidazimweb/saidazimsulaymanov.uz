import { db, settings, limited, now } from './lib.js';
import { page, kurs } from './page.js';
import { admin } from './admin.js';
import { dars, teacher } from './dars.js';

const out = (ok, msg, status = 200, more = {}) => Response.json({ ok, msg, ...more }, { status, headers: { 'Cache-Control': 'no-store' } });

// Ixtiyoriy: TG_TOKEN va TG_CHAT maxfiy qiymatlari qo'yilsa, yangi ariza va izohlar Telegramga ham keladi.
const tg = async (env, text) => {
  if (!env.TG_TOKEN || !env.TG_CHAT) return;
  try {
    const r = await fetch(`https://api.telegram.org/bot${env.TG_TOKEN}/sendMessage`, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ chat_id: env.TG_CHAT, text }) });
    if (!r.ok) console.error('Telegram javobi:', r.status);
  } catch { console.error('Telegramga ulanib bölmadi'); }
};

const api = async (req, env, ctx) => {
  if (req.method !== 'POST') return out(false, 'Notöğri sörov.', 405);
  let form;
  try { form = await req.formData(); } catch { return out(false, 'Notöğri sörov.', 400); }
  const f = (k, max) => { const v = form.get(k); return typeof v === 'string' ? [...v.trim()].slice(0, max).join('') : ''; };
  if (f('website', 50)) return out(true, 'Rahmat!'); // robotlar uchun tuzoq
  const d = await db(env);

  if (f('type', 10) === 'izoh') {
    const name = f('name', 60), body = f('body', 800);
    const role = ['Öquvçi', 'Ota-ona', 'Hamkasb'].find(r => r === f('role', 20)) ?? 'Mehmon';
    if (name.length < 2 || body.length < 5) return out(false, 'Ismingiz va fikringizni yozing.', 422);
    if (/https?:\/\/|www\.|t\.me\//i.test(name + ' ' + body)) return out(false, 'Izohda havola qoldirib bölmaydi.', 422);
    if (await limited(d, env, req, 'izoh', 3, 600)) return out(false, 'Ketma-ket köp izoh yuborildi. 10 daqiqadan keyin urinib köring.', 429);
    const shown = (await settings(d)).moderate !== '1';
    await d.run('INSERT INTO comments(name,role,body,ok,at) VALUES(?,?,?,?,?)', name, role, body, shown ? 1 : 0, now());
    ctx.waitUntil(tg(env, `Yangi izoh\n${name} (${role}):\n${body}`));
    return out(true, shown ? 'Rahmat! Fikringiz saytga qöşildi.' : 'Rahmat! Fikringiz ustoz tasdiqlagaç çiqadi.', 200, { shown });
  }
  if (f('type', 10) === 'ariza') {
    const v = [f('name', 80), f('contact', 80), f('grade', 20), f('subject', 40), f('goal', 600)];
    if (v[0].length < 2 || v[1].length < 4) return out(false, 'Ismingiz va boğlaniş uçun telefon yoki Telegramni yozing.', 422);
    if (await limited(d, env, req, 'ariza', 3, 3600)) return out(false, 'Arizangiz allaqaçon qabul qilingan. Şoşilinç bölsa, Telegramdan yozing.', 429);
    await d.run('INSERT INTO leads(name,contact,grade,subject,goal,at) VALUES(?,?,?,?,?,?)', ...v, now());
    ctx.waitUntil(tg(env, `Yangi ariza\nIsm: ${v[0]}\nAloqa: ${v[1]}\nSinf: ${v[2]}\nFan: ${v[3]}\nMaqsad: ${v[4]}`));
    return out(true, 'Arizangiz qabul qilindi. Sizga mos kurs haqida xabar beraman.');
  }
  return out(false, 'Notöğri sörov.', 400);
};

const route = async (req, env, ctx, url) => {
  if (url.hostname.startsWith('www.')) { url.hostname = url.hostname.slice(4); return Response.redirect(url, 301); }
  if (url.pathname === '/api') return api(req, env, ctx);
  if (/^\/ustoz\/?$/i.test(url.pathname)) return new Response(null, { status: 302, headers: { Location: '/admin/dars' } });
  if (url.pathname === '/admin/dars') return teacher(req, env, url);
  if (/^\/dars(\/|$)/.test(url.pathname)) return dars(req, env, url);
  if (url.pathname === '/admin') return admin(req, env, url);
  const type = { 'Content-Type': 'text/html; charset=utf-8' };
  if (/^\/kurs\/?$/i.test(url.pathname)) {
    if (url.pathname !== '/kurs') { url.pathname = '/kurs'; return Response.redirect(url, 301); }
    return new Response(kurs(await settings(await db(env))), { headers: { ...type, 'Cache-Control': 'no-cache' } });
  }
  if (url.pathname !== '/') return new Response('<!DOCTYPE html><html lang="uz"><meta charset="utf-8"><title>Sahifa topilmadi</title><p>Bunday sahifa yöq. <a href="/">Boş sahifaga ötiş</a>', { status: 404, headers: type });
  const d = await db(env);
  const [c, comments] = await Promise.all([settings(d), d.all('SELECT name,role,body,at FROM comments WHERE ok=1 ORDER BY id DESC LIMIT 60')]);
  return new Response(page(c, comments), { headers: { ...type, 'Cache-Control': 'no-cache' } });
};

export default {
  async fetch(req, env, ctx) {
    const url = new URL(req.url);
    let r;
    try { r = await route(req, env, ctx, url); } catch (e) {
      console.error(e);
      r = url.pathname === '/api' ? out(false, 'Xatolik yuz berdi. Birozdan keyin urinib köring.', 500) : new Response('Saytda vaqtinça xatolik. Birozdan keyin qayta kiring.', { status: 500, headers: { 'Content-Type': 'text/plain; charset=utf-8' } });
    }
    r = new Response(r.body, r);
    r.headers.set('X-Content-Type-Options', 'nosniff');
    r.headers.set('Referrer-Policy', 'strict-origin-when-cross-origin');
    r.headers.set('Content-Security-Policy', "default-src 'self'; style-src 'self' 'unsafe-inline'; img-src 'self' data:; frame-ancestors 'none'; base-uri 'none'; form-action 'self'");
    return r;
  },
};

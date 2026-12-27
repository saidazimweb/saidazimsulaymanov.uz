// Onlayn dars: o'quvchi kabineti (/dars) va ustoz paneli (/admin/dars).
// Ma'lumotlar alohida DARS bazasida (Yevropa Ittifoqi hududida) turadi. Telefon va to'liq familiya yig'ilmaydi.
import { h, now, time, hmac, same, limited } from './lib.js';
import { who, enter, html as adminHtml } from './admin.js';
import { parse, check, mathHtml } from './savol.js';

const LIFE = 60 * 86400;
const HEAD = { 'Content-Type': 'text/html; charset=utf-8', 'Cache-Control': 'no-store', 'X-Robots-Tag': 'noindex' };
const ABC = '23456789ABCDEFGHJKMNPQRSTUVWXYZ';
const newCode = (n = 8) => {
  let s = '';
  while (s.length < n) for (const b of crypto.getRandomValues(new Uint8Array(16))) if (b < 248 && s.length < n) s += ABC[b % 31];
  return s;
};
const show = c => c.match(/.{4}/g).join('-');
const clean = (v, n) => String(v ?? '').toUpperCase().replace(/[^0-9A-Z]/g, '').slice(0, n);
// Ustoz kaliti tasodifiy 12 belgi, shuning uchun bazada faqat izi (SHA-256) turadi va kalitni qayta ko'rsatib bo'lmaydi.
const print = async s => [...new Uint8Array(await crypto.subtle.digest('SHA-256', new TextEncoder().encode('ustoz:' + s)))].map(b => b.toString(16).padStart(2, '0')).join('');
const rich = s => mathHtml(s ?? '').replace(/\r?\n/g, '<br>');
const link = s => /^https:\/\/\S+$/.test(s) ? s : '';
const letter = i => 'ABCDEF'[i];

let ready;
const base = async env => {
  ready ??= env.DARS.batch([
    'CREATE TABLE IF NOT EXISTS groups(id INTEGER PRIMARY KEY, name TEXT NOT NULL, link TEXT DEFAULT \'\', t INTEGER DEFAULT 0)',
    'CREATE TABLE IF NOT EXISTS students(id INTEGER PRIMARY KEY, g INTEGER NOT NULL, nick TEXT NOT NULL, code TEXT UNIQUE NOT NULL, ok INTEGER DEFAULT 0, okat INTEGER, okhow TEXT, okby TEXT, seen INTEGER, demo INTEGER DEFAULT 0)',
    'CREATE TABLE IF NOT EXISTS teachers(id INTEGER PRIMARY KEY, name TEXT NOT NULL, key TEXT UNIQUE NOT NULL, ok INTEGER DEFAULT 1, seen INTEGER)',
    'CREATE TABLE IF NOT EXISTS lessons(id INTEGER PRIMARY KEY, g INTEGER NOT NULL, topic TEXT NOT NULL, at INTEGER NOT NULL, summary TEXT, hw TEXT, pdf TEXT, video TEXT, raw TEXT, test TEXT, pub INTEGER DEFAULT 0, open INTEGER DEFAULT 0)',
    'CREATE TABLE IF NOT EXISTS results(s INTEGER, l INTEGER, first INTEGER, last INTEGER, total INTEGER, tries INTEGER, answers TEXT, at INTEGER, PRIMARY KEY(s,l))',
    'CREATE TABLE IF NOT EXISTS marks(s INTEGER, l INTEGER, came INTEGER DEFAULT 0, hw INTEGER DEFAULT 0, PRIMARY KEY(s,l))',
    'CREATE TABLE IF NOT EXISTS hits(who TEXT, what TEXT, at INTEGER)',
    'CREATE INDEX IF NOT EXISTS st_g ON students(g)', 'CREATE INDEX IF NOT EXISTS ls_g ON lessons(g,at)',
  ].map(s => env.DARS.prepare(s))).catch(e => { ready = null; throw e; });
  await ready;
  const q = (sql, p) => env.DARS.prepare(sql).bind(...p);
  return {
    all: async (sql, ...p) => (await q(sql, p).all()).results, one: (sql, ...p) => q(sql, p).first(), run: (sql, ...p) => q(sql, p).run(),
    many: list => env.DARS.batch(list.map(([sql, ...p]) => q(sql, p))),
  };
};

// ---------- O'quvchi ----------
const page = (title, body, st, status = 200) => new Response(`<!DOCTYPE html>
<html lang="uz"><head><meta charset="utf-8"><title>${h(title)} | Onlayn dars</title>
<meta name="viewport" content="width=device-width,initial-scale=1"><meta name="robots" content="noindex"><meta name="theme-color" content="#0f1824">
<link rel="icon" href="/assets/favicon.png"><link rel="stylesheet" href="/assets/dars.css"></head><body>
<header><a class="brand" href="/dars"><img src="/assets/logo.png" alt="" width="34" height="37">Onlayn dars</a>${st?.demo ? '<a class="quiet" href="/admin/dars">Ustoz paneliga qaytiş</a>' : st ? `<form method="post" action="/dars/chiqish"><span>${h(st.nick)}</span><button class="quiet">Çiqiş</button></form>` : ''}</header>
<main>${body}</main><script src="/assets/dars.js"></script></body></html>`, { status, headers: HEAD });
const go = (to, cookie, age = LIFE) => new Response(null, { status: 303, headers: { Location: to, 'Cache-Control': 'no-store', ...(cookie !== undefined && { 'Set-Cookie': `dars=${cookie}; Path=/dars; HttpOnly; Secure; SameSite=Lax; Max-Age=${age}` }) } });

const login = (msg = '', status = 200, open = []) => page('Kiriş', `<section class="enter"><h1>Onlayn matematika darslari</h1><p>Jonli dars, konspekt, test va uy vazifasi bitta joyda.</p>
<form method="post" action="/dars/kirish" class="card"><h2>Men öquvçiman</h2>${msg && `<p class="msg bad" role="alert">${msg}</p>`}<label for="code">Şaxsiy kodingiz</label><input id="code" name="code" placeholder="ABCD-2345" maxlength="12" autocomplete="off" autocapitalize="characters" spellcheck="false" required><button class="go">Darslarimga kiriş</button><p class="soft">Kodni ustozingiz Telegramda yuboradi. Kod yöq bölsa yoki yöqolsa, ustozingizga yozing.</p></form>
<ul class="list ways"><li><a href="/admin/dars"><b>Men öqituvçiman</b><span>Guruh, kod va dars taxti</span></a></li>${open.map(l => `<li><a href="/dars/ochiq/${l.id}"><b>Bepul demo dars</b><span>${rich(l.topic)}, kodsiz</span></a></li>`).join('')}<li><a href="/kurs?m=DARS"><b>Hali öquvçi emasman</b><span>Kursga ariza qoldiriş</span></a></li></ul></section>
<section class="how"><h2>Platforma qanday işlaydi</h2><ol><li><b>Ustoz kod beradi.</b> Ota-ona roziligi olingaç, kod işlay boşlaydi.</li><li><b>Kod bilan kirasiz.</b> Keyingi dars vaqti va jonli dars tugmasi birinçi turadi.</li><li><b>Darsdan keyin test yeçasiz.</b> Natija va xatolar izohi darhol çiqadi.</li><li><b>Ustoz natijani köradi.</b> Keyingi dars eng köp xatodan boşlanadi.</li></ol></section>`, null, status);

const student = async (req, env, d) => {
  const m = /(?:^|;\s*)dars=(\d{1,12})\.(\d{1,12})\.([0-9a-f]{64})/.exec(req.headers.get('Cookie') ?? '');
  if (!m || +m[2] < now()) return null;
  const st = await d.one('SELECT * FROM students WHERE id=? AND ok=1', +m[1]);
  return st && same(m[3], await hmac(env.ADMIN_PASSWORD, `dars:${st.id}:${m[2]}:${st.code}`)) ? st : null;
};

const pass = async (env, st, life = LIFE) => { const until = now() + life; return `${st.id}.${until}.${await hmac(env.ADMIN_PASSWORD, `dars:${st.id}:${until}:${st.code}`)}`; };

const testForm = (qs, key, open) => `<form id="test" method="post" data-key="${key}"${open ? ' data-open' : ''}><p id="step" class="soft">${qs.length} ta savol. Bilmaganingizni böş qoldiring.</p>
${qs.map((q, i) => `<fieldset><legend><span class="soft">${i + 1}-savol</span><span class="q">${rich(q.text)}</span></legend>${q.options.length ? q.options.map((o, k) => `<label class="opt"><input type="radio" name="q${i}" value="${letter(k)}"><b>${letter(k)}</b><span>${rich(o)}</span></label>`).join('') : `<label class="num">Javobingiz<input name="q${i}" maxlength="40" autocomplete="off" placeholder="masalan, -2,5 yoki 3/4"></label>`}</fieldset>`).join('\n')}
<div class="nav"><button type="button" id="prev" class="quiet" hidden>Orqaga</button><button type="button" id="nxt" class="go" hidden>Keyingisi</button><button id="send" class="go">Testni topşiriş</button></div><p id="net" class="msg bad" role="status" hidden></p></form>`;
const answers = async (req, qs) => { const f = await req.formData(); return qs.map((_, i) => { const v = f.get('q' + i); return typeof v === 'string' ? v.trim().slice(0, 40) : ''; }); };
const repeat = (qs, ans) => { const t = [...new Set(qs.filter((q, i) => q.topic && !check(q, ans[i])).map(q => q.topic))]; return t.length ? `<p class="msg bad">Takrorlang: ${t.map(rich).join(', ')}</p>` : ''; };
const review = (qs, ans) => `<ol class="res">${qs.map((q, i) => { const ok = check(q, ans[i]); return `<li class="${ok ? '' : 'bad'}"><div class="q">${rich(q.text)}</div><p>${ok ? 'Töğri: ' : `Siz: ${ans[i] ? rich(ans[i]) : 'javob bermadingiz'}. Töğrisi: `}<b>${rich(q.answer)}${q.options.length ? ') ' + rich(q.options['ABCDEF'.indexOf(q.answer)] ?? '') : ''}</b></p>${!ok && q.note ? `<p>${rich(q.note)}</p>` : ''}</li>`; }).join('')}</ol>`;
const files = l => link(l.pdf) || link(l.video) ? `<section><h2>Materiallar</h2><ul class="list">${link(l.pdf) ? `<li><a href="${h(l.pdf)}" target="_blank" rel="noopener"><b>PDF konspekt</b><span>Bir marta yuklab, internetsiz öqiysiz</span></a></li>` : ''}${link(l.video) ? `<li><a href="${h(l.video)}" target="_blank" rel="noopener"><b>Dars yozuvi</b><span>Trafik kam ketişi uçun sifatni 360p qiling</span></a></li>` : ''}</ul></section>` : '';

// Ochiq (demo) dars: kodsiz ochiladi, javoblar hech qayerda saqlanmaydi.
const openLesson = async (req, d, id, test) => {
  const l = await d.one('SELECT l.*,g.link FROM lessons l JOIN groups g ON g.id=l.g WHERE l.id=? AND l.open=1', id);
  if (!l) return page('Topilmadi', '<h1>Bu dars hozir yopiq</h1><p><a href="/">Boş sahifa</a></p>', null, 404);
  const qs = l.test ? JSON.parse(l.test) : [], url = `/dars/ochiq/${l.id}`, back = `<p class="back"><a href="${url}">Darsga qaytiş</a></p>`;
  const join = '<section class="next"><h1>Guruhda davom etasizmi?</h1><p>Ariza qoldiring, ustoz özi yozadi.</p><p class="when"><a class="go" href="/kurs?m=DEMO">Guruhga yoziliş</a></p></section>';
  if (test && qs.length && req.method === 'POST') {
    const ans = await answers(req, qs), good = qs.filter((q, i) => check(q, ans[i])).length;
    return page('Natija', `<div id="done" data-key="ochiq-${l.id}-${qs.length}">${back}<h1>${good} / ${qs.length} ta töğri</h1>${repeat(qs, ans)}\n${review(qs, ans)}<a class="more" href="${url}/test">Qayta yeçiş</a></div>${join}`);
  }
  if (test && qs.length) return page('Test', `${back}<h1>${rich(l.topic)}</h1>${testForm(qs, `ochiq-${l.id}-${qs.length}`, true)}`);
  return page(l.topic, `<h1>${rich(l.topic)}</h1><p class="soft">Bepul demo dars, Saidazim Sulaymanov</p>${link(l.link) ? `<p><a class="go" href="${h(l.link)}" target="_blank" rel="noopener">Darsga kiriş</a></p>` : ''}
${l.summary ? `<section class="text">${rich(l.summary)}</section>` : ''}${files(l)}${qs.length ? `<section><h2>Özingizni tekşiring</h2><p>${qs.length} ta savol. Kod ham, ism ham kerak emas.</p><p><a class="go" href="${url}/test">Testni boşlaş</a></p></section>` : ''}${join}`);
};

export const dars = async (req, env, url) => {
  if ((env.ADMIN_PASSWORD ?? '').length < 8) return page('Sozlanmagan', '<h1>Platforma hali sozlanmagan</h1>', null, 503);
  const d = await base(env), path = url.pathname.replace(/\/+$/, ''), post = req.method === 'POST';
  if (post && req.headers.get('Origin') !== url.origin) return page('Xato', '<h1>Sörov rad etildi</h1>', null, 403);

  const o = /^\/dars\/ochiq\/(\d{1,9})(\/test)?$/.exec(path);
  if (o) return openLesson(req, d, +o[1], !!o[2]);

  const opens = () => d.all('SELECT id,topic FROM lessons WHERE open=1 ORDER BY id DESC LIMIT 2');
  if (post && path === '/dars/kirish') {
    if (await limited(d, env, req, 'kod', 40, 900)) return login('Urinişlar köpayib ketdi. 15 daqiqadan keyin kiring.', 429, await opens());
    const code = clean((await req.formData()).get('code'), 12);
    const st = await d.one('SELECT * FROM students WHERE code=? AND demo=0', code);
    if (!st) return login('Bunday kod topilmadi. Harflarni tekşirib, qayta yozing.', 401, await opens());
    if (!st.ok) return login('Kod töğri, lekin ustoz uni hali yoqmagan. Ustozga yozing.', 403, await opens());
    await d.run('UPDATE students SET seen=? WHERE id=?', now(), st.id);
    return go('/dars', await pass(env, st));
  }
  const st = await student(req, env, d);
  if (post && path === '/dars/chiqish') return go('/dars', '', 0);
  if (!st) return post ? login('Avval kodingizni kiriting.', 401, await opens()) : login('', 200, await opens());

  if (path === '/dars') {
    const [ls, g] = await Promise.all([
      d.all('SELECT l.id,l.topic,l.at,l.hw,l.test IS NOT NULL t,r.first,r.total,m.hw done,m.came FROM lessons l LEFT JOIN results r ON r.l=l.id AND r.s=? LEFT JOIN marks m ON m.l=l.id AND m.s=? WHERE l.g=? AND l.pub=1 ORDER BY l.at', st.id, st.id, st.g),
      d.one('SELECT * FROM groups WHERE id=?', st.g)]);
    const next = ls.find(l => l.at > now() - 7200), past = ls.filter(l => l !== next && l.at < now()).reverse(), later = ls.filter(l => l !== next && l.at >= now());
    const todo = [...past].reverse().flatMap(l => [l.t && l.first === null && [`/dars/${l.id}/test`, 'Test', l.topic], l.hw && !l.done && [`/dars/${l.id}#vazifa`, 'Uy vazifasi', l.topic]].filter(Boolean));
    const tests = ls.filter(l => l.total), got = tests.reduce((a, l) => a + l.first, 0), all = tests.reduce((a, l) => a + l.total, 0);
    return page('Darslarim', `${next ? `<section class="next"><p>Keyingi dars</p><h1>${rich(next.topic)}</h1><p class="when">${time(next.at)}</p>${link(g?.link) ? `<a class="go" href="${h(g.link)}" target="_blank" rel="noopener">Darsga kiriş</a>` : '<p>Dars havolasi keyinroq çiqadi.</p>'}<a class="more" href="/dars/${next.id}">Dars materiali</a></section>` : '<section class="next"><h1>Keyingi dars hali belgilanmagan</h1><p>Sana çiqişi bilan şu yerda körinadi.</p></section>'}
<section><h2>Bajariladigan işlar</h2>${todo.length ? `<ul class="list">${todo.map(([u, k, t]) => `<li><a href="${u}"><b>${k}</b><span>${rich(t)}</span></a></li>`).join('')}</ul>` : '<p class="msg">Hammasi bajarilgan.</p>'}</section>
${all ? `<section><h2>Natijam</h2><p>Testlarda birinçi urinişdagi töğri javoblar: <b>${got} / ${all}</b></p><div class="meter"><i style="width:${Math.round(got / all * 100)}%"></i></div></section>` : ''}
${later.length ? `<section><h2>Keyingi darslar</h2><ul class="list">${later.map(l => `<li><a href="/dars/${l.id}"><b>${rich(l.topic)}</b><span>${time(l.at)}</span></a></li>`).join('')}</ul></section>` : ''}
${past.length ? `<section><h2>Ötgan darslar</h2><ul class="list">${past.map(l => `<li><a href="/dars/${l.id}"><b>${rich(l.topic)}</b><span>${time(l.at)}${l.total ? `, test ${l.first}/${l.total}` : ''}</span></a></li>`).join('')}</ul></section>` : ''}`, st);
  }

  const m = /^\/dars\/(\d{1,9})(?:\/(test|natija|vazifa))?$/.exec(path);
  const l = m && await d.one('SELECT * FROM lessons WHERE id=? AND g=? AND pub=1', +m[1], st.g);
  if (!l) return page('Topilmadi', '<h1>Bunday dars yöq</h1><p><a href="/dars">Darslarimga qaytiş</a></p>', st, 404);
  const qs = l.test ? JSON.parse(l.test) : [], res = await d.one('SELECT * FROM results WHERE s=? AND l=?', st.id, l.id), back = `<p class="back"><a href="/dars/${l.id}">Darsga qaytiş</a></p>`;

  if (post && m[2] === 'vazifa') {
    await d.run('INSERT INTO marks(s,l,hw) VALUES(?,?,1) ON CONFLICT(s,l) DO UPDATE SET hw=1-hw', st.id, l.id);
    return go(`/dars/${l.id}#vazifa`);
  }
  if (post && m[2] === 'test' && qs.length) {
    const ans = await answers(req, qs);
    const score = qs.reduce((n, q, i) => n + check(q, ans[i]), 0);
    await d.run('INSERT INTO results(s,l,first,last,total,tries,answers,at) VALUES(?,?,?,?,?,1,?,?) ON CONFLICT(s,l) DO UPDATE SET last=excluded.last,total=excluded.total,tries=tries+1,answers=excluded.answers,at=excluded.at', st.id, l.id, score, score, qs.length, JSON.stringify(ans), now());
    return go(`/dars/${l.id}/natija`);
  }
  if (post) return page('Xato', '<h1>Notöğri sörov</h1>', st, 405);

  if (m[2] === 'test' && qs.length) return page('Test', `${back}<h1>${rich(l.topic)}</h1>${testForm(qs, `${st.id}-${l.id}-${qs.length}`)}`, st);

  if (m[2] === 'natija') {
    if (!res || !qs.length) return go(`/dars/${l.id}`);
    const ans = JSON.parse(res.answers), good = qs.filter((q, i) => check(q, ans[i])).length;
    return page('Natija', `<div id="done" data-key="${st.id}-${l.id}-${qs.length}">${back}<h1>${good} / ${qs.length} ta töğri</h1>${res.tries > 1 ? `<p class="soft">Birinçi urinişda: ${res.first}. Ustoz birinçi natijani ham köradi.</p>` : ''}${repeat(qs, ans)}
${review(qs, ans)}<a class="go" href="/dars/${l.id}/test">Qayta yeçiş</a></div>`, st);
  }
  if (m[2]) return go(`/dars/${l.id}`);
  const mk = await d.one('SELECT hw FROM marks WHERE s=? AND l=?', st.id, l.id);
  return page(l.topic, `<p class="back"><a href="/dars">Darslarim</a></p><h1>${rich(l.topic)}</h1><p class="soft">${time(l.at)}</p>
${l.summary ? `<section class="text">${rich(l.summary)}</section>` : '<p>Konspekt darsdan keyin çiqadi.</p>'}
${files(l)}
${qs.length ? `<section><h2>Test</h2><p>${res ? `Birinçi natija: <b>${res.first} / ${res.total}</b>` : `${qs.length} ta savol. Natijasi darhol çiqadi.`}</p><p class="row"><a class="go" href="/dars/${l.id}/test">${res ? 'Qayta yeçiş' : 'Testni boşlaş'}</a>${res ? `<a class="more" href="/dars/${l.id}/natija">Xatolarim</a>` : ''}</p></section>` : ''}
${l.hw ? `<section id="vazifa"><h2>Uy vazifasi</h2><div class="text">${rich(l.hw)}</div><p class="soft">Yeçim rasmini Telegram orqali ustozga yuboring, keyin şu yerda belgilang.</p><form method="post" action="/dars/${l.id}/vazifa"><button class="${mk?.hw ? 'quiet' : 'go'}">${mk?.hw ? 'Bajarilgan. Bekor qiliş' : 'Bajardim'}</button></form></section>` : ''}`, st);
};

// ---------- Ustoz ----------
const local = at => new Date((at + 18000) * 1000).toISOString().slice(0, 16);
const csv = v => { let s = String(v ?? ''); if (/^[=+\-@\t\r]/.test(s)) s = "'" + s; return /[";\n\r]/.test(s) ? '"' + s.replace(/"/g, '""') + '"' : s; };
const NAMUNA = `1) Hisoblang: -3^2
A) 9  B) -9  C) 6  D) -6
Javob: B
Izoh: Qavs yöq, avval daraja bajariladi.
Mavzu: Daraja

2) Hisoblang: {8}/{{4}/{2}}
Javob: 4
Mavzu: Köp qavatli kasr`;

// Kim kirgan: sayt egasi (admin paroli) yoki ustoz (shaxsiy kaliti). Ustoz faqat o'z guruhlarini ko'radi.
const ident = async (req, env, d) => {
  const w = await who(req, env);
  if (w.inside) return { owner: true, id: 0, name: 'Boş ustoz', csrf: w.csrf };
  const m = /(?:^|;\s*)ustoz=(\d{1,12})\.(\d{1,12})\.([0-9a-f]{64})/.exec(req.headers.get('Cookie') ?? '');
  if (!m || +m[2] < now()) return null;
  const t = await d.one('SELECT * FROM teachers WHERE id=? AND ok=1', +m[1]);
  if (!t || !same(m[3], await hmac(env.ADMIN_PASSWORD, `ustoz:${t.id}:${m[2]}:${t.key}`))) return null;
  return { owner: false, id: t.id, name: t.name, csrf: await hmac(env.ADMIN_PASSWORD, `ustoz-csrf:${t.id}:${m[2]}:${t.key}`) };
};
const cookie = (v, age) => `ustoz=${v}; Path=/admin; HttpOnly; Secure; SameSite=Strict; Max-Age=${age}`;
const HOW = { qogoz: 'qoğozda imzo', telegram: 'Telegramda yozma', katta: '18 yoşdan katta, özi rozi' };
const invite = (url, st) => `Salom, ${st.nick}!\nOnlayn matematika darslariga kiriş:\n\n1. Şu sahifani oçing: ${url.origin}/dars\n2. Şaxsiy kodingizni yozing: ${show(st.code)}\n\nKod faqat sizniki, heç kimga bermang. Yöqotsangiz, menga yozing.`;

const door = async (req, env, url, d) => {
  let err = '';
  if (req.method === 'POST') {
    if (req.headers.get('Origin') !== url.origin) return adminHtml('<main class="box"><p>Sörov rad etildi.</p></main>', 403);
    const v = String((await req.formData()).get('pass') ?? '').trim().slice(0, 200);
    if (await limited(d, env, req, 'ustoz', 10, 900)) err = 'Urinişlar köpayib ketdi. 15 daqiqadan keyin qayta kiring.';
    else {
      const home = c => new Response(null, { status: 303, headers: { Location: '/admin/dars', 'Set-Cookie': c } });
      const own = await enter(env, v);
      if (own) return home(own);
      const t = await d.one('SELECT * FROM teachers WHERE key=?', await print(clean(v, 12)));
      if (t?.ok) {
        const until = now() + LIFE;
        await d.run('UPDATE teachers SET seen=? WHERE id=?', now(), t.id);
        return home(cookie(`${t.id}.${until}.${await hmac(env.ADMIN_PASSWORD, `ustoz:${t.id}:${until}:${t.key}`)}`, LIFE));
      }
      err = t ? 'Bu kalit töxtatilgan. Boş ustozga yozing.' : 'Kalit topilmadi. Harflarni tekşirib, qayta yozing.';
    }
  }
  return adminHtml(`<main class="box"><p><a href="/dars">Onlayn dars</a></p><h1>Öqituvçi kirişi</h1>${err ? `<p class="msg bad">${err}</p>` : ''}<form method="post"><label for="pass">Ustoz kaliti</label><small>12 belgi, masalan ABCD-2345-EFGH. Boş ustoz admin parolini yozadi.</small><input id="pass" type="password" name="pass" required autocomplete="current-password"><p><button>Kiriş</button></p></form><p><small>Kalitni boş ustoz beradi. Yöqotsangiz, u yangisini yaratadi.</small></p><p><a href="/assets/dars/qollanma.pdf" target="_blank">Foydalaniş qöllanmasi (PDF)</a></p></main>`, err ? 401 : 200);
};

export const teacher = async (req, env, url) => {
  if ((env.ADMIN_PASSWORD ?? '').length < 8) return new Response(null, { status: 303, headers: { Location: '/admin' } });
  const d = await base(env), me = await ident(req, env, d);
  if (!me) return door(req, env, url, d);
  const { csrf } = me, to = (q, ok = '&ok=1') => new Response(null, { status: 303, headers: { Location: '/admin/dars?' + q + ok } });
  const mine = async id => id ? me.owner ? d.one('SELECT * FROM groups WHERE id=?', id) : d.one('SELECT * FROM groups WHERE id=? AND t=?', id, me.id) : null;
  const num = k => { const n = parseInt(url.searchParams.get(k) ?? '', 10); return n > 0 ? n : 0; };
  let fresh = null;
  let err = '', form;
  const p = (k, max = 200) => { const v = form?.get(k); return typeof v === 'string' ? v.trim().slice(0, max) : ''; };

  if (req.method === 'POST') {
    form = await req.formData();
    if (req.headers.get('Origin') !== url.origin || !same(p('csrf'), csrf)) return adminHtml('<main class="box"><p>Sahifa eskirgan. Orqaga qaytib, uni yangilang.</p></main>', 403);
    const id = parseInt(p('id'), 10) || 0, act = p('do');
    if (act === 'out') return new Response(null, { status: 303, headers: [['Location', '/dars'], ['Set-Cookie', cookie('', 0)], ['Set-Cookie', 'admin=; Path=/admin; HttpOnly; Secure; SameSite=Strict; Max-Age=0']] });
    // Huquq: yozuv qaysi guruhga tegishli ekani so'rovdan emas, bazadan olinadi.
    const row = /^s-(ok|code|del)$/.test(act) ? await d.one('SELECT g FROM students WHERE id=?', id) : /^(l-del|came)$/.test(act) || (act === 'l-save' && id) ? await d.one('SELECT g FROM lessons WHERE id=?', id) : null;
    const g = row?.g ?? (/^g-/.test(act) ? id : parseInt(p('g'), 10) || 0), own = await mine(g), fine = act === 'g-save' && !id ? true : /^u-/.test(act) ? me.owner : !!own && (!id || /^g-/.test(act) || !!row);
    if (!fine) return adminHtml('<main class="box"><h1>Ruxsat yöq</h1><p>Bu guruh sizga biriktirilmagan.</p><p><a href="/admin/dars">Guruhlarim</a></p></main>', 403);
    if (act === 'u-add' || act === 'u-key') {
      const name = p('name', 60), key = newCode(12);
      if (act === 'u-add' && !name) err = 'Ustoz ismini yozing.';
      else {
        if (act === 'u-add') await d.run('INSERT INTO teachers(name,key) VALUES(?,?)', name, await print(key));
        else await d.run('UPDATE teachers SET key=? WHERE id=?', await print(key), id);
        fresh = { name: act === 'u-add' ? name : (await d.one('SELECT name FROM teachers WHERE id=?', id))?.name, key };
      }
    } else if (act === 'u-ok') { await d.run('UPDATE teachers SET ok=1-ok WHERE id=?', id); return to('ustozlar');
    } else if (act === 'u-del') { await d.many([['UPDATE groups SET t=0 WHERE t=?', id], ['DELETE FROM teachers WHERE id=?', id]]); return to('ustozlar');
    } else if (act === 'g-koz') {
      let st = await d.one('SELECT * FROM students WHERE g=? AND demo=1', id);
      if (!st) { await d.run('INSERT INTO students(g,nick,code,ok,demo) VALUES(?,?,?,1,1)', id, 'Sinov öquvçi', newCode()); st = await d.one('SELECT * FROM students WHERE g=? AND demo=1', id); }
      return go('/dars', await pass(env, st, 3600), 3600);
    } else if (act === 'g-save') {
      const name = p('name', 60), ln = p('link', 300);
      if (!name) err = 'Guruh nomini yozing.';
      else if (ln && !link(ln)) err = 'Telegram havolasi https:// bilan boşlanişi kerak.';
      else if (id) { const t = me.owner && form.has('t') ? parseInt(p('t'), 10) || 0 : own.t; await d.run('UPDATE groups SET name=?,link=?,t=? WHERE id=?', name, ln, t, id); return to('g=' + id); }
      else { const r = await d.run('INSERT INTO groups(name,link,t) VALUES(?,?,?)', name, ln, me.id); return to('g=' + r.meta.last_row_id); }
    } else if (act === 'g-del') {
      await d.many([['DELETE FROM results WHERE s IN (SELECT id FROM students WHERE g=?)', id], ['DELETE FROM marks WHERE s IN (SELECT id FROM students WHERE g=?)', id], ['DELETE FROM students WHERE g=?', id], ['DELETE FROM lessons WHERE g=?', id], ['DELETE FROM groups WHERE id=?', id]]);
      return to('');
    } else if (act === 's-add') {
      const names = p('names', 3000).split('\n').map(x => x.trim().slice(0, 40)).filter(Boolean).slice(0, 40);
      if (!names.length) err = 'Kamida bitta ism yozing.';
      else { await d.many(names.map(n => ['INSERT INTO students(g,nick,code) VALUES(?,?,?)', g, n, newCode()])); return to('g=' + g); }
    } else if (/^s-(ok|code|del)$/.test(act)) {
      if (act === 's-ok') { const how = Object.hasOwn(HOW, p('how')) ? p('how') : ''; if (how) await d.run('UPDATE students SET ok=1,okat=?,okhow=?,okby=? WHERE id=?', now(), how, me.name, id); else await d.run('UPDATE students SET ok=0 WHERE id=?', id); }
      else if (act === 's-code') await d.run('UPDATE students SET code=? WHERE id=?', newCode(), id);
      else await d.many([['DELETE FROM results WHERE s=?', id], ['DELETE FROM marks WHERE s=?', id], ['DELETE FROM students WHERE id=?', id]]);
      return to('g=' + g);
    } else if (act === 'l-save') {
      const at = Math.floor(Date.parse(p('at', 16) + ':00+05:00') / 1000), raw = p('raw', 40000), t = raw ? parse(raw) : { questions: [], errors: [] };
      const bad = [['pdf', 'PDF'], ['video', 'Video']].find(([k]) => p(k, 400) && !link(p(k, 400)));
      if (!p('topic', 120)) err = 'Mavzuni yozing.';
      else if (!at) err = 'Dars sanasi va vaqtini tanlang.';
      else if (bad) err = `${bad[1]} havolasi https:// bilan boşlanişi kerak.`;
      else if (t.errors.length || (raw && !t.questions.length)) err = 'Testda xato bor: ' + (t.errors.map(e => `${e.n ? e.n + '-savol: ' : ''}${e.message}`).slice(0, 6).join(' ') || 'savollar topilmadi.');
      else if (t.questions.length > 60) err = 'Bitta testda köpi bilan 60 ta savol böladi.';
      else {
        const v = [p('topic', 120), at, p('summary', 20000), p('hw', 5000), p('pdf', 400), p('video', 400), raw, t.questions.length ? JSON.stringify(t.questions) : null, p('pub') ? 1 : 0, p('open') ? 1 : 0];
        if (id) { await d.run('UPDATE lessons SET topic=?,at=?,summary=?,hw=?,pdf=?,video=?,raw=?,test=?,pub=?,open=? WHERE id=? AND g=?', ...v, id, g); return to('l=' + id); }
        const r = await d.run('INSERT INTO lessons(topic,at,summary,hw,pdf,video,raw,test,pub,open,g) VALUES(?,?,?,?,?,?,?,?,?,?,?)', ...v, g);
        return to('l=' + r.meta.last_row_id);
      }
    } else if (act === 'l-del') {
      await d.many([['DELETE FROM results WHERE l=?', id], ['DELETE FROM marks WHERE l=?', id], ['DELETE FROM lessons WHERE id=?', id]]);
      return to('g=' + g);
    } else if (act === 'came') {
      const on = new Set(form.getAll('s').map(Number)), ss = await d.all('SELECT id FROM students WHERE g=? AND demo=0', g);
      if (ss.length) await d.many(ss.map(s => ['INSERT INTO marks(s,l,came) VALUES(?,?,?) ON CONFLICT(s,l) DO UPDATE SET came=excluded.came', s.id, id, on.has(s.id) ? 1 : 0]));
      return to('l=' + id);
    }
  }

  const hid = (act, x = {}) => Object.entries({ csrf, do: act, ...x }).map(([k, v]) => `<input type="hidden" name="${k}" value="${h(v)}">`).join('');
  const btn = (act, x, label, ask, at = '') => `<form method="post"${at ? ` action="/admin/dars${at}"` : ''}${ask ? ` data-ask="${ask}"` : ''}>${hid(act, x)}<button${ask ? ' class="del"' : ''}>${label}</button></form>`;
  const msg = err ? `<p class="msg bad">${h(err)}</p>` : url.searchParams.has('ok') ? '<p class="msg">Saqlandi.</p>' : '';
  const out = body => adminHtml(`<header><div><a${url.searchParams.has('ustozlar') ? '' : ' class="on"'} href="/admin/dars">Guruhlar</a>${me.owner ? `<a${url.searchParams.has('ustozlar') ? ' class="on"' : ''} href="/admin/dars?ustozlar">Ustozlar</a><a href="/admin">Arizalar va sayt</a>` : ''}<a href="/assets/dars/qollanma.pdf" target="_blank">Qöllanma</a>${btn('out', {}, 'Çiqiş')}</div></header><main class="dars">${msg}${body}</main>`, err ? 422 : 200);
  const area = (k, label, v, rows, note = '') => `<label for="${k}">${label}</label>${note}<textarea id="${k}" name="${k}" rows="${rows}">\n${h(v)}</textarea>`;
  const field = (k, label, v, more = '') => `<label for="${k}">${label}</label><input id="${k}" name="${k}" value="${h(v)}" ${more}>`;

  const lid = num('l') || (form && p('do') === 'l-save' ? parseInt(p('id'), 10) || 0 : 0), saved = lid ? await d.one('SELECT * FROM lessons WHERE id=?', lid) : null;
  const gid = saved?.g || num('g') || (form ? parseInt(p('g'), 10) || (p('do') === 'g-save' ? parseInt(p('id'), 10) || 0 : 0) : 0);
  const g = await mine(gid);

  if (me.owner && url.searchParams.has('ustozlar')) {
    const ts = await d.all('SELECT t.*,(SELECT COUNT(*) FROM groups g WHERE g.t=t.id) n FROM teachers t ORDER BY t.name');
    const text = fresh && `Salom, ${fresh.name}!\nOnlayn dars platformasiga öqituvçi sifatida kiriş:\n\n1. Oçing: ${url.origin}/ustoz\n2. Ustoz kaliti: ${show(fresh.key)}\n\nQöllanma: ${url.origin}/assets/dars/qollanma.pdf\nKalitni heç kimga bermang.`;
    return out(`<h1>Ustozlar</h1>${fresh ? `<article class="new"><h2>${h(fresh.name)} uçun kalit tayyor</h2><p><code>${show(fresh.key)}</code></p><p>Kalit faqat hozir körinadi. Xabarni nusxalab, ustozga yuboring.</p><div class="act"><button data-copy="${h(text)}">Xabarni nusxalaş</button></div></article>` : ''}
<article><h2>Yangi ustoz</h2><form method="post" action="/admin/dars?ustozlar">${hid('u-add')}${field('name', 'Ismi', err ? p('name', 60) : '', 'maxlength="60" placeholder="Dilnoza opa"')}<p><small>Ustoz faqat özi oçgan yoki siz biriktirgan guruhlarni köradi. Boşqa guruhlar, arizalar va sayt sozlamalari unga körinmaydi.</small></p><p><button>Qöşiş va kalit yaratiş</button></p></form></article>
${ts.map(t => `<article class="${t.ok ? '' : 'off'}"><b>${h(t.name)}</b> <small>${t.n} guruh, ${t.ok ? t.seen ? 'oxirgi kiriş ' + time(t.seen) : 'hali kirmagan' : 'töxtatilgan'}</small><div class="act">${btn('u-key', { id: t.id }, 'Yangi kalit', 'Eski kalit işlamay qoladi. Davom etasizmi?', '?ustozlar')}${btn('u-ok', { id: t.id }, t.ok ? 'Töxtatiş' : 'Qayta yoqiş')}${btn('u-del', { id: t.id }, 'Öçiriş', 'Ustoz öçiriladi, guruhlari sizga ötadi. Davom etasizmi?')}</div></article>`).join('')}`);
  }
  if (!g) {
    const gs = await d.all(`SELECT g.*,t.name tn,(SELECT COUNT(*) FROM students s WHERE s.g=g.id AND s.demo=0) n FROM groups g LEFT JOIN teachers t ON t.id=g.t ${me.owner ? '' : 'WHERE g.t=?'} ORDER BY g.id DESC`, ...me.owner ? [] : [me.id]);
    return out(`<h1>${me.owner ? 'Guruhlar' : 'Salom, ' + h(me.name)}</h1>${gs.length ? '' : '<article><p>Hali guruh yöq. Quyida birinçi guruhni oçing: nom yozsangiz kifoya, qolganini keyingi sahifa bosqiçma-bosqiç körsatadi.</p></article>'}${gs.map(x => `<article><a href="/admin/dars?g=${x.id}"><b>${h(x.name)}</b></a> <small>${x.n} öquvçi${me.owner && x.tn ? ', ' + h(x.tn) : ''}</small></article>`).join('')}<article><h2>Yangi guruh</h2><form method="post">${hid('g-save')}${field('name', 'Nomi', p('name'), 'maxlength="60" placeholder="Algebra, 1-guruh"')}${field('link', 'Telegram dars havolasi', p('link', 300), 'placeholder="https://t.me/..."')}<p><button>Yaratiş</button></p></form></article>`);
  }
  const ss = await d.all('SELECT * FROM students WHERE g=? AND demo=0 ORDER BY nick', gid);

  if (saved || url.searchParams.has('yangi') || (err && p('do') === 'l-save')) {

    const f = err ? { topic: p('topic'), at: 0, atv: p('at', 16), summary: p('summary', 20000), hw: p('hw', 5000), pdf: p('pdf', 400), video: p('video', 400), raw: p('raw', 40000), pub: p('pub') ? 1 : 0, open: p('open') ? 1 : 0 } : saved ?? { topic: '', summary: '', hw: '', pdf: '', video: '', raw: '', pub: 0 };
    const qs = saved?.test ? JSON.parse(saved.test) : [];
    const [rs, mk] = saved ? await Promise.all([d.all('SELECT r.* FROM results r JOIN students s ON s.id=r.s WHERE r.l=? AND s.demo=0', lid), d.all('SELECT * FROM marks WHERE l=?', lid)]) : [[], []];
    const R = new Map(rs.map(r => [r.s, r])), M = new Map(mk.map(r => [r.s, r]));
    const parsed = rs.map(r => JSON.parse(r.answers)), miss = qs.map((q, i) => [i, parsed.filter(a => !check(q, a[i])).length]).filter(x => x[1]).sort((a, b) => b[1] - a[1]).slice(0, 3);
    return out(`<p><a href="/admin/dars?g=${gid}">${h(g.name)}</a></p><h1>${saved ? h(saved.topic) : 'Yangi dars'}</h1>
${saved ? `<article><h2>Davomat va natija</h2>${ss.length ? `<form method="post">${hid('came', { id: lid })}<div class="wide"><table><tr><th>Keldi</th><th>Öquvçi</th><th>1-uriniş</th><th>Oxirgi</th><th>Vazifa</th></tr>${ss.map(s => { const r = R.get(s.id), m = M.get(s.id); return `<tr><td><input type="checkbox" name="s" value="${s.id}" aria-label="${h(s.nick)} keldi"${m?.came ? ' checked' : ''}></td><td>${h(s.nick)}</td><td>${r ? `${r.first}/${r.total}` : 'yeçmagan'}</td><td>${r && r.tries > 1 ? `${r.last}/${r.total}` : ''}</td><td>${m?.hw ? 'bajardi' : ''}</td></tr>`; }).join('')}</table></div><p><button>Davomatni saqlaş</button></p></form>` : '<p>Bu guruhda hali öquvçi yöq.</p>'}
${miss.length ? `<h2>Eng köp xato qilingan savollar</h2><ol>${miss.map(([i, n]) => `<li>${rich(qs[i].text)} <small>${n} kişi xato qildi</small></li>`).join('')}</ol>` : ''}</article>` : ''}
<article><h2>${saved ? 'Darsni tahrirlaş' : 'Dars ma’lumotlari'}</h2><form method="post" action="/admin/dars?${saved ? 'l=' + lid : 'g=' + gid + '&yangi'}">${hid('l-save', { g: gid, id: saved ? lid : 0 })}
${field('topic', 'Mavzu', f.topic, 'maxlength="120" required')}${field('at', 'Sana va vaqt (Toşkent)', err ? f.atv : f.at ? local(f.at) : '', 'type="datetime-local" required')}
${area('summary', 'Konspekt', f.summary, 8, '<small>Daraja: x^2, kasr: {3}/{4}, ildiz: sqrt(16)</small>')}${area('hw', 'Uy vazifasi', f.hw, 3)}
${field('pdf', 'PDF havolasi', f.pdf, 'placeholder="https://"')}${field('video', 'YouTube yozuvi havolasi', f.video, 'placeholder="https://"')}
${area('raw', 'Test savollari', f.raw, 14, `<details><summary>Namuna</summary><pre>${h(NAMUNA)}</pre></details>`)}
<label class="tick"><input type="checkbox" name="pub" value="1"${f.pub ? ' checked' : ''}>Öquvçilarga körinsin</label><label class="tick"><input type="checkbox" name="open" value="1"${f.open ? ' checked' : ''}>Oçiq dars: kodsiz, havola orqali hamma köradi</label>${saved?.open ? `<p>Havola: <a href="/dars/ochiq/${lid}" target="_blank">${url.host}/dars/ochiq/${lid}</a></p>` : ''}<p><button>Saqlaş</button></p></form></article>
${qs.length ? `<article><h2>Test körinişi (${qs.length} ta savol)</h2><ol class="prev">${qs.map(q => `<li>${rich(q.text)}${q.options.length ? '<br>' + q.options.map((o, i) => `<span${letter(i) === q.answer ? ' class="yes"' : ''}>${letter(i)}) ${rich(o)}</span>`).join(' ') : ''}<br><small>Javob: ${rich(q.answer)}</small></li>`).join('')}</ol></article>` : ''}
${saved ? btn('l-del', { id: lid, g: gid }, 'Darsni öçiriş', 'Dars, natijalar va davomat öçirilsinmi? Qaytarib bölmaydi.') : ''}`);
  }

  const ls = await d.all('SELECT id,topic,at,pub,test IS NOT NULL t FROM lessons WHERE g=? ORDER BY at DESC', gid);
  const [rs, mk] = await Promise.all([d.all('SELECT r.* FROM results r JOIN students s ON s.id=r.s WHERE s.g=? AND s.demo=0', gid), d.all('SELECT m.* FROM marks m JOIN students s ON s.id=m.s WHERE s.g=?', gid)]);
  const R = new Map(rs.map(r => [r.s + '-' + r.l, r])), M = new Map(mk.map(r => [r.s + '-' + r.l, r])), old = [...ls].reverse();
  if (url.searchParams.has('csv')) {
    const rows = [['Öquvçi', ...old.flatMap(l => [`${local(l.at).slice(0, 10)} ${l.topic}: keldi`, 'test', 'vazifa'])], ...ss.map(s => [s.nick, ...old.flatMap(l => { const r = R.get(s.id + '-' + l.id), m = M.get(s.id + '-' + l.id); return [m ? (m.came ? 'ha' : 'yöq') : '', r ? `${r.total} dan ${r.first}` : '', m?.hw ? 'ha' : '']; })])];
    return new Response('\ufeff' + rows.map(r => r.map(csv).join(';')).join('\r\n'), { headers: { 'Content-Type': 'text/csv; charset=utf-8', 'Content-Disposition': `attachment; filename="guruh-${gid}.csv"`, 'Cache-Control': 'no-store' } });
  }
  const last = ls.find(l => l.t && l.pub && l.at < now()), lazy = last ? ss.filter(s => s.ok && !R.has(s.id + '-' + last.id)) : [];
  if (url.searchParams.has('kartochka')) return adminHtml(`<main class="cards"><p class="noprint"><a href="/admin/dars?g=${gid}">${h(g.name)}</a></p><p class="noprint">Faqat roziligi bor öquvçilar çiqadi. Çop etiş: Ctrl + P. Qirqib, har kimga öz kartoçkasini bering.</p><div>${ss.filter(s => s.ok).map(s => `<section><img src="/assets/dars/qr.svg" alt="" width="104" height="104"><p><b>${h(s.nick)}</b><br><small>${h(g.name)}</small></p><p>${url.host}/dars</p><code>${show(s.code)}</code></section>`).join('') || '<p>Hali birorta rozilik belgilanmagan.</p>'}</div></main>`);
  const yes = ss.filter(s => s.ok), steps = [['Telegram dars havolasini qöying', !!link(g.link), '#soz'], ['Öquvçilar ismini yozing', ss.length > 0, '#oquvchi'], ['Rozilikni belgilang, kod yonadi', ss.length > 0 && yes.length === ss.length, '#oquvchi'], ['Kodni yuboring, hamma bir marta kirsin', yes.length > 0 && yes.every(s => s.seen), '#oquvchi'], ['Birinçi darsni joylang', ls.some(l => l.pub), '?g=' + gid + '&yangi']], left = steps.filter(x => !x[1]).length;
  const ts = me.owner ? await d.all('SELECT id,name FROM teachers ORDER BY name') : [];
  return out(`<p><a href="/admin/dars">Guruhlar</a></p><h1>${h(g.name)}</h1>
${left ? `<article class="new"><h2>Guruhni işga tuşiriş</h2><ol class="steps">${steps.map(([t, ok, u]) => `<li class="${ok ? 'done' : ''}">${ok ? t : `<a href="${u[0] === '?' ? '/admin/dars' : ''}${u}">${t}</a>`}</li>`).join('')}</ol></article>` : ''}
<div class="act top">${btn('g-koz', { id: gid }, 'Öquvçi közi bilan köriş')}<a class="b alt" href="/admin/dars?g=${gid}&kartochka">Kod kartoçkalari</a><a class="b alt" href="/admin/dars?g=${gid}&csv">Excel jadvali</a></div>
${last ? `<article><h2>Oxirgi test: ${h(last.topic)}</h2><p>${lazy.length ? `Hali yeçmagan: ${lazy.map(s => h(s.nick)).join(', ')}` : 'Hamma yeçgan.'}</p></article>` : ''}
<article><h2>Darslar</h2><ul>${ls.map(l => `<li><a href="/admin/dars?l=${l.id}">${h(l.topic)}</a> <small>${time(l.at)}${l.pub ? '' : ', yaşirin'}</small></li>`).join('') || '<li>Hali dars yöq.</li>'}</ul><p><a class="b" href="/admin/dars?g=${gid}&yangi">Yangi dars</a></p></article>
<article id="oquvchi"><h2>Öquvçilar (${ss.length})</h2><p><small>Kod rozilik belgilangaç işlaydi. 18 yoşga tölmaganlar uçun ota-onaning yozma roziligi kerak.</small></p>
${ss.map(s => { const n = old.filter(l => M.has(s.id + '-' + l.id)), c = n.filter(l => M.get(s.id + '-' + l.id).came).length, r = rs.filter(r => r.s === s.id); return `<div class="st"><div><b>${h(s.nick)}</b> <code class="${s.ok ? '' : 'dim'}">${show(s.code)}</code><br><small>${s.ok ? `Rozilik: ${HOW[s.okhow] ?? 'belgilangan'}${s.okat ? ', ' + time(s.okat).slice(0, 10) : ''}. ${s.seen ? 'Oxirgi kiriş ' + time(s.seen) : 'Hali kirmagan'}` : 'Rozilik yöq, kod öçiq'}${n.length ? `, davomat ${c}/${n.length}` : ''}${r.length ? `, testlar ${r.reduce((a, x) => a + x.first, 0)}/${r.reduce((a, x) => a + x.total, 0)}` : ''}</small></div>
${s.ok ? `<div class="act"><button data-copy="${h(invite(url, s))}">Xabarni nusxalaş</button><details><summary>Boşqa amallar</summary><div class="act">${btn('s-code', { id: s.id }, 'Yangi kod', 'Eski kod işlamay qoladi. Davom etasizmi?')}${btn('s-ok', { id: s.id }, 'Kodni töxtatiş')}${btn('s-del', { id: s.id }, 'Öçiriş', 'Öquvçi va barça natijalari öçirilsinmi?')}</div></details></div>` : `<div class="act"><form method="post" class="ok">${hid('s-ok', { id: s.id })}<select name="how" aria-label="Rozilik qanday olindi">${Object.entries(HOW).map(([k, v]) => `<option value="${k}">${v}</option>`).join('')}</select><button>Rozilik olindi</button></form>${btn('s-del', { id: s.id }, 'Öçiriş', 'Öquvçi öçirilsinmi?')}</div>`}</div>`; }).join('')}
<form method="post">${hid('s-add', { g: gid })}${area('names', 'Öquvçi qöşiş', '', 4, '<small>Har qatorda bittadan: ism va familiyaning birinçi harfi. Telefon yozmang.</small>')}<p><button>Qöşiş va kod yaratiş</button></p></form></article>
<article id="soz"><h2>Guruh sozlamalari</h2><form method="post">${hid('g-save', { id: gid })}${field('name', 'Nomi', g.name, 'maxlength="60"')}${field('link', 'Telegram dars havolasi', g.link, 'placeholder="https://t.me/..."')}${ts.length ? `<label for="t">Guruh ustozi</label><select id="t" name="t"><option value="0">Men (boş ustoz)</option>${ts.map(t => `<option value="${t.id}"${t.id === g.t ? ' selected' : ''}>${h(t.name)}</option>`).join('')}</select>` : ''}<p><button>Saqlaş</button></p></form>${btn('g-del', { id: gid }, 'Guruhni öçiriş', 'Guruh, öquvçilar va barça natijalar öçirilsinmi? Qaytarib bölmaydi.')}</article>`);
};

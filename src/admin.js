import { FIELDS, h, uz, time, now, db, settings, put, hmac, same, limited } from './lib.js';

const CSS = `
@font-face{font-family:Geologica;src:url(/assets/fonts/geologica-latin-ext-wght-normal.woff2);font-weight:100 900;unicode-range:U+0100-02BA}
@font-face{font-family:Geologica;src:url(/assets/fonts/geologica-latin-wght-normal.woff2);font-weight:100 900;unicode-range:U+0000-00FF,U+2000-206F}
*{box-sizing:border-box}body{margin:0;background:#eef2f6;color:#101a28;font:16px/1.55 Geologica,sans-serif}
header{background:#0f1824;color:#fff}header div,main{max-width:900px;margin:auto;padding:14px 18px}header div{display:flex;flex-wrap:wrap;gap:6px 22px;align-items:center}
header a{color:#c6d2df;padding:10px 0;text-decoration:none}header a.on{color:#fff;font-weight:600;border-bottom:3px solid #ff6b4a}header form{margin-left:auto}
h1{font-size:28px;margin:18px 0}article{background:#fff;border-radius:8px;padding:18px;margin-bottom:12px}article.off{opacity:.65}
article p{margin:6px 0;overflow-wrap:anywhere;white-space:pre-line}.act{display:flex;flex-wrap:wrap;gap:8px;margin-top:12px}
small{color:#53647a;font-size:14px}label{display:block;font-weight:600;margin:16px 0 6px}
input,textarea,select{width:100%;padding:12px;border:1px solid #8697ab;border-radius:6px;font:inherit}
button{min-height:44px;padding:0 18px;border:0;border-radius:6px;background:#0f1824;color:#fff;font:600 15px Geologica,sans-serif;cursor:pointer}button.del{background:#fff;color:#b02a0c;border:1px solid #b02a0c}
.msg{padding:12px 16px;border-radius:6px;background:#d5eedd}.bad{background:#ffdcd3}.box{max-width:420px;margin:8vh auto}
h2{font-size:19px;margin:0 0 10px}.wide{overflow-x:auto}table{border-collapse:collapse;width:100%}td,th{text-align:left;padding:8px 10px 8px 0;border-bottom:1px solid #dbe2ea}
input[type=checkbox]{width:22px;height:22px;margin:0;vertical-align:middle}.tick{display:flex;gap:10px;align-items:center}.st{padding:12px 0;border-bottom:1px solid #dbe2ea}code{font:600 17px ui-monospace,monospace;background:#eef2f6;padding:3px 8px;border-radius:4px;user-select:all}
.b{display:inline-flex;align-items:center;min-height:44px;padding:0 18px;border-radius:6px;background:#0f1824;color:#fff;text-decoration:none;font-weight:600}pre{white-space:pre-wrap;background:#eef2f6;padding:12px;border-radius:6px}.prev li{margin-bottom:14px}.prev span{margin-right:12px}.yes{font-weight:700;color:#1d6b38}
.fr{display:inline-grid;justify-items:center;vertical-align:middle;line-height:1.15;margin:0 3px!important}.fr>*{margin:0!important}.fr>*+*{border-top:2px solid;padding:0 4px;justify-self:stretch;text-align:center}.rt::before{content:'√';margin-left:-.02em}.rt{margin:0!important}
.new{box-shadow:inset 0 0 0 2px #2b3fc4}.steps{margin:0;padding-left:22px}.steps li{padding:5px 0}.steps .done{color:#53647a;text-decoration:line-through}.top{margin:0 0 12px}.b.alt{background:#fff;color:#101a28;border:1px solid #8697ab}.dim{opacity:.4;text-decoration:line-through}
.ok{display:flex;flex-wrap:wrap;gap:8px}.ok select{width:auto;min-height:44px}details>summary{min-height:44px;display:flex;align-items:center;cursor:pointer;color:#2b3fc4}.act details{flex-basis:auto}
.cards>div{display:grid;grid-template-columns:repeat(auto-fill,minmax(290px,1fr))}.cards section{display:grid;grid-template-columns:104px 1fr;gap:2px 12px;align-content:center;align-items:center;padding:14px;border:1px dashed #8697ab;background:#fff;break-inside:avoid;min-height:150px}.cards section img{grid-row:1/4}.cards section p{margin:0;font-size:13px;white-space:normal}.cards code{justify-self:start;font-size:19px}@media print{.noprint{display:none}body{background:#fff}.cards{max-width:none;padding:0}.cards>div{grid-template-columns:1fr 1fr}}`;
const TABS = { arizalar: 'Arizalar', izohlar: 'Izohlar', matnlar: 'Matnlar' };
const LIFE = 30 * 86400;

export const html = (body, status = 200) => new Response(`<!DOCTYPE html>
<html lang="uz"><head><meta charset="utf-8"><title>Admin panel</title>
<meta name="viewport" content="width=device-width,initial-scale=1"><meta name="robots" content="noindex">
<link rel="icon" href="/assets/favicon.png"><style>${CSS}</style></head><body>${body}<script src="/assets/admin.js"></script></body></html>`,
  { status, headers: { 'Content-Type': 'text/html; charset=utf-8', 'Cache-Control': 'no-store', 'X-Robots-Tag': 'noindex' } });
const go = (to, cookie) => new Response(null, { status: 303, headers: { Location: to, ...(cookie !== undefined && { 'Set-Cookie': `admin=${cookie}; Path=/admin; HttpOnly; Secure; SameSite=Strict; Max-Age=${cookie ? LIFE : 0}` }) } });

// Ustoz kirganmi? Admin panel va onlayn dars paneli shu tekshiruvdan foydalanadi.
export const who = async (req, env) => {
  const pass = env.ADMIN_PASSWORD ?? '';
  if (pass.length < 8) return { inside: false, csrf: '' };
  // Cookie: "muddat.imzo". Kalit parolning o'zi, shuning uchun parol almashsa barcha eski kirishlar bekor bo'ladi.
  const cookie = /(?:^|;\s*)admin=(\d+)\.([0-9a-f]{64})/.exec(req.headers.get('Cookie') ?? '');
  const inside = !!cookie && +cookie[1] > now() && same(cookie[2], await hmac(pass, 'kirish:' + cookie[1]));
  const csrf = inside ? await hmac(pass, 'csrf:' + cookie[1]) : '';
  return { inside, csrf };
};

// Parol to'g'ri bo'lsa, admin cookie qatorini qaytaradi. Onlayn darsning kirish sahifasi ham shundan foydalanadi.
export const enter = async (env, v) => {
  const pass = env.ADMIN_PASSWORD ?? '';
  if (pass.length < 8 || !same(await hmac(pass, 'parol:' + v), await hmac(pass, 'parol:' + pass))) return '';
  const until = String(now() + LIFE);
  return `admin=${until}.${await hmac(pass, 'kirish:' + until)}; Path=/admin; HttpOnly; Secure; SameSite=Strict; Max-Age=${LIFE}`;
};

export const admin = async (req, env, url) => {
  const pass = env.ADMIN_PASSWORD ?? '';
  if (pass.length < 8) return html('<main class="box"><h1>Parol qöyilmagan</h1><p>Cloudflare panelida şu Worker uçun <b>ADMIN_PASSWORD</b> nomli maxfiy qiymat (Secret) qöşing. Kamida 8 ta belgi bölsin.</p></main>', 503);

  const { inside, csrf } = await who(req, env);
  const tab = Object.hasOwn(TABS, url.searchParams.get('t') ?? '') ? url.searchParams.get('t') : 'arizalar';
  const d = await db(env);
  let err = '', form = null;
  const p = k => { const v = form?.get(k); return typeof v === 'string' ? v.trim().slice(0, 5000) : ''; };

  if (req.method === 'POST') {
    if (req.headers.get('Origin') !== url.origin) return html('<main class="box"><p>Sörov rad etildi.</p></main>', 403);
    form = await req.formData();
    if (!inside) {
      if (await limited(d, env, req, 'login', 8, 900)) err = 'Urinişlar köpayib ketdi. 15 daqiqadan keyin qayta kiring.';
      else if (same(await hmac(pass, 'parol:' + p('pass')), await hmac(pass, 'parol:' + pass))) {
        const until = String(now() + LIFE);
        return go('/admin', until + '.' + await hmac(pass, 'kirish:' + until));
      } else err = 'Parol notöğri.';
    } else {
      if (!same(p('csrf'), csrf)) return html('<main class="box"><p>Sahifa eskirgan. Orqaga qaytib, uni yangilang.</p></main>', 403);
      const id = parseInt(p('id'), 10) || 0, act = p('do');
      const sql = {
        'c-del': 'DELETE FROM comments WHERE id=?', 'c-flip': 'UPDATE comments SET ok=1-ok WHERE id=?',
        'l-del': 'DELETE FROM leads WHERE id=?', 'l-flip': 'UPDATE leads SET done=1-done WHERE id=?',
      };
      if (act === 'logout') return go('/admin', '');
      if (Object.hasOwn(sql, act)) await d.run(sql[act], id);
      else if (act === 'mode') await put(d, 'moderate', p('v') === '1' ? '1' : '0');
      else if (act === 'texts') {
        if (!p('facebook').startsWith('https://')) err = 'Facebook havolasi https:// bilan boşlanişi kerak. Heç narsa saqlanmadi.';
        else for (const k in FIELDS) await put(d, k, /^(telegram|instagram|youtube)$/.test(k) ? p(k).replace(/^@+/, '') : p(k));
      }
      if (!err) return go(`/admin?t=${tab}&ok=1`);
    }
  }

  const msg = err ? `<p class="msg bad">${h(err)}</p>` : url.searchParams.has('ok') ? '<p class="msg">Bajarildi.</p>' : '';
  if (!inside) return html(`<main class="box"><h1>Admin panelga kiriş</h1>${msg}<form method="post">
<label for="pass">Parol</label><input id="pass" type="password" name="pass" required autocomplete="current-password"><p><button>Kiriş</button></p></form></main>`, err ? 401 : 200);

  const hid = act => `<input type="hidden" name="csrf" value="${csrf}"><input type="hidden" name="do" value="${act}">`;
  const btn = (act, id, label, del) => `<form method="post"${del ? ' data-ask="Öçirilsinmi? Qaytarib bölmaydi."' : ''}>${hid(act)}<input type="hidden" name="id" value="${id}"><button${del ? ' class="del"' : ''}>${label}</button></form>`;
  const { n } = await d.one('SELECT COUNT(*) n FROM leads WHERE done=0');
  let body;
  if (tab === 'arizalar') {
    const r = await d.all('SELECT * FROM leads ORDER BY done, id DESC LIMIT 500');
    body = '<h1>Kursga arizalar</h1>' + (r.map(x => `<article class="${x.done ? 'off' : ''}"><b>${h(x.name)}</b> <small>${time(x.at)}</small><p>${h(x.contact)}</p><p>${h(x.grade)}, ${h(x.subject)}</p>${x.goal ? `<p>${h(x.goal)}</p>` : ''}<div class="act">${btn('l-flip', x.id, x.done ? 'Yangi deb belgilaş' : 'Boğlandim')}${btn('l-del', x.id, 'Öçiriş', 1)}</div></article>`).join('') || '<p>Hali ariza yöq.</p>');
  } else if (tab === 'izohlar') {
    const m = (await settings(d)).moderate === '1', r = await d.all('SELECT * FROM comments ORDER BY ok, id DESC LIMIT 500');
    body = `<h1>Izohlar</h1><article><b>${m ? 'Izohlar siz tasdiqlagaç çiqadi.' : 'Izohlar saytda darhol çiqadi.'}</b><form method="post" class="act">${hid('mode')}<input type="hidden" name="v" value="${m ? 0 : 1}"><button>${m ? 'Darhol çiqadigan qiliş' : 'Avval men tasdiqlayman'}</button></form></article>`
      + (r.map(x => `<article class="${x.ok ? '' : 'off'}"><b>${h(x.name)}</b> <small>${h(x.role)}, ${time(x.at)}${x.ok ? '' : ', saytda körinmaydi'}</small><p>${h(x.body)}</p><div class="act">${btn('c-flip', x.id, x.ok ? 'Yaşiriş' : 'Saytga çiqariş')}${btn('c-del', x.id, 'Öçiriş', 1)}</div></article>`).join('') || '<p>Hali izoh yöq.</p>');
  } else {
    const c = await settings(d);
    body = `<h1>Sayt matnlari</h1><p>Eski yozuvda (o‘, g‘, sh, ch) yozsangiz ham böladi, sayt ularni yangi alifboga özi ögiradi.</p><form method="post">${hid('texts')}`
      + Object.entries(FIELDS).map(([k, [label, , long]]) => { const v = h(err ? p(k) : c[k]); return `<label for="${k}">${h(uz(label))}</label>` + (long ? `<textarea id="${k}" name="${k}" rows="4">\n${v}</textarea>` : `<input id="${k}" name="${k}" value="${v}">`); }).join('')
      + '<p><button>Saqlaş</button></p></form>';
  }
  return html(`<header><div>${Object.entries(TABS).map(([k, l]) => `<a href="/admin?t=${k}"${k === tab ? ' class="on"' : ''}>${l}${k === 'arizalar' ? ` (${n} yangi)` : ''}</a>`).join('')}<a href="/admin/dars">Onlayn dars</a><a href="/" target="_blank">Saytni köriş</a>${btn('logout', 0, 'Çiqiş')}</div></header><main>${msg}${body}</main>`);
};

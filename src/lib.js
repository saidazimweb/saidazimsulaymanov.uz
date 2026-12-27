// Admin panelda o'zgartiriladigan matnlar: kalit -> [nomi, boshlang'ich qiymat, ko'p qatorlimi]
export const FIELDS = {
  tape: ["Kinolenta yozuvlari (har qatorda bittadan)", "Gulistondagi matematika ustozi\nIT mutaxassisi\nELEMENT MATH CENTER hamda MIRZAOBOD TUMANI 12-MAKTAB xodimi\nGEOGRAF, MATEMATIK, INFORMATIK", 1],
  intro: ["Qisqa jumla (/kurs sahifasida ko'rinadi)", "7–11-sinf o'quvchilari va abituriyentlarga matematika, informatika va dasturlashdan dars beraman.", 1],
  about: ["Men haqimda (bo'sh qator yangi xatboshi ochadi)", "O'qituvchilik bizning avlodda bor. Bilganimni boshqaga tushuntirish, murakkab narsaning birdan oydinlashganini ko'rish menga chin dildan yoqadi.\n\nBir qoidam bor: faqat o'zim tajriba orttirgan sohalardan dars beraman.", 1],
  work: ["Ish joylari (har qatorda bittadan)", "Element Math Center\nMirzaobod tumani 12-maktab", 1],
  project: ["SertifikatPro.uz haqida", "Milliy sertifikat imtihoniga tayyorgarlik ko'rish uchun aqlli platforma. Men bu loyihaning sherigi va so'zchisiman.", 1],
  project2: ["KitobchaPrint (kitobchiqarish.uz) haqida", "PDF faylni kitobcha qilib chop etishga tayyorlab beradigan sayt. Darslik, test to'plami yoki konspektni uyda ham kitobga aylantirish mumkin. Uni o'zim yaratganman.", 1],
  telegram: ["Telegram nomi (@ belgisisiz)", "SaidazimUstoz"],
  instagram: ["Instagram nomi (@ belgisisiz)", "SaidazimUstoz"],
  youtube: ["YouTube nomi (@ belgisisiz)", "SaidazimUstoz"],
  facebook: ["Facebook sahifasining to'liq havolasi", "https://www.facebook.com/share/1Egpnj8kqG/"],
  email: ["Email", "saidazimshaxsiy@gmail.com"],
};

export const h = s => String(s ?? '').replace(/[&<>"']/g, c => `&#${c.charCodeAt(0)};`);
export const nl = s => h(s).replace(/\r?\n/g, '<br>');
export const lines = s => s.split('\n').map(x => x.trim()).filter(Boolean);
export const now = () => Math.floor(Date.now() / 1000);

// Eski yozuvdagi matnni yangi alifboga o'giradi: o' -> ö, g' -> ğ, sh -> ş, ch -> ç.
// Email, havola va @nomlarga tegmaydi.
const MAP = { sh: 'ş', Sh: 'Ş', SH: 'Ş', ch: 'ç', Ch: 'Ç', CH: 'Ç' };
const OG = { o: 'ö', O: 'Ö', g: 'ğ', G: 'Ğ' };
export const uz = s => s.replace(/\S+/g, w =>
  /@|:\/\/|[\p{L}\p{N}_]\.[\p{L}\p{N}_]/u.test(w) ? w
    : w.replace(/([oOgG])['’‘ʻʼ`]/g, (_, c) => OG[c]).replace(/sh|Sh|SH|ch|Ch|CH/g, c => MAP[c]));

const parts = at => Object.fromEntries(new Intl.DateTimeFormat('en-GB', { timeZone: 'Asia/Tashkent', day: '2-digit', month: '2-digit', year: 'numeric', hour: '2-digit', minute: '2-digit', hour12: false }).formatToParts(new Date(at * 1000)).map(p => [p.type, p.value]));
export const day = at => { const p = parts(at); return `${p.day}.${p.month}.${p.year}`; };
export const time = at => { const p = parts(at); return `${day(at)} ${p.hour}:${p.minute}`; };

// Jadvallar birinchi so'rovda o'zi yaratiladi.
let ready;
export const db = async env => {
  ready ??= env.DB.batch([
    'CREATE TABLE IF NOT EXISTS settings(k TEXT PRIMARY KEY, v TEXT)',
    'CREATE TABLE IF NOT EXISTS comments(id INTEGER PRIMARY KEY, name TEXT, role TEXT, body TEXT, ok INTEGER, at INTEGER)',
    'CREATE TABLE IF NOT EXISTS leads(id INTEGER PRIMARY KEY, name TEXT, contact TEXT, grade TEXT, subject TEXT, goal TEXT, done INTEGER DEFAULT 0, at INTEGER)',
    'CREATE TABLE IF NOT EXISTS hits(who TEXT, what TEXT, at INTEGER)',
  ].map(s => env.DB.prepare(s))).catch(e => { ready = null; throw e; });
  await ready;
  return {
    all: async (sql, ...p) => (await env.DB.prepare(sql).bind(...p).all()).results,
    one: (sql, ...p) => env.DB.prepare(sql).bind(...p).first(),
    run: (sql, ...p) => env.DB.prepare(sql).bind(...p).run(),
  };
};
export const settings = async d => {
  const out = Object.fromEntries(Object.entries(FIELDS).map(([k, f]) => [k, f[1]]));
  for (const { k, v } of await d.all('SELECT k, v FROM settings')) out[k] = v;
  return out;
};
export const put = (d, k, v) => d.run('INSERT OR REPLACE INTO settings VALUES(?,?)', k, v);

const enc = new TextEncoder();
export const hmac = async (key, text) => {
  const k = await crypto.subtle.importKey('raw', enc.encode(key), { name: 'HMAC', hash: 'SHA-256' }, false, ['sign']);
  return [...new Uint8Array(await crypto.subtle.sign('HMAC', k, enc.encode(text)))].map(b => b.toString(16).padStart(2, '0')).join('');
};
// Teng uzunlikdagi HMAC natijalarini vaqt bo'yicha sir chiqarmasdan solishtiradi.
export const same = (a, b) => { if (a.length !== b.length) return false; let r = 0; for (let i = 0; i < a.length; i++) r |= a.charCodeAt(i) ^ b.charCodeAt(i); return r === 0; };

// Bir manzildan ketma-ket yuborishni cheklaydi. IP ochiq saqlanmaydi.
export const limited = async (d, env, req, what, max, sec) => {
  const who = await hmac(env.ADMIN_PASSWORD || 'sayt', 'ip:' + (req.headers.get('CF-Connecting-IP') ?? ''));
  await d.run('DELETE FROM hits WHERE at<?', now() - 86400);
  if ((await d.one('SELECT COUNT(*) n FROM hits WHERE who=? AND what=? AND at>?', who, what, now() - sec)).n >= max) return true;
  await d.run('INSERT INTO hits VALUES(?,?,?)', who, what, now());
  return false;
};

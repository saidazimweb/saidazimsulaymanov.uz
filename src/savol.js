// Test matnini o'qish, javobni tekshirish va formulani xavfsiz HTML'ga o'girish.
// Asosi Google Antigravity yordamida yozilgan, keyin shu platformaga moslangan.
const DEPTH = 6, MAX_LEN = 200;
const CYR = { А: 'A', а: 'A', В: 'B', С: 'C', с: 'C', Е: 'E', е: 'E' };
const MARK = /(?:^|\s)([A-FАВСЕ])\)/g;
const latin = c => CYR[c] ?? c.toUpperCase();

// "A) 1 B) 2" qatorini variantlarga ajratadi.
const split = line => {
  const m = [...line.matchAll(MARK)];
  if (!m.length) return { prefix: line.trim(), items: [] };
  const start = x => x.index + x[0].length - 2;
  return { prefix: line.slice(0, start(m[0])).trim(), items: m.map((x, i) => [latin(x[1]), line.slice(x.index + x[0].length, i + 1 < m.length ? start(m[i + 1]) : line.length).trim()]) };
};
const answerLetter = raw => { const m = /^([A-Za-zА-Яа-я])\s*[).]?$/.exec(raw.trim()); return m ? latin(m[1]) : null; };

export const parse = text => {
  const questions = [], errors = [], seen = new Set();
  let q = null, part = '', has = false;
  const bad = (n, message) => errors.push({ n, message });
  const add = items => { for (const [l, t] of items) q.opts.push([l, t]); part = 'opts'; };
  const end = () => {
    if (!q) return;
    const { n, opts } = q, letters = opts.map(o => o[0]);
    if (!q.text.trim()) bad(n, 'savol matni böş.');
    if (opts.length === 1) bad(n, 'kamida 2 ta variant kerak.');
    else if (letters.some((l, i) => l !== 'ABCDEF'[i])) bad(n, 'variantlar A, B, C, D tartibida bölsin.');
    if (opts.some(o => !o[1])) bad(n, 'böş variant bor.');
    let answer = q.answer.trim();
    if (!has || !answer) bad(n, '"Javob:" yozilmagan.');
    else if (opts.length) {
      const l = answerLetter(answer);
      if (!l || !letters.includes(l)) bad(n, `javob (${answer.slice(0, 20)}) variantlar orasida yöq.`); else answer = l;
    } else if (!number(answer)) bad(n, 'variantsiz savolning javobi son bölişi kerak, masalan 12,5 yoki 3/4.');
    questions.push({ n, text: q.text.trim(), options: opts.map(o => o[1]), answer, note: q.note.trim(), topic: q.topic.trim() });
    q = null;
  };
  for (const line of String(text ?? '').split(/\r\n?|\n/)) {
    if (!line.trim()) continue;
    const s = /^\s*(\d{1,3})\)\s*(.*)$/.exec(line);
    if (s) {
      end();
      const n = +s[1];
      if (seen.has(n)) bad(n, 'bu raqam takrorlangan.');
      seen.add(n);
      q = { n, text: '', opts: [], answer: '', note: '', topic: '' }; part = 'text'; has = false;
      const x = split(s[2]);
      if (x.items.length > 1) { q.text = x.prefix; add(x.items); } else q.text = s[2];
      continue;
    }
    if (!q) { bad(null, 'Matn "1)" bilan boşlansin.'); break; }
    const k = /^\s*(javob|izoh|mavzu)\s*:\s*(.*)$/i.exec(line);
    if (k) {
      part = { javob: 'answer', izoh: 'note', mavzu: 'topic' }[k[1].toLowerCase()];
      if (part === 'answer') { if (has) bad(q.n, 'ikkita javob yozilgan.'); has = true; q.answer = k[2]; } else q[part] = k[2];
      continue;
    }
    const x = split(line);
    if (x.items.length && (!x.prefix || x.items.length > 1) && (part === 'text' || part === 'opts')) {
      if (x.prefix) q.text += '\n' + x.prefix;
      add(x.items);
    } else if (part === 'opts') q.opts.at(-1)[1] += '\n' + line.trim();
    else if (part !== 'answer') q[part] += '\n' + line.trim();
  }
  end();
  return { questions, errors };
};

// Sonlar aniq kasr (BigInt) sifatida solishtiriladi: 0,75 = 3/4.
const gcd = (a, b) => { while (b) [a, b] = [b, a % b]; return a < 0n ? -a : a; };
const frac = (n, d) => { if (!d) return null; if (d < 0n) { n = -n; d = -d; } const g = gcd(n, d) || 1n; return [n / g, d / g]; };
const decimal = s => { const m = /^([+-]?)(\d*)(?:\.(\d*))?$/.exec(s); return m && (m[2] || m[3]) ? frac(BigInt((m[2] || '0') + (m[3] ?? '')) * (m[1] === '-' ? -1n : 1n), 10n ** BigInt((m[3] ?? '').length)) : null; };
const term = s => {
  const p = s.split('/').map(decimal);
  if (p.length > 2 || p.some(x => !x)) return null;
  return p.length === 1 ? p[0] : frac(p[0][0] * p[1][1], p[0][1] * p[1][0]);
};
const number = raw => {
  const s = String(raw).replace(/\{([^{}]*)\}\s*\/\s*\{([^{}]*)\}/g, '$1/$2').replace(/[\u2212\u2012-\u2014\uFE63\uFF0D]/g, '-').replace(/[\u2044\u00F7]/g, '/').replace(/,/g, '.').replace(/\s+/g, '');
  if (!s || s.length > MAX_LEN) return null;
  const v = s.split('=').map(term);
  return v.every(x => x && x[0] === v[0]?.[0] && x[1] === v[0]?.[1]) ? v[0] : null;
};
export const check = (q, given) => {
  if (typeof given !== 'string' || !given.trim() || !q?.answer) return false;
  if (q.options?.length) return answerLetter(given) === q.answer;
  const a = number(q.answer), b = number(given);
  return !!a && !!b && a[0] === b[0] && a[1] === b[1];
};

const ESC = { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' };
export const mathHtml = text => {
  const s = String(text ?? ''), pair = new Int32Array(s.length).fill(-1), st = { '{': [], '(': [] };
  for (let i = 0; i < s.length; i++) {
    const c = s[i];
    if (c === '{' || c === '(') st[c].push(i);
    else if (c === '}' || c === ')') { const o = st[c === '}' ? '{' : '('].pop(); if (o !== undefined) pair[o] = i; }
  }
  const gap = (i, end) => { while (i < end && s[i] === ' ') i++; return i; };
  const run = (i, end, d) => {
    let out = '';
    while (i < end) {
      const c = s[i], deep = d < DEPTH;
      if (deep && c === '{' && pair[i] > 0 && pair[i] < end) {
        const a = pair[i], sl = gap(a + 1, end), b = s[sl] === '/' ? gap(sl + 1, end) : -1;
        if (b > 0 && s[b] === '{' && pair[b] > 0 && pair[b] < end) {
          out += `<span class="fr"><span>${run(i + 1, a, d + 1)}</span><span>${run(b + 1, pair[b], d + 1)}</span></span>`;
          i = pair[b] + 1; continue;
        }
      }
      const root = c === '√' ? 1 : c === 's' && s.startsWith('sqrt(', i) ? 4 : 0;
      if (deep && root) {
        const o = i + root;
        if ((s[o] === '(' || s[o] === '{') && pair[o] > 0 && pair[o] < end) { out += `<span class="rt">${run(o + 1, pair[o], d + 1)}</span>`; i = pair[o] + 1; continue; }
        const m = /^(?:\d{1,20}(?:[.,]\d{1,20})?|[a-zA-Z])/.exec(s.slice(o, Math.min(end, o + 42)));
        if (root === 1 && m) { out += `<span class="rt">${m[0]}</span>`; i = o + m[0].length; continue; }
      }
      if (deep && (c === '^' || c === '_') && i > 0 && /[\p{L}\p{N})}\]|]/u.test(s[i - 1])) {
        const t = c === '^' ? 'sup' : 'sub', o = i + 1;
        if ((s[o] === '{' || s[o] === '(') && pair[o] > 0 && pair[o] < end) { out += `<${t}>${run(o + 1, pair[o], d + 1)}</${t}>`; i = pair[o] + 1; continue; }
        const m = /^(?:[-+−]?\d{1,20}|[a-zA-Z])/.exec(s.slice(o, Math.min(end, o + 22)));
        if (m) { out += `<${t}>${m[0]}</${t}>`; i = o + m[0].length; continue; }
      }
      out += ESC[c] ?? c; i++;
    }
    return out;
  };
  return run(0, s.length, 0);
};

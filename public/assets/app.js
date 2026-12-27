{
  // Hero fonidagi balandlik chiziqlari: z = f(x, y) funksiyaning sath chiziqlari (marching squares).
  const svg = document.getElementById('contours');
  const hills = [[.72, .75, .3, 1], [.2, .3, .2, .6], [.95, .15, .16, .5], [.4, .95, .2, .45], [.02, .85, .15, .5]];
  const draw = () => {
    const W = svg.clientWidth, H = svg.clientHeight, s = 12;
    if (!W || !H) return;
    const k = Math.max(W, H * 1.4);
    const z = (x, y) => hills.reduce((a, [cx, cy, r, h]) => a + h * Math.exp(-(((x - cx * W) / k) ** 2 + ((y - cy * H) / k * 1.2) ** 2) / (r * r)), 0) + .04 * Math.sin(x / 90) * Math.cos(y / 70);
    let d = '';
    for (let y = 0; y < H; y += s) for (let x = 0; x < W; x += s) {
      const c = [[x, y], [x + s, y], [x + s, y + s], [x, y + s]].map(p => [...p, z(...p)]);
      const v = c.map(p => p[2]);
      for (let l = Math.ceil(Math.min(...v) / .07) * .07; l < Math.max(...v); l += .07) {
        const pts = [];
        for (let i = 0; i < 4; i++) {
          const a = c[i], b = c[(i + 1) % 4];
          if ((a[2] < l) !== (b[2] < l)) {
            const t = (l - a[2]) / (b[2] - a[2]);
            pts.push((a[0] + t * (b[0] - a[0])).toFixed(1) + ' ' + (a[1] + t * (b[1] - a[1])).toFixed(1));
          }
        }
        for (let i = 0; i + 1 < pts.length; i += 2) d += 'M' + pts[i] + 'L' + pts[i + 1];
      }
    }
    svg.innerHTML = '<path d="' + d + '"/>';
  };
  const ro = new ResizeObserver(draw);
  ro.observe(svg);

  const addComment = f => {
    const list = document.getElementById('list');
    list.querySelector('.empty')?.remove();
    const q = document.createElement('blockquote'), p = document.createElement('p'), ft = document.createElement('footer'), b = document.createElement('b');
    p.textContent = f.get('body'); b.textContent = f.get('name');
    ft.append(b, ' ' + f.get('role') + ', hozir'); q.append(p, ft); list.prepend(q);
  };
  // ===== Test. Savol qöşiş uçun Q ga yangi qator yozing. =====
  const SITE = 'https://saidazimsulaymanov.uz/', TG = document.getElementById('parent')?.href;
  const Q = {
    minus: { html: '−3<sup>2</sup> = ?', text: '−3²', opts: ['9', '−9'], ok: '−9', topic: 'Minus va daraja tartibi',
      why: 'Qavs yöq, şuning uçun avval 3² = 9, keyin minus qöyiladi: −9. (−3)² bölganda javob 9 bölardi.', reel: 'https://www.instagram.com/reel/DhSx2xovRah/' },
    kub: { html: '−(−2)<sup>3</sup> = ?', text: '−(−2)³', opts: ['−8', '8'], ok: '8', topic: 'Manfiy sonning toq darajasi',
      why: '(−2)³ = −8. Oldidagi minus işorani almaştiradi: −(−8) = 8.' },
    ildiz: { html: '√16 = ?', text: '√16', opts: ['4', '±4'], ok: '4', topic: 'Arifmetik kvadrat ildiz',
      why: 'Arifmetik ildiz manfiy bölmaydi, demak √16 = 4. ±4 esa x² = 16 tenglamaning ildizlari.' },
    kasr: { html: '<span class="fr"><span>8</span><span class="fr"><span>4</span><span>2</span></span></span> = ?', text: '8 : (4 : 2)', opts: ['1', '4'], ok: '4', topic: 'Köp qavatli kasr',
      why: 'Asosiy kasr çiziği eng uzuni. Avval pastini hisoblaymiz: 4 : 2 = 2, keyin 8 : 2 = 4.', reel: 'https://www.instagram.com/reel/DhNkh6vvZIi/' }
  };
  const GRADES = ['7-sinf', '8-sinf', '9-sinf', '10-sinf', '11-sinf', 'Abituriyent'];
  const quiz = document.getElementById('quiz'), goal = document.getElementById('l-goal');
  const code = (new URLSearchParams(location.search).get('m') || '').toUpperCase().replace(/[^A-Z0-9]/g, '').slice(0, 12);
  let st = { grade: '', ans: [] };
  const keys = () => st.grade === '7-sinf' ? ['minus', 'kub', 'kasr'] : ['minus', 'ildiz', 'kasr'];
  const wrong = () => keys().filter((k, i) => st.ans[i] !== Q[k].ok);
  const done = () => st.grade && st.ans.length === 3;
  const topics = () => wrong().map(k => Q[k].topic + ' (' + Q[k].text + ')').join(', ');
  const share = (url, text) => 'https://t.me/share/url?url=' + encodeURIComponent(url) + '&text=' + encodeURIComponent(text);
  const bar = n => '<div class="bar" role="img" aria-label="' + n + '-savol, jami 3 ta">' + [1, 2, 3].map(i => '<i' + (i <= n ? ' class="on"' : '') + '></i>').join('') + '</div>';
  const render = focus => {
    if (!quiz) return;
    if (!st.grade) {
      quiz.innerHTML = '<h3 tabindex="-1">Avval sinfingizni tanlang</h3><div class="opts">' + GRADES.map(g => '<button data-g="' + g + '">' + g + '</button>').join('') + '</div>';
    } else if (!done()) {
      const n = st.ans.length, q = Q[keys()[n]];
      quiz.innerHTML = bar(n + 1) + '<h3 tabindex="-1">Javobi neçaga teng?</h3><div class="expr"><span>' + q.html + '</span></div><div class="opts">' + q.opts.map(o => '<button data-a="' + o + '">' + o + '</button>').join('') + '<button class="idk" data-a="?">Bilmayman</button></div>';
    } else {
      const w = wrong();
      const msg = 'Salom ustoz! Men saytdagi testni yeçdim.\nSinfim: ' + st.grade + '\n' + (w.length ? 'Takrorlaşim kerak: ' + topics() : 'Uçala savolga töğri javob berdim.') + (code ? '\nKod: ' + code : '');
      const par = 'Men matematika testini yeçdim. ' + (w.length ? 'Takrorlaşim kerak bölgan mavzular: ' + topics() + '.' : 'Uçala savolga töğri javob berdim.') + ' Saidazim ustozning sayti:';
      quiz.innerHTML = '<h3 tabindex="-1">' + (w.length ? w.length + ' ta mavzuni takrorlaş kerak' : 'Uçala savolga töğri javob berdingiz') + '</h3><ul class="res">' +
        keys().map((k, i) => { const q = Q[k], bad = st.ans[i] !== q.ok; return '<li class="' + (bad ? 'bad' : 'good') + '"><b>' + q.topic + '</b>' + q.text + ' = ' + q.ok + '. ' + (bad ? (st.ans[i] === '?' ? '' : 'Siz ' + st.ans[i] + ' dedingiz. ') + q.why + (q.reel ? '<br><a href="' + q.reel + '" target="_blank" rel="noopener">Videoda köriş</a>' : '') : 'Töğri topdingiz.') + '</li>'; }).join('') +
        '</ul><div class="acts"><a class="btn" target="_blank" rel="noopener" href="' + TG + '?text=' + encodeURIComponent(msg) + '">Natijani ustozga yuboriş</a><a class="btn line" target="_blank" rel="noopener" href="' + share(SITE + '?m=OTA#yol', par) + '">Ota-onamga yuboriş</a><button class="again">Qayta yeçiş</button></div>';
      const sel = document.getElementById('l-grade');
      sel.value = st.grade === 'Abituriyent' ? 'Boşqa' : st.grade;
    }
    if (focus) quiz.querySelector('h3').focus({ preventScroll: true });
  };
  quiz?.addEventListener('click', e => {
    const b = e.target.closest('button');
    if (!b) return;
    if (b.dataset.g) st = { grade: b.dataset.g, ans: [] };
    else if (b.dataset.a) st.ans.push(b.dataset.a);
    else st = { grade: '', ans: [] };
    render(true);
    if (quiz.getBoundingClientRect().top < 0) quiz.scrollIntoView();
  });
  for (const a of document.querySelectorAll('[data-mode]')) a.addEventListener('click', () => {
    document.getElementById(a.dataset.mode === 'Onlayn' ? 'm-on' : 'm-off').checked = true;
  });
  // Ariza bilan birga öqiş turi, test natijasi va manba kodi "goal" maydonida ketadi.
  const fillGoal = () => {
    goal.value = [document.querySelector('[name=mode]:checked').value, done() ? 'Test (' + st.grade + '): ' + (topics() || 'xatosiz') : '', code && 'Kod: ' + code].filter(Boolean).join('. ').slice(0, 600);
  };

  // Fikrlar 3 tadan kam bölsa yaşirin turadi. Fikr söraş uçun #fikrlar havolasini yuboring.
  const talk = document.getElementById('fikrlar');
  const showTalk = () => {
    if (!talk) return;
    const direct = location.hash === '#fikrlar';
    talk.hidden = !direct && talk.querySelectorAll('blockquote').length < 3;
    if (direct) talk.scrollIntoView();
  };
  addEventListener('hashchange', showTalk); showTalk();

  // Sahifa yangilansa, yozilgan narsalar yöqolmasin.
  const hot = window.claude?.hot, fields = [...document.querySelectorAll('form [id]:not([type=hidden])')];
  hot?.snapshot?.(() => ({ st, f: fields.map(x => [x.id, x.type === 'radio' ? x.checked : x.value]) }));
  const start = d => {
    if (d?.st && Array.isArray(d.st.ans)) st = d.st;
    render();
    for (const [id, v] of d?.f || []) { const x = document.getElementById(id); if (x) x.type === 'radio' ? x.checked = v : x.value = v; }
  };
  hot?.ready ? hot.ready(start) : start();

  for (const form of document.querySelectorAll('form')) form.addEventListener('submit', async e => {
    e.preventDefault();
    if (form.dataset.type === 'ariza') fillGoal();
    const o = form.querySelector('output'), btn = form.querySelector('button'), f = new FormData(form);
    const say = (t, bad) => { o.textContent = t; o.className = bad ? 'bad' : ''; };
    if (window.PREVIEW) return say('Bu köriniş nusxasi, heç narsa yuborilmadi. Sayt hostingga qöyilgaç işlaydi.', true);
    f.append('type', form.dataset.type);
    btn.disabled = true; say('Yuborilmoqda…');
    try {
      const r = await (await fetch('/api', { method: 'POST', body: f })).json();
      say(r.msg, !r.ok);
      if (r.ok) { if (r.shown) addComment(f); form.reset(); }
    } catch { say('Yuborilmadi. Internetni tekşirib, qayta urinib köring.', true); }
    btn.disabled = false;
  });
}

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
  for (const form of document.querySelectorAll('form')) form.addEventListener('submit', async e => {
    e.preventDefault();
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

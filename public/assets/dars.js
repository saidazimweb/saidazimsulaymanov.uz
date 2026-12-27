{
  const form = document.getElementById('test'), done = document.getElementById('done');
  const mem = {
    get: k => { try { return JSON.parse(localStorage.getItem(k)) ?? {}; } catch { return {}; } },
    set: (k, v) => { try { localStorage.setItem(k, JSON.stringify(v)); } catch { /* xotira yopiq */ } },
    del: k => { try { localStorage.removeItem(k); } catch { /* xotira yopiq */ } },
  };
  if (done) mem.del('dars-' + done.dataset.key);
  if (form) {
    const key = 'dars-' + form.dataset.key, $ = id => document.getElementById(id), sets = [...form.querySelectorAll('fieldset')];
    const read = () => Object.fromEntries(new FormData(form));
    for (const [k, v] of Object.entries(mem.get(key))) {
      const x = form.elements[k];
      if (x) x.value = v;
    }
    let i = 0;
    const show = (n, move) => {
      i = Math.max(0, Math.min(sets.length - 1, n));
      sets.forEach((s, k) => { s.hidden = k !== i; });
      $('step').textContent = i + 1 + ' / ' + sets.length + '-savol. Bilmaganingizni böş qoldiring.';
      $('prev').hidden = i === 0; $('nxt').hidden = i === sets.length - 1; $('send').hidden = i !== sets.length - 1;
      if (move) scrollTo(0, 0);
    };
    show(0);
    $('prev').onclick = () => show(i - 1, true);
    $('nxt').onclick = () => show(i + 1, true);
    form.addEventListener('input', () => mem.set(key, read()));
    form.addEventListener('keydown', e => { if (e.key === 'Enter' && e.target.matches('input') && i < sets.length - 1) { e.preventDefault(); show(i + 1, true); } });
    const net = t => { $('net').hidden = !t; $('net').textContent = t; };
    form.addEventListener('submit', async e => {
      if ('open' in form.dataset) {
        if (navigator.onLine === false) { e.preventDefault(); net('Internet yöq, javoblar şu telefonda saqlandi. Ulangaç, tugmani qayta bosing.'); }
        return;
      }
      e.preventDefault();
      $('send').disabled = true; net('');
      try {
        const r = await fetch(form.action, { method: 'POST', body: new FormData(form) });
        if (r.ok && r.redirected) { location.href = r.url; return; }
        net(r.status === 401 ? 'Kirişingiz tugagan. Javoblar şu telefonda saqlandi: qayta kirib, testni oçing.' : 'Yuborilmadi, javoblar saqlandi. Birozdan keyin qayta bosing.');
      } catch { net('Internet yöq, javoblar şu telefonda saqlandi. Ulangaç, tugmani qayta bosing.'); }
      $('send').disabled = false;
    });
    addEventListener('online', () => { if (!$('net').hidden) net('Internet qaytdi. Testni topşiriş tugmasini bosing.'); });
  }
}

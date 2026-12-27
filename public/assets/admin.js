for (const f of document.querySelectorAll('form[data-ask]')) f.addEventListener('submit', e => { if (!confirm(f.dataset.ask)) e.preventDefault(); });
for (const b of document.querySelectorAll('[data-copy]')) b.addEventListener('click', async () => {
  const old = b.textContent;
  try { await navigator.clipboard.writeText(b.dataset.copy); b.textContent = 'Nusxalandi'; } catch { prompt('Matnni belgilab, nusxalang:', b.dataset.copy); }
  setTimeout(() => { b.textContent = old; }, 2000);
});

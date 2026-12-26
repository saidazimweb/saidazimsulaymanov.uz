for (const f of document.querySelectorAll('form[data-ask]')) f.addEventListener('submit', e => { if (!confirm(f.dataset.ask)) e.preventDefault(); });

import { h, nl, lines, uz, day, now } from './lib.js';

const ICONS = {
  telegram: 'M11.944 0A12 12 0 0 0 0 12a12 12 0 0 0 12 12 12 12 0 0 0 12-12A12 12 0 0 0 12 0a12 12 0 0 0-.056 0zm4.962 7.224c.1-.002.321.023.465.14a.506.506 0 0 1 .171.325c.016.093.036.306.02.472-.18 1.898-.962 6.502-1.36 8.627-.168.9-.499 1.201-.82 1.23-.696.065-1.225-.46-1.9-.902-1.056-.693-1.653-1.124-2.678-1.8-1.185-.78-.417-1.21.258-1.91.177-.184 3.247-2.977 3.307-3.23.007-.032.014-.15-.056-.212s-.174-.041-.249-.024c-.106.024-1.793 1.14-5.061 3.345-.48.33-.913.49-1.302.48-.428-.008-1.252-.241-1.865-.44-.752-.245-1.349-.374-1.297-.789.027-.216.325-.437.893-.663 3.498-1.524 5.83-2.529 6.998-3.014 3.332-1.386 4.025-1.627 4.476-1.635z',
  instagram: 'M7.0301.084c-1.2768.0602-2.1487.264-2.911.5634-.7888.3075-1.4575.72-2.1228 1.3877-.6652.6677-1.075 1.3368-1.3802 2.127-.2954.7638-.4956 1.6365-.552 2.914-.0564 1.2775-.0689 1.6882-.0626 4.947.0062 3.2586.0206 3.6671.0825 4.9473.061 1.2765.264 2.1482.5635 2.9107.308.7889.72 1.4573 1.388 2.1228.6679.6655 1.3365 1.0743 2.1285 1.38.7632.295 1.6361.4961 2.9134.552 1.2773.056 1.6884.069 4.9462.0627 3.2578-.0062 3.668-.0207 4.9478-.0814 1.28-.0607 2.147-.2652 2.9098-.5633.7889-.3086 1.4578-.72 2.1228-1.3881.665-.6682 1.0745-1.3378 1.3795-2.1284.2957-.7632.4966-1.636.552-2.9124.056-1.2809.0692-1.6898.063-4.948-.0063-3.2583-.021-3.6668-.0817-4.9465-.0607-1.2797-.264-2.1487-.5633-2.9117-.3084-.7889-.72-1.4568-1.3876-2.1228C21.2982 1.33 20.628.9208 19.8378.6165 19.074.321 18.2017.1197 16.9244.0645 15.6471.0093 15.236-.005 11.977.0014 8.718.0076 8.31.0215 7.0301.0839m.1402 21.6932c-1.17-.0509-1.8053-.2453-2.2287-.408-.5606-.216-.96-.4771-1.3819-.895-.422-.4178-.6811-.8186-.9-1.378-.1644-.4234-.3624-1.058-.4171-2.228-.0595-1.2645-.072-1.6442-.079-4.848-.007-3.2037.0053-3.583.0607-4.848.05-1.169.2456-1.805.408-2.2282.216-.5613.4762-.96.895-1.3816.4188-.4217.8184-.6814 1.3783-.9003.423-.1651 1.0575-.3614 2.227-.4171 1.2655-.06 1.6447-.072 4.848-.079 3.2033-.007 3.5835.005 4.8495.0608 1.169.0508 1.8053.2445 2.228.408.5608.216.96.4754 1.3816.895.4217.4194.6816.8176.9005 1.3787.1653.4217.3617 1.056.4169 2.2263.0602 1.2655.0739 1.645.0796 4.848.0058 3.203-.0055 3.5834-.061 4.848-.051 1.17-.245 1.8055-.408 2.2294-.216.5604-.4763.96-.8954 1.3814-.419.4215-.8181.6811-1.3783.9-.4224.1649-1.0577.3617-2.2262.4174-1.2656.0595-1.6448.072-4.8493.079-3.2045.007-3.5825-.006-4.848-.0608M16.953 5.5864A1.44 1.44 0 1 0 18.39 4.144a1.44 1.44 0 0 0-1.437 1.4424M5.8385 12.012c.0067 3.4032 2.7706 6.1557 6.173 6.1493 3.4026-.0065 6.157-2.7701 6.1506-6.1733-.0065-3.4032-2.771-6.1565-6.174-6.1498-3.403.0067-6.156 2.771-6.1496 6.1738M8 12.0077a4 4 0 1 1 4.008 3.9921A3.9996 3.9996 0 0 1 8 12.0077',
  youtube: 'M23.498 6.186a3.016 3.016 0 0 0-2.122-2.136C19.505 3.545 12 3.545 12 3.545s-7.505 0-9.377.505A3.017 3.017 0 0 0 .502 6.186C0 8.07 0 12 0 12s0 3.93.502 5.814a3.016 3.016 0 0 0 2.122 2.136c1.871.505 9.376.505 9.376.505s7.505 0 9.377-.505a3.015 3.015 0 0 0 2.122-2.136C24 15.93 24 12 24 12s0-3.93-.502-5.814zM9.545 15.568V8.432L15.818 12l-6.273 3.568z',
  facebook: 'M9.101 23.691v-7.98H6.627v-3.667h2.474v-1.58c0-4.085 1.848-5.978 5.858-5.978.401 0 .955.042 1.468.103a8.68 8.68 0 0 1 1.141.195v3.325a8.623 8.623 0 0 0-.653-.036 26.805 26.805 0 0 0-.733-.009c-.707 0-1.259.096-1.675.309a1.686 1.686 0 0 0-.679.622c-.258.42-.374.995-.374 1.752v1.297h3.919l-.386 2.103-.287 1.564h-3.246v8.245C19.396 23.238 24 18.179 24 12.044c0-6.627-5.373-12-12-12s-12 5.373-12 12c0 5.628 3.874 10.35 9.101 11.647Z',
};
const svg = k => `<svg viewBox="0 0 24 24" aria-hidden="true"><path d="${ICONS[k]}"/></svg>`;

const socials = c => {
  const e = encodeURIComponent;
  return [
    ['telegram', 'Telegram', '@' + c.telegram, 'https://t.me/' + e(c.telegram)],
    ['instagram', 'Instagram', '@' + c.instagram, `https://www.instagram.com/${e(c.instagram)}/`],
    ['youtube', 'YouTube', '@' + c.youtube, 'https://www.youtube.com/@' + e(c.youtube)],
    ['facebook', 'Facebook', 'Saidazim Sulaymanov', c.facebook],
  ];
};

// Ariza formasi: bosh sahifaning pastida ham, /kurs sahifasida ham shu.
const ARIZA = `<form data-type="ariza">
    <fieldset class="full"><legend>Qanday öqimoqçisiz?</legend>
      <label><input type="radio" id="m-off" name="mode" value="Oflayn" checked>Gulistonda, oflayn</label>
      <label><input type="radio" id="m-on" name="mode" value="Onlayn">Onlayn (guruh hali oçilmagan)</label>
    </fieldset>
    <p><label for="l-name">Ism va familiya</label><input id="l-name" name="name" maxlength="80" autocomplete="name" required></p>
    <p><label for="l-contact">Telefon yoki Telegram</label><input id="l-contact" name="contact" maxlength="80" required></p>
    <p><label for="l-grade">Sinf</label><select id="l-grade" name="grade"><option>7-sinf</option><option>8-sinf</option><option>9-sinf</option><option>10-sinf</option><option>11-sinf</option><option value="Boşqa">Abituriyent yoki boşqa</option></select></p>
    <p><label for="l-subject">Fan</label><select id="l-subject" name="subject"><option>Matematika</option><option>Informatika</option><option>Dasturlaş</option><option>Hali bilmayman</option></select></p>
    <input type="hidden" id="l-goal" name="goal">
    <input class="trap" name="website" tabindex="-1" autocomplete="off" aria-hidden="true">
    <p class="full"><button class="btn">Arizani yuboriş</button><output></output><small>Ma’lumotlaringizni faqat men köraman.</small></p>
  </form>`;

const foot = soc => `<footer class="foot">
  <img src="/assets/logo.png" alt="" width="52" height="56">
  <p>Saidazim Ustoz, ${day(now()).slice(-4)}</p>
  <p><a href="/dars">Onlayn darslar</a></p>
  <ul>${soc.map(([k, n, , l]) => `<li><a href="${h(l)}" target="_blank" rel="noopener" aria-label="${n}">${svg(k)}</a></li>`).join('')}</ul>
</footer>
<script src="/assets/app.js"></script>
</body>
</html>`;

export const page = (c, comments) => {
  const tape = lines(uz(c.tape));
  const soc = socials(c);
  // 2027-yil iyulidan boshlab "talaba" o'zi "bitiruvchi"ga aylanadi.
  const uni = Date.now() < Date.parse('2027-07-01T00:00:00+05:00') ? '4-kurs talabasi' : 'bitiruvçisi';
  return `<!DOCTYPE html>
<html lang="uz">
<head>
<meta charset="utf-8">
<title>Saidazim Ustoz</title>
<meta name="viewport" content="width=device-width,initial-scale=1">
<meta name="description" content="Saidazim Sulaymanov: Gulistondagi matematika ustozi. 3 savolli bepul testni yeçing va qaysi mavzuda adaşayotganingizni biling.">
<meta name="theme-color" content="#0f1824">
<meta property="og:title" content="Saidazim Sulaymanov, matematika ustozi">
<meta property="og:description" content="3 ta savolli bepul testni yeçing va qaysi mavzuda adaşayotganingizni biling.">
<meta property="og:type" content="website">
<meta property="og:url" content="https://saidazimsulaymanov.uz/">
<meta property="og:image" content="https://saidazimsulaymanov.uz/assets/og.jpg">
<link rel="icon" href="/assets/favicon.png">
<link rel="stylesheet" href="/assets/style.css">
</head>
<body>
<header class="hero">
  <svg id="contours" aria-hidden="true"></svg>
  <nav>
    <a class="brand" href="#top" id="top"><img src="/assets/logo.png" alt="" width="40" height="43">Saidazim Ustoz</a>
    <a class="hide" href="#haqimda">Men haqimda</a>
    <a class="hide" href="#loyiha">Loyihalar</a>
    <a class="hide" href="#yozilish">Kursga yoziliş</a>
    <a class="hide" href="/dars">Onlayn darslar</a>
    <a class="btn small" href="#test">Testni boşlaş</a>
  </nav>
  <div class="stage">
    <img class="mount" src="/assets/tog.webp" alt="" width="2400" height="620">
    <div class="say">
      <h1>7–11-sinf va abituriyentlar uçun matematika</h1>
      <p>Men Saidazim Sulaymanov, Gulistondagi ustozman. 3 ta savolga javob bering va qaysi mavzuda adaşayotganingizni bilib oling.</p>
      <a class="btn" href="#test">Bepul testdan boşlaş</a>
    </div>
    <div class="peak">
      <img src="/assets/saidazim-kostyum.webp" alt="Saidazim Sulaymanov" width="614" height="943">
    </div>
  </div>
</header>

<main>
<section class="test" id="test">
  <div>
    <h2>60 soniyalik test</h2>
    <p>3 ta savol. Baho qöyilmaydi: natijada qaysi mavzuni takrorlaş kerakligi çiqadi.</p>
  </div>
  <div class="quiz" id="quiz" aria-live="polite"></div>
</section>

<section class="path" id="yol">
  <div>
    <h2>Qanday öqimoqçisiz?</h2>
    <div class="ways">
      <a href="#yozilish" data-mode="Oflayn"><b>Gulistonda, oflayn</b><span>Yuzma-yuz dars. 7–11-sinf va abituriyentlar uçun.</span></a>
      <a href="#yozilish" data-mode="Onlayn"><b>Onlayn</b><span>10–11-sinf va abituriyentlar uçun. Guruh hali oçilmagan, ariza qoldirsangiz, oçilganda xabar beraman.</span></a>
    </div>
  </div>
  <div>
    <h2>Ota-onalarga</h2>
    <p>Farzandingizdan testni yeçib, natijasini sizga yuborişni sörang. Unda aynan qaysi mavzu takrorlaniş kerakligi yozilgan böladi.</p>
    <p>Narx, jadval va dars joyini Telegramda söraşingiz mumkin.</p>
    <a class="btn" id="parent" href="${h(soc[0][3])}" target="_blank" rel="noopener">Ustozdan söraş</a>
  </div>
</section>

<section class="film" aria-label="Qisqaça men haqimda">
  <div class="reel" style="--t:${Math.max(20, tape.length * 8)}s">
    ${[0, 1, 2, 3].map(i => `<ul${i ? ' aria-hidden="true"' : ''}>${tape.map(t => `<li>${h(t)}</li>`).join('')}</ul>`).join('\n    ')}
  </div>
</section>

<section class="about" id="haqimda">
  <img src="/assets/saidazim-portret.webp" alt="" width="820" height="878" loading="lazy">
  <div>
    <h2>Öqituvçilik bizga avloddan ötgan</h2>
    ${uz(c.about).trim().split(/\r?\n\s*\n/).map(p => `<p>${nl(p)}</p>`).join('\n    ')}
    <dl>
      <div><dt>Fanlar</dt><dd>Matematika</dd><dd>Informatika</dd><dd>Dasturlaş</dd></div>
      <div><dt>Işlayman</dt>${lines(uz(c.work)).map(w => `<dd>${h(w)}</dd>`).join('')}</div>
      <div><dt>Ta’lim</dt><dd>Guliston davlat universiteti, ${uni}</dd></div>
    </dl>
  </div>
</section>

<section class="join" id="yozilish">
  <div>
    <h2>Kursga yoziliş</h2>
    <p>Arizani özim öqiyman va siz qoldirgan telefon yoki Telegram orqali kurs, narx va jadval haqida yozaman.</p>
    <a class="btn line" href="${h(soc[0][3])}" target="_blank" rel="noopener">${svg('telegram')}Telegramdan yoziş</a>
  </div>
  ${ARIZA}
</section>

<section class="talk" id="fikrlar"${comments.length < 3 ? ' hidden' : ''}>
  <div>
    <h2>Öquvçilarim nima deydi?</h2>
    <p>Mendan dars olgan bölsangiz, fikringizni yozib qoldiring.</p>
    <form data-type="izoh">
      <label for="c-name">Ismingiz</label><input id="c-name" name="name" maxlength="60" autocomplete="name" required>
      <label for="c-role">Siz kimsiz?</label>
      <select id="c-role" name="role"><option>Öquvçi</option><option>Ota-ona</option><option>Hamkasb</option><option>Mehmon</option></select>
      <label for="c-body">Fikringiz</label><textarea id="c-body" name="body" rows="4" maxlength="800" required></textarea>
      <input class="trap" name="website" tabindex="-1" autocomplete="off" aria-hidden="true">
      <button class="btn">Fikrni yuboriş</button><output></output>
    </form>
  </div>
  <div id="list">
    ${comments.length ? comments.map(x => `<blockquote><p>${nl(x.body)}</p><footer><b>${h(x.name)}</b> ${h(x.role)}, ${day(x.at)}</footer></blockquote>`).join('\n    ') : '<p class="empty">Hali fikr yozilmagan. Birinçi bölib siz yozing.</p>'}
  </div>
</section>

<section class="project" id="loyiha">
  <div>
    <h2>SertifikatPro.uz</h2>
    <p>${h(uz(c.project))}</p>
    <a class="btn" href="https://sertifikatpro.uz" target="_blank" rel="noopener">Platformani oçiş</a>
  </div>
  <div class="how">
    <figure>
      <div class="cells" aria-hidden="true">${'<i></i>'.repeat(32) + '<i class="g"></i>'.repeat(3)}</div>
      <figcaption><b>Haqiqiy imtihon formati.</b> 35 ta savol: 32 tasi oddiy, 3 tasi guruhli. Natija Raş modeli böyiça hisoblanadi.</figcaption>
    </figure>
    <figure>
      <div class="streak" aria-hidden="true"><i class="x"></i><i></i><i></i><i></i></div>
      <figcaption><b>Xato ustida işlaş.</b> Xato qilingan savol yopilişi uçun ketma-ket 3 ta töğri javob kerak.</figcaption>
    </figure>
    <figure>
      <figcaption><b>AI yordamçi.</b> Xatolarni izohlaydi, zaif mavzularni körsatadi va ona tili essesini baholaydi.</figcaption>
    </figure>
  </div>
</section>

<section class="project book" id="kitobcha">
  <div>
    <h2>KitobchaPrint</h2>
    <p>${h(uz(c.project2))}</p>
    <a class="btn" href="https://kitobchiqarish.uz" target="_blank" rel="noopener">kitobchiqarish.uz saytini oçiş</a>
  </div>
  <div class="how">
    <figure>
      <div class="sheets" aria-hidden="true">${[1, 3, 5, 7].map(n => `<div><i>${17 - n}</i><i>${n}</i></div>`).join('')}</div>
      <figcaption><b>Sahifalarni özi joylaydi.</b> 16 sahifali kitobçada A4 varaqning bir tomonidagi ikki sahifa raqami yiğindisi doim 17 çiqadi. Bu hisobni sayt özi bajaradi, siz varaqlarni buklab tikasiz.</figcaption>
    </figure>
    <figure><figcaption><b>Oddiy printer ham yetadi.</b> Avval oldi, keyin orqa betlar uçun alohida fayl beradi. Ikki tomonlama printer uçun bitta tayyor PDF çiqaradi.</figcaption></figure>
    <figure><figcaption><b>Fayl özingizda qoladi.</b> Hujjat heç qanday serverga yuklanmaydi, hammasi qurilmangizning özida bajariladi.</figcaption></figure>
  </div>
</section>

<section class="social" id="tarmoqlar">
  <h2>Meni şu yerlarda topasiz</h2>
  <ul>
    ${soc.map(([k, n, u, l]) => `<li><a href="${h(l)}" target="_blank" rel="noopener">${svg(k)}<b>${n}</b><span>${h(u)}</span></a></li>`).join('\n    ')}
  </ul>
  <p>Email: <a href="mailto:${h(c.email)}">${h(c.email)}</a></p>
</section>
</main>

${foot(soc)}`;
};

// /kurs: ijtimoiy tarmoq profillariga qo'yiladigan alohida sahifa.
export const kurs = c => {
  const soc = socials(c);
  return `<!DOCTYPE html>
<html lang="uz">
<head>
<meta charset="utf-8">
<title>Kursga yoziliş | Saidazim Ustoz</title>
<meta name="viewport" content="width=device-width,initial-scale=1">
<meta name="description" content="7–11-sinf uçun matematika, informatika va dasturlaş kurslari. Ariza qoldiring, Saidazim Ustoz sizga mos kurs haqida xabar beradi.">
<meta name="theme-color" content="#0f1824">
<link rel="canonical" href="https://saidazimsulaymanov.uz/kurs">
<meta property="og:title" content="Saidazim Ustoz kurslariga yoziliş">
<meta property="og:description" content="Matematika, informatika va dasturlaş, 7–11-sinf. Ariza qoldiring.">
<meta property="og:type" content="website">
<meta property="og:url" content="https://saidazimsulaymanov.uz/kurs">
<meta property="og:image" content="https://saidazimsulaymanov.uz/assets/og.jpg">
<link rel="icon" href="/assets/favicon.png">
<link rel="stylesheet" href="/assets/style.css">
</head>
<body class="kurs">
<header class="hero">
  <svg id="contours" aria-hidden="true"></svg>
  <nav>
    <a class="brand" href="/"><img src="/assets/logo.png" alt="" width="40" height="43">Saidazim Ustoz</a>
    <a class="back" href="/">Asosiy sayt</a>
  </nav>
  <div class="lead">
    <div>
      <h1>Kursga yoziliş</h1>
      <p>${h(uz(c.intro))}</p>
    </div>
    <img src="/assets/saidazim-kostyum.webp" alt="Saidazim Sulaymanov" width="614" height="943">
  </div>
</header>
<main>
<section class="join">
  <div>
    <h2>Ariza qoldiring</h2>
    <p>Men sizga mos kurs haqida xabar beraman. Narx va jadvalni Telegramda ham sörasangiz böladi.</p>
    <a class="btn line" href="${h(soc[0][3])}" target="_blank" rel="noopener">${svg('telegram')}Telegramdan yoziş</a>
  </div>
  ${ARIZA}
</section>
</main>

${foot(soc)}`;
};

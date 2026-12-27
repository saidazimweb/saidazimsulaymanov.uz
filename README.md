# saidazimsulaymanov.uz

Shaxsiy sayt: Cloudflare Workers (JavaScript) va D1 baza. Bepul tarifga mo'ljallangan.

- `src/page.js`: bosh sahifa va kursga yozilish sahifasi (`/kurs`)
- `src/admin.js`: admin panel (`/admin`)
- `src/dars.js`: onlayn dars. O'quvchi kabineti (`/dars`) va ustoz paneli (`/admin/dars`)
- `src/savol.js`: test matnini o'qish, javobni tekshirish, formulalar. Sinov: `npm test`
- `src/index.js`: manzillar, izoh va arizalarni qabul qilish
- `src/lib.js`: boshlang'ich matnlar, baza, yangi alifboga o'girish
- `public/assets`: rasm, shrift, CSS

## Maxfiy qiymatlar (Cloudflare > Worker > Settings > Variables and Secrets)

- `ADMIN_PASSWORD`: admin paneli paroli, kamida 8 belgi. Majburiy. Kodga yozilmaydi.
- `TG_TOKEN`, `TG_CHAT`: ixtiyoriy, yangi ariza va izohlar Telegramga ham keladi.

## Kompyuterda ishga tushirish

`.dev.vars` faylida `ADMIN_PASSWORD="..."` yozing, keyin `npm install` va `npm run dev`.


## Onlayn dars bazasi

`onlayn-dars` alohida D1 bazasi, Yevropa Ittifoqi hududida saqlanadi. Jadvallar birinchi so'rovda o'zi yaratiladi. Telefon, to'liq familiya va rasm yig'ilmaydi.

Rollar: boş ustoz (`ADMIN_PASSWORD`) va öqituvçilar (12 belgili kalit, bazada faqat SHA-256 izi). Öqituvçi `/ustoz` dan kiradi va faqat öz guruhlarini köradi. Qöllanma: `public/assets/dars/qollanma.pdf`.

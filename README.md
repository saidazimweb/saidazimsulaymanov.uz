# saidazimsulaymanov.uz

Shaxsiy sayt: Cloudflare Workers (JavaScript) va D1 baza. Bepul tarifga mo'ljallangan.

- `src/page.js`: bosh sahifa va kursga yozilish sahifasi (`/kurs`)
- `src/admin.js`: admin panel (`/admin`)
- `src/index.js`: manzillar, izoh va arizalarni qabul qilish
- `src/lib.js`: boshlang'ich matnlar, baza, yangi alifboga o'girish
- `public/assets`: rasm, shrift, CSS

## Maxfiy qiymatlar (Cloudflare > Worker > Settings > Variables and Secrets)

- `ADMIN_PASSWORD`: admin paneli paroli, kamida 8 belgi. Majburiy. Kodga yozilmaydi.
- `TG_TOKEN`, `TG_CHAT`: ixtiyoriy, yangi ariza va izohlar Telegramga ham keladi.

## Kompyuterda ishga tushirish

`.dev.vars` faylida `ADMIN_PASSWORD="..."` yozing, keyin `npm install` va `npm run dev`.

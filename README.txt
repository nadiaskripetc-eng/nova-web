NOVA WEB — статичний сайт і Netlify Function

Поточний основний домен: https://nova-web-site.netlify.app/
Canonical та sitemap налаштовані на цей домен.

Netlify
- Netlify збирає статичні файли командою node scripts/build.mjs у dist/ без встановлення залежностей.
- Публікується лише dist/; вихідний код функцій залишається поза publish directory.
- Netlify Functions зберігаються у netlify/functions.
- Функція заявки: /.netlify/functions/send-telegram
- Додайте TELEGRAM_BOT_TOKEN у змінні середовища Netlify. Не зберігайте токен у файлах сайту.
- Після публікації перевірте журнал deploy: Netlify має підтвердити застосування rate limit для функції.

GitHub Pages
- Статичну версію можна публікувати з кореня репозиторію.
- GitHub Pages не запускає Netlify Functions. Форма надсилає заявку на Netlify endpoint.
- CORS дозволяє основний Netlify домен, deploy previews цього Netlify сайту та https://nadiaskripetc-eng.github.io.
- Для іншого домену додайте його origin до allowlist функції та перевірте CORS.
- Якщо GitHub Pages стане основним доменом, оновіть canonical, Open Graph URL, sitemap, robots.txt і CORS allowlist.

Перед релізом
- Переконайтеся, що TELEGRAM_BOT_TOKEN налаштований у Netlify.
- Перевірте актуальність телефона, Telegram та email у index.html.
- Відправте контрольну заявку після підтвердження релізу та перевірте отримання в Telegram.

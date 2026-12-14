NOVA WEB — статичний сайт і Netlify Function

Поточний основний домен: https://nova-web-site.netlify.app/
Canonical та sitemap налаштовані на цей домен.

Мови та міжнародне SEO
- Українська — основна версія за адресою /.
- Англійська: /en/; німецька: /de/; польська: /pl/; іспанська: /es/.
- Вміст мовних сторінок створюється під час `node scripts/build.mjs` із перекладів у scripts/locales.mjs.
- Збірка створює окремі canonical, title, description, Open Graph і hreflang для кожної версії та генерує sitemap.xml з усіма п’ятьма URL.
- Netlify Deploy Preview і Branch Deploy отримують `noindex,follow` через build context; Production залишається доступною для індексації.
- Перемикач веде на ту саму мовну версію сторінки та зберігає активний розділ.
- Підписи послуг перекладаються, але значення полів форми залишаються сумісними з незміненою Netlify Function.

Netlify
- Netlify збирає статичні файли командою node scripts/build.mjs у dist/ без встановлення залежностей.
- Публікується лише dist/; вихідний код функцій залишається поза publish directory.
- Netlify Functions зберігаються у netlify/functions.
- Функція заявки: /.netlify/functions/send-telegram
- Додайте TELEGRAM_BOT_TOKEN і TELEGRAM_CHAT_ID у змінні середовища Netlify зі scope Functions. Не зберігайте їх у файлах сайту.
- Для Production задайте production-бота й чат одержувача. Для Deploy Previews використовуйте окремі тестові значення та тестовий чат; не спрямовуйте Preview-заявки в production-чат. Якщо ізольованих значень немає, не виконуйте надсилання з Preview.
- Якщо використовуються Branch Deploys, задайте для цього контексту окремі тестові значення або не дозволяйте йому надсилати заявки.
- Після публікації перевірте журнал deploy: Netlify має підтвердити застосування rate limit для функції.

GitHub Pages
- Статичну версію можна публікувати з кореня репозиторію.
- GitHub Pages не запускає Netlify Functions. Форма надсилає заявку на Netlify endpoint.
- CORS дозволяє основний Netlify домен, deploy previews цього Netlify сайту та https://nadiaskripetc-eng.github.io.
- Для іншого домену додайте його origin до allowlist функції та перевірте CORS.
- Якщо GitHub Pages стане основним доменом, оновіть canonical, Open Graph URL, sitemap, robots.txt і CORS allowlist.

Перед релізом
- Переконайтеся, що TELEGRAM_BOT_TOKEN і TELEGRAM_CHAT_ID налаштовані в Netlify для контексту Functions, який публікується.
- Перевірте актуальність телефона, Telegram та email у index.html.
- Відправте контрольну заявку після підтвердження релізу та перевірте отримання в Telegram.

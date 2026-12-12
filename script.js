const fontStylesheet = document.querySelector('[data-async-fonts]');
if (fontStylesheet) {
  const enableFonts = () => {
    fontStylesheet.media = 'all';
  };
  if (fontStylesheet.sheet) {
    enableFonts();
  } else {
    fontStylesheet.addEventListener('load', enableFonts, { once: true });
  }
}

const burger = document.getElementById('burger');
const nav = document.getElementById('nav');

function setMenuOpen(open) {
  if (!burger || !nav) return;
  nav.classList.toggle('open', open);
  burger.setAttribute('aria-expanded', String(open));
  burger.setAttribute('aria-label', open ? 'Закрити меню' : 'Відкрити меню');
  burger.textContent = open ? '×' : '☰';
}

if (burger && nav) {
  burger.addEventListener('click', () => {
    setMenuOpen(burger.getAttribute('aria-expanded') !== 'true');
  });

  nav.querySelectorAll('a').forEach((link) => {
    link.addEventListener('click', () => setMenuOpen(false));
  });

  document.addEventListener('keydown', (event) => {
    if (event.key === 'Escape' && nav.classList.contains('open')) {
      setMenuOpen(false);
      burger.focus();
    }
  });

  document.addEventListener('click', (event) => {
    if (nav.classList.contains('open') && !event.target.closest('header')) {
      setMenuOpen(false);
    }
  });
}

document.querySelectorAll('[data-service]').forEach((link) => {
  link.addEventListener('click', () => {
    const select = document.getElementById('service');
    const wanted = link.dataset.service;
    if (select && Array.from(select.options).some((option) => option.value === wanted)) {
      select.value = wanted;
    }
  });
});

const form = document.getElementById('form');
if (form) {
  form.addEventListener('submit', async (event) => {
    event.preventDefault();

    const note = document.getElementById('note');
    const button = form.querySelector('[type="submit"]');
    const data = new FormData(form);
    const payload = {
      name: String(data.get('name') || '').trim(),
      contact: String(data.get('contact') || '').trim(),
      service: String(data.get('service') || '').trim(),
      message: String(data.get('message') || '').trim(),
      website: String(data.get('website') || '').trim(),
    };

    if (!payload.name || !payload.contact || !payload.service) {
      if (note) note.textContent = 'Заповніть ім’я, контакт і послугу.';
      return;
    }

    if (note) note.textContent = 'Надсилаємо заявку…';
    if (button) button.disabled = true;

    try {
      const functionUrl = typeof window !== 'undefined'
        && window.location.hostname === 'nadiaskripetc-eng.github.io'
        ? 'https://nova-web-site.netlify.app/.netlify/functions/send-telegram'
        : '/.netlify/functions/send-telegram';
      const response = await fetch(functionUrl, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(payload),
      });
      let result = {};
      try {
        result = await response.json();
      } catch {
        if (response.ok) {
          throw new Error('Сервер повернув неочікувану відповідь. Спробуйте пізніше.');
        }
      }

      if (!response.ok) {
        if (response.status === 429) {
          throw new Error('Забагато спроб. Спробуйте надіслати заявку трохи пізніше.');
        }
        const details = [];
        if (Number.isInteger(result.telegram_http_status)) {
          details.push(`HTTP Telegram ${result.telegram_http_status}`);
        }
        if (Number.isInteger(result.telegram_error_code)) {
          details.push(`код ${result.telegram_error_code}`);
        }
        if (typeof result.reason === 'string' && result.reason.trim()) {
          details.push(result.reason.trim());
        }
        const message = result.message || 'Не вдалося надіслати заявку. Спробуйте пізніше.';
        throw new Error(details.length ? `${message} (${details.join('; ')})` : message);
      }

      if (note) note.textContent = result.message || 'Дякуємо! Заявку надіслано. Я зв’яжуся з вами.';
      form.reset();
    } catch (error) {
      if (note) {
        note.textContent = error instanceof TypeError
          ? 'Не вдалося зв’язатися із сервером. Перевірте інтернет і спробуйте ще раз.'
          : (error.message || 'Помилка надсилання. Спробуйте пізніше.');
      }
    } finally {
      if (button) button.disabled = false;
    }
  });
}

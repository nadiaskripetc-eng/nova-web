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

const locale = document.documentElement?.lang || 'uk';
const formText = {
  uk: { menuOpen: 'Відкрити меню', menuClose: 'Закрити меню', required: 'Заповніть ім’я, контакт і послугу.', sending: 'Надсилаємо заявку…', unexpected: 'Сервер повернув неочікувану відповідь. Спробуйте пізніше.', rateLimit: 'Забагато спроб. Спробуйте надіслати заявку трохи пізніше.', network: 'Не вдалося зв’язатися із сервером. Перевірте інтернет і спробуйте ще раз.', generic: 'Помилка надсилання. Спробуйте пізніше.', success: 'Дякуємо! Заявку надіслано. Я зв’яжуся з вами.', failure: 'Не вдалося надіслати заявку. Спробуйте пізніше.', telegramHttp: 'HTTP Telegram', code: 'код' },
  en: { menuOpen: 'Open menu', menuClose: 'Close menu', required: 'Enter your name, contact details and service.', sending: 'Sending your inquiry…', unexpected: 'The server returned an unexpected response. Please try again later.', rateLimit: 'Too many attempts. Please try again shortly.', network: 'Could not reach the server. Check your connection and try again.', generic: 'Could not send the inquiry. Please try again later.', success: 'Thank you! Your inquiry has been sent. I will get back to you.', failure: 'Could not send the inquiry to Telegram. Please try again later.', telegramHttp: 'Telegram HTTP', code: 'code' },
  de: { menuOpen: 'Menü öffnen', menuClose: 'Menü schließen', required: 'Bitte Name, Kontakt und Leistung angeben.', sending: 'Anfrage wird gesendet…', unexpected: 'Der Server hat eine unerwartete Antwort gesendet. Bitte später erneut versuchen.', rateLimit: 'Zu viele Versuche. Bitte versuchen Sie es später erneut.', network: 'Der Server ist nicht erreichbar. Prüfen Sie Ihre Verbindung und versuchen Sie es erneut.', generic: 'Die Anfrage konnte nicht gesendet werden. Bitte später erneut versuchen.', success: 'Vielen Dank! Ihre Anfrage wurde gesendet. Ich melde mich bei Ihnen.', failure: 'Die Anfrage konnte nicht an Telegram gesendet werden. Bitte später erneut versuchen.', telegramHttp: 'Telegram-HTTP', code: 'Code' },
  pl: { menuOpen: 'Otwórz menu', menuClose: 'Zamknij menu', required: 'Podaj imię, kontakt i wybierz usługę.', sending: 'Wysyłanie zapytania…', unexpected: 'Serwer zwrócił nieoczekiwaną odpowiedź. Spróbuj ponownie później.', rateLimit: 'Zbyt wiele prób. Spróbuj ponownie za chwilę.', network: 'Nie udało się połączyć z serwerem. Sprawdź połączenie i spróbuj ponownie.', generic: 'Nie udało się wysłać zapytania. Spróbuj ponownie później.', success: 'Dziękuję! Zapytanie zostało wysłane. Skontaktuję się z Tobą.', failure: 'Nie udało się wysłać zapytania do Telegrama. Spróbuj ponownie później.', telegramHttp: 'HTTP Telegrama', code: 'kod' },
  es: { menuOpen: 'Abrir menú', menuClose: 'Cerrar menú', required: 'Indica tu nombre, contacto y servicio.', sending: 'Enviando consulta…', unexpected: 'El servidor devolvió una respuesta inesperada. Inténtalo más tarde.', rateLimit: 'Demasiados intentos. Vuelve a probar dentro de un momento.', network: 'No se pudo conectar con el servidor. Comprueba tu conexión e inténtalo de nuevo.', generic: 'No se pudo enviar la consulta. Inténtalo más tarde.', success: '¡Gracias! Tu consulta se ha enviado. Me pondré en contacto contigo.', failure: 'No se pudo enviar la consulta a Telegram. Inténtalo más tarde.', telegramHttp: 'HTTP de Telegram', code: 'código' },
};

const apiMessages = {
  uk: {},
  en: {
    'Дякуємо! Заявку надіслано.': 'Thank you! Your inquiry has been sent.', 'Заповніть ім’я, контакт і послугу.': 'Enter your name, contact details and service.', 'Перевірте довжину заповнених полів.': 'Check the length of the fields.', 'Оберіть послугу зі списку.': 'Choose a service from the list.', 'Заявка завелика.': 'The inquiry is too large.', 'Некоректний формат заявки.': 'The inquiry format is invalid.', 'Не вдалося прочитати заявку.': 'The inquiry could not be read.', 'Налаштування бота відсутнє.': 'The messaging service is not configured.', 'Джерело запиту не дозволено.': 'This request source is not allowed.', 'Метод не підтримується.': 'This request method is not supported.', 'Очікується JSON або дані форми.': 'JSON or form data was expected.', 'Заявку надіслано. Після ознайомлення я відповім за вказаним контактом.': 'Your inquiry was sent. I will reply using the contact details provided.', 'Не вдалося зв’язатися з Telegram. Спробуйте пізніше.': 'Could not connect to Telegram. Please try again later.', 'Telegram не відповів упродовж 10 секунд.': 'Telegram did not respond within 10 seconds.', 'Telegram повернув неочікувану відповідь.': 'Telegram returned an unexpected response.', 'Не вдалося надіслати заявку в Telegram.': 'Could not send the inquiry to Telegram.', 'Перевищено час очікування відповіді Telegram.': 'The Telegram request timed out.', 'Мережева помилка під час звернення до Telegram.': 'A network error occurred while contacting Telegram.', 'Telegram повернув некоректну JSON-відповідь.': 'Telegram returned an invalid JSON response.', 'Telegram відхилив автентифікацію бота.': 'Telegram rejected the bot authentication.', 'Telegram не знайшов чат одержувача.': 'Telegram could not find the recipient chat.', 'Одержувач заблокував бота.': 'The recipient has blocked the bot.', 'Бот не може самостійно почати діалог із цим одержувачем.': 'The bot cannot start a conversation with this recipient.', 'Бот не має доступу до каналу.': 'The bot does not have access to the channel.', 'Боту бракує прав для надсилання повідомлень у цей чат.': 'The bot lacks permission to send messages in this chat.', 'Telegram отримав порожній текст повідомлення.': 'Telegram received an empty message.', 'Telegram відхилив надто довге повідомлення.': 'Telegram rejected a message that was too long.', 'Telegram тимчасово обмежив частоту запитів.': 'Telegram temporarily rate-limited requests.', 'Telegram відхилив параметри запиту.': 'Telegram rejected the request parameters.', 'Telegram заборонив надсилання в цей чат.': 'Telegram denied sending to this chat.', 'Telegram API відхилив запит.': 'The Telegram API rejected the request.',
  },
  de: {
    'Дякуємо! Заявку надіслано.': 'Vielen Dank! Ihre Anfrage wurde gesendet.', 'Заповніть ім’я, контакт і послугу.': 'Bitte Name, Kontakt und Leistung angeben.', 'Перевірте довжину заповнених полів.': 'Bitte prüfen Sie die Länge der Felder.', 'Оберіть послугу зі списку.': 'Bitte wählen Sie eine Leistung aus der Liste.', 'Заявка завелика.': 'Die Anfrage ist zu groß.', 'Некоректний формат заявки.': 'Das Anfrageformat ist ungültig.', 'Не вдалося прочитати заявку.': 'Die Anfrage konnte nicht gelesen werden.', 'Налаштування бота відсутнє.': 'Der Nachrichtendienst ist nicht konfiguriert.', 'Джерело запиту не дозволено.': 'Diese Anfragequelle ist nicht erlaubt.', 'Метод не підтримується.': 'Diese Anfragemethode wird nicht unterstützt.', 'Очікується JSON або дані форми.': 'JSON- oder Formulardaten wurden erwartet.', 'Заявку надіслано. Після ознайомлення я відповім за вказаним контактом.': 'Ihre Anfrage wurde gesendet. Ich antworte über die angegebenen Kontaktdaten.', 'Не вдалося зв’язатися з Telegram. Спробуйте пізніше.': 'Telegram ist nicht erreichbar. Bitte versuchen Sie es später erneut.', 'Telegram не відповів упродовж 10 секунд.': 'Telegram hat innerhalb von 10 Sekunden nicht geantwortet.', 'Telegram повернув неочікувану відповідь.': 'Telegram hat eine unerwartete Antwort zurückgegeben.', 'Не вдалося надіслати заявку в Telegram.': 'Die Anfrage konnte nicht an Telegram gesendet werden.', 'Перевищено час очікування відповіді Telegram.': 'Die Telegram-Anfrage hat das Zeitlimit überschritten.', 'Мережева помилка під час звернення до Telegram.': 'Beim Aufruf von Telegram ist ein Netzwerkfehler aufgetreten.', 'Telegram повернув некоректну JSON-відповідь.': 'Telegram hat eine ungültige JSON-Antwort zurückgegeben.', 'Telegram відхилив автентифікацію бота.': 'Telegram hat die Bot-Authentifizierung abgelehnt.', 'Telegram не знайшов чат одержувача.': 'Telegram konnte den Empfänger-Chat nicht finden.', 'Одержувач заблокував бота.': 'Der Empfänger hat den Bot blockiert.', 'Бот не може самостійно почати діалог із цим одержувачем.': 'Der Bot kann keine Unterhaltung mit diesem Empfänger beginnen.', 'Бот не має доступу до каналу.': 'Der Bot hat keinen Zugriff auf den Kanal.', 'Боту бракує прав для надсилання повідомлень у цей чат.': 'Dem Bot fehlen die Rechte, um Nachrichten in diesem Chat zu senden.', 'Telegram отримав порожній текст повідомлення.': 'Telegram hat eine leere Nachricht erhalten.', 'Telegram відхилив надто довге повідомлення.': 'Telegram hat eine zu lange Nachricht abgelehnt.', 'Telegram тимчасово обмежив частоту запитів.': 'Telegram hat die Anfragehäufigkeit vorübergehend begrenzt.', 'Telegram відхилив параметри запиту.': 'Telegram hat die Anfrageparameter abgelehnt.', 'Telegram заборонив надсилання в цей чат.': 'Telegram hat das Senden an diesen Chat untersagt.', 'Telegram API відхилив запит.': 'Die Telegram API hat die Anfrage abgelehnt.',
  },
  pl: {
    'Дякуємо! Заявку надіслано.': 'Dziękuję! Zapytanie zostało wysłane.', 'Заповніть ім’я, контакт і послугу.': 'Podaj imię, kontakt i wybierz usługę.', 'Перевірте довжину заповнених полів.': 'Sprawdź długość wypełnionych pól.', 'Оберіть послугу зі списку.': 'Wybierz usługę z listy.', 'Заявка завелика.': 'Zapytanie jest zbyt duże.', 'Некоректний формат заявки.': 'Format zapytania jest nieprawidłowy.', 'Не вдалося прочитати заявку.': 'Nie udało się odczytać zapytania.', 'Налаштування бота відсутнє.': 'Usługa wiadomości nie jest skonfigurowana.', 'Джерело запиту не дозволено.': 'To źródło zapytania jest niedozwolone.', 'Метод не підтримується.': 'Ta metoda zapytania nie jest obsługiwana.', 'Очікується JSON або дані форми.': 'Oczekiwano danych JSON lub formularza.', 'Заявку надіслано. Після ознайомлення я відповім за вказаним контактом.': 'Zapytanie zostało wysłane. Odpowiem na podane dane kontaktowe.', 'Не вдалося зв’язатися з Telegram. Спробуйте пізніше.': 'Nie udało się połączyć z Telegramem. Spróbuj później.', 'Telegram не відповів упродовж 10 секунд.': 'Telegram nie odpowiedział w ciągu 10 sekund.', 'Telegram повернув неочікувану відповідь.': 'Telegram zwrócił nieoczekiwaną odpowiedź.', 'Не вдалося надіслати заявку в Telegram.': 'Nie udało się wysłać zapytania do Telegrama.', 'Перевищено час очікування відповіді Telegram.': 'Przekroczono czas oczekiwania na odpowiedź Telegrama.', 'Мережева помилка під час звернення до Telegram.': 'Wystąpił błąd sieci podczas połączenia z Telegramem.', 'Telegram повернув некоректну JSON-відповідь.': 'Telegram zwrócił nieprawidłową odpowiedź JSON.', 'Telegram відхилив автентифікацію бота.': 'Telegram odrzucił uwierzytelnienie bota.', 'Telegram не знайшов чат одержувача.': 'Telegram nie znalazł czatu odbiorcy.', 'Одержувач заблокував бота.': 'Odbiorca zablokował bota.', 'Бот не може самостійно почати діалог із цим одержувачем.': 'Bot nie może sam rozpocząć rozmowy z tym odbiorcą.', 'Бот не має доступу до каналу.': 'Bot nie ma dostępu do kanału.', 'Боту бракує прав для надсилання повідомлень у цей чат.': 'Bot nie ma uprawnień do wysyłania wiadomości na tym czacie.', 'Telegram отримав порожній текст повідомлення.': 'Telegram otrzymał pustą wiadomość.', 'Telegram відхилив надто довге повідомлення.': 'Telegram odrzucił zbyt długą wiadomość.', 'Telegram тимчасово обмежив частоту запитів.': 'Telegram tymczasowo ograniczył liczbę zapytań.', 'Telegram відхилив параметри запиту.': 'Telegram odrzucił parametry zapytania.', 'Telegram заборонив надсилання в цей чат.': 'Telegram zabronił wysyłania wiadomości na ten czat.', 'Telegram API відхилив запит.': 'API Telegrama odrzuciło zapytanie.',
  },
  es: {
    'Дякуємо! Заявку надіслано.': '¡Gracias! La consulta se ha enviado.', 'Заповніть ім’я, контакт і послугу.': 'Indica tu nombre, contacto y servicio.', 'Перевірте довжину заповнених полів.': 'Comprueba la longitud de los campos.', 'Оберіть послугу зі списку.': 'Elige un servicio de la lista.', 'Заявка завелика.': 'La consulta es demasiado grande.', 'Некоректний формат заявки.': 'El formato de la consulta no es válido.', 'Не вдалося прочитати заявку.': 'No se pudo leer la consulta.', 'Налаштування бота відсутнє.': 'El servicio de mensajería no está configurado.', 'Джерело запиту не дозволено.': 'Este origen de consulta no está permitido.', 'Метод не підтримується.': 'Este método de solicitud no está permitido.', 'Очікується JSON або дані форми.': 'Se esperaban datos JSON o del formulario.', 'Заявку надіслано. Після ознайомлення я відповім за вказаним контактом.': 'La consulta se ha enviado. Responderé a través del contacto indicado.', 'Не вдалося зв’язатися з Telegram. Спробуйте пізніше.': 'No se pudo conectar con Telegram. Inténtalo más tarde.', 'Telegram не відповів упродовж 10 секунд.': 'Telegram no respondió en 10 segundos.', 'Telegram повернув неочікувану відповідь.': 'Telegram devolvió una respuesta inesperada.', 'Не вдалося надіслати заявку в Telegram.': 'No se pudo enviar la consulta a Telegram.', 'Перевищено час очікування відповіді Telegram.': 'La solicitud a Telegram agotó el tiempo de espera.', 'Мережева помилка під час звернення до Telegram.': 'Se produjo un error de red al contactar con Telegram.', 'Telegram повернув некоректну JSON-відповідь.': 'Telegram devolvió una respuesta JSON no válida.', 'Telegram відхилив автентифікацію бота.': 'Telegram rechazó la autenticación del bot.', 'Telegram не знайшов чат одержувача.': 'Telegram no encontró el chat del destinatario.', 'Одержувач заблокував бота.': 'El destinatario ha bloqueado el bot.', 'Бот не може самостійно почати діалог із цим одержувачем.': 'El bot no puede iniciar una conversación con este destinatario.', 'Бот не має доступу до каналу.': 'El bot no tiene acceso al canal.', 'Боту бракує прав для надсилання повідомлень у цей чат.': 'El bot no tiene permiso para enviar mensajes a este chat.', 'Telegram отримав порожній текст повідомлення.': 'Telegram recibió un mensaje vacío.', 'Telegram відхилив надто довге повідомлення.': 'Telegram rechazó un mensaje demasiado largo.', 'Telegram тимчасово обмежив частоту запитів.': 'Telegram ha limitado temporalmente la frecuencia de solicitudes.', 'Telegram відхилив параметри запиту.': 'Telegram rechazó los parámetros de la solicitud.', 'Telegram заборонив надсилання в цей чат.': 'Telegram no permite enviar mensajes a este chat.', 'Telegram API відхилив запит.': 'La API de Telegram rechazó la solicitud.',
  },
};

function localizeApiMessage(value) {
  if (locale === 'uk') return value;
  return apiMessages[locale]?.[value] || '';
}

const messages = formText[locale] || formText.uk;

const burger = document.getElementById('burger');
const nav = document.getElementById('nav');

function setMenuOpen(open) {
  if (!burger || !nav) return;
  nav.classList.toggle('open', open);
  burger.setAttribute('aria-expanded', String(open));
  burger.setAttribute('aria-label', open ? messages.menuClose : messages.menuOpen);
  burger.textContent = open ? '×' : '☰';
}

document.querySelectorAll('.language-switcher a').forEach((link) => {
  link.addEventListener('click', (event) => {
    if (!window.location.hash) return;
    event.preventDefault();
    const destination = new URL(link.href, window.location.href);
    destination.hash = window.location.hash;
    window.location.assign(destination.href);
  });
});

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
      if (note) note.textContent = messages.required;
      return;
    }

    if (note) note.textContent = messages.sending;
    if (button) button.disabled = true;

    try {
      const host = typeof window === 'undefined' ? '' : window.location.hostname;
      const isNetlifyPreview = /^(?:deploy-preview-\d+|[a-z0-9][a-z0-9-]*)--nova-web-site\.netlify\.app$/i.test(host);
      const functionUrl = host === 'nadiaskripetc-eng.github.io'
        ? 'https://nova-web-site.netlify.app/.netlify/functions/send-telegram'
        : isNetlifyPreview
          ? '/.netlify/functions/send-telegram-preview'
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
          throw new Error(messages.unexpected);
        }
      }

      if (!response.ok) {
        if (response.status === 429) {
          throw new Error(messages.rateLimit);
        }
        const details = [];
        if (Number.isInteger(result.telegram_http_status)) {
          details.push(`${messages.telegramHttp} ${result.telegram_http_status}`);
        }
        if (Number.isInteger(result.telegram_error_code)) {
          details.push(`${messages.code} ${result.telegram_error_code}`);
        }
        const safeReason = typeof result.reason === 'string' ? localizeApiMessage(result.reason.trim()) : '';
        if (safeReason) {
          details.push(safeReason);
        }
        const message = localizeApiMessage(result.message) || messages.failure;
        throw new Error(details.length ? `${message} (${details.join('; ')})` : message);
      }

      if (note) note.textContent = localizeApiMessage(result.message) || messages.success;
      form.reset();
    } catch (error) {
      if (note) {
        note.textContent = error instanceof TypeError
          ? messages.network
          : (error.message || messages.generic);
      }
    } finally {
      if (button) button.disabled = false;
    }
  });
}

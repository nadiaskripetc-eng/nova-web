const PREVIEW_ORIGIN_PATTERN = /^https:\/\/(?:deploy-preview-\d+|[a-z0-9][a-z0-9-]*)--nova-web-site\.netlify\.app$/i;

const ALLOWED_SERVICES = new Set([
  'Сайт-візитка',
  'Landing Page',
  'Сайт для бізнесу',
  'Інтернет-магазин',
  'Редизайн сайту',
  'SEO-підготовка',
  'Підтримка сайту',
  'Інше',
]);

const MAX_REQUEST_BYTES = 8 * 1024;

function response(status, message, headers, details = {}) {
  return new Response(JSON.stringify({ message, ...details }), { status, headers });
}

function safeTelegramErrorDescription(description, errorCode) {
  const normalized = typeof description === 'string'
    ? description.replace(/[\u0000-\u001f\u007f-\u009f]/g, ' ').replace(/\s+/g, ' ').trim().toLowerCase()
    : '';

  const knownReasons = new Map([
    ['unauthorized', 'Telegram відхилив автентифікацію бота.'],
    ['bad request: chat not found', 'Telegram не знайшов чат одержувача.'],
    ['forbidden: bot was blocked by the user', 'Одержувач заблокував бота.'],
    ["forbidden: bot can't initiate conversation with a user", 'Бот не може самостійно почати діалог із цим одержувачем.'],
    ['forbidden: bot is not a member of the channel chat', 'Бот не має доступу до каналу.'],
    ['bad request: not enough rights to send text messages to the chat', 'Боту бракує прав для надсилання повідомлень у цей чат.'],
    ['bad request: message text is empty', 'Telegram отримав порожній текст повідомлення.'],
    ['bad request: message is too long', 'Telegram відхилив надто довге повідомлення.'],
  ]);
  if (knownReasons.has(normalized)) return knownReasons.get(normalized);
  if (/^too many requests(?:\s*:\s*retry after \d+)?$/.test(normalized)) {
    return 'Telegram тимчасово обмежив частоту запитів.';
  }

  switch (errorCode) {
    case 400: return 'Telegram відхилив параметри запиту.';
    case 401: return 'Telegram відхилив автентифікацію бота.';
    case 403: return 'Telegram заборонив надсилання в цей чат.';
    case 429: return 'Telegram тимчасово обмежив частоту запитів.';
    default: return 'Telegram API відхилив запит.';
  }
}

function logTelegramResult({ httpStatus, telegramOk, errorCode, errorDescription }) {
  const fields = { httpStatus, telegramOk, errorCode, errorDescription };
  if (telegramOk && Number.isInteger(httpStatus) && httpStatus >= 200 && httpStatus < 300) {
    console.info('[send-telegram] Telegram API result', fields);
  } else {
    console.warn('[send-telegram] Telegram API result', fields);
  }
}

export default async (request) => {
  const origin = request.headers.get('origin') || '';
  const requestUrl = new URL(request.url);
  const isNetlifyPreviewHost = PREVIEW_ORIGIN_PATTERN.test(requestUrl.origin);
  const isNetlifyPreviewOrigin = PREVIEW_ORIGIN_PATTERN.test(origin) && origin === requestUrl.origin;
  const allowedOrigin = isNetlifyPreviewHost && isNetlifyPreviewOrigin ? origin : '';
  const headers = {
    'Content-Type': 'application/json; charset=utf-8',
    'Cache-Control': 'no-store',
    'Content-Security-Policy': "default-src 'none'; base-uri 'none'; frame-ancestors 'none'",
    'Permissions-Policy': 'camera=(), microphone=(), geolocation=()',
    'Referrer-Policy': 'no-referrer',
    'X-Content-Type-Options': 'nosniff',
    'X-Frame-Options': 'DENY',
    'Access-Control-Allow-Methods': 'POST, OPTIONS',
    'Access-Control-Allow-Headers': 'Content-Type',
    'Access-Control-Max-Age': '86400',
    Vary: 'Origin',
  };
  if (allowedOrigin) headers['Access-Control-Allow-Origin'] = allowedOrigin;

  if (request.method === 'OPTIONS') {
    return new Response(null, { status: allowedOrigin ? 204 : 403, headers });
  }
  if (!allowedOrigin) return response(403, 'Джерело запиту не дозволено.', headers);
  if (request.method !== 'POST') return response(405, 'Метод не підтримується.', headers);

  const contentType = request.headers.get('content-type') || '';
  const isJsonContentType = /^application\/json(?:\s*;|$)/i.test(contentType);
  const isFormContentType = /^application\/x-www-form-urlencoded(?:\s*;|$)/i.test(contentType);
  if (!isJsonContentType && !isFormContentType) {
    return response(415, 'Очікується JSON або дані форми.', headers);
  }

  let rawBody;
  try {
    rawBody = await request.text();
  } catch {
    return response(400, 'Не вдалося прочитати заявку.', headers);
  }
  if (new TextEncoder().encode(rawBody).byteLength > MAX_REQUEST_BYTES) {
    return response(413, 'Заявка завелика.', headers);
  }

  let data;
  try {
    data = isJsonContentType
      ? JSON.parse(rawBody)
      : Object.fromEntries(new URLSearchParams(rawBody));
  } catch {
    return response(400, 'Некоректний формат заявки.', headers);
  }
  if (!data || typeof data !== 'object' || Array.isArray(data)) {
    return response(400, 'Некоректний формат заявки.', headers);
  }

  // Honeypot: silently accept the request so basic bots do not learn the rule.
  if (typeof data.website === 'string' && data.website.trim()) {
    return response(200, 'Дякуємо! Заявку надіслано.', headers);
  }

  const name = typeof data.name === 'string' ? data.name.trim() : '';
  const contact = typeof data.contact === 'string' ? data.contact.trim() : '';
  const service = typeof data.service === 'string' ? data.service.trim() : '';
  const message = typeof data.message === 'string' ? data.message.trim() : '';

  if (!name || !contact || !service) {
    return response(400, 'Заповніть ім’я, контакт і послугу.', headers);
  }
  if (name.length > 100 || contact.length > 150 || message.length > 1500) {
    return response(400, 'Перевірте довжину заповнених полів.', headers);
  }
  if (!ALLOWED_SERVICES.has(service)) {
    return response(400, 'Оберіть послугу зі списку.', headers);
  }

  const token = typeof process.env.TELEGRAM_BOT_TOKEN === 'string'
    ? process.env.TELEGRAM_BOT_TOKEN.trim()
    : '';
  const chatId = typeof process.env.TELEGRAM_CHAT_ID === 'string'
    ? process.env.TELEGRAM_CHAT_ID.trim()
    : '';
  const tokenPresent = Boolean(token);
  const chatIdPresent = Boolean(chatId);
  const chatIdFormatValid = chatIdPresent && /^-?\d+$/.test(chatId);
  console.info('[send-telegram] configuration flags', {
    tokenPresent,
    chatIdPresent,
    chatIdFormatValid,
  });

  if (!tokenPresent || !chatIdPresent || !chatIdFormatValid) {
    return response(500, 'Налаштування бота відсутнє.', headers);
  }

  const text = [
    '🔔 Нова заявка NOVA WEB',
    '',
    `Ім’я: ${name}`,
    `Контакт: ${contact}`,
    `Послуга: ${service}`,
    `Повідомлення: ${message || '—'}`,
  ].join('\n');

  let telegramResponse;
  try {
    telegramResponse = await fetch(`https://api.telegram.org/bot${token}/sendMessage`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ chat_id: chatId, text }),
      signal: AbortSignal.timeout(10000),
    });
  } catch (error) {
    const timedOut = error?.name === 'TimeoutError' || error?.name === 'AbortError';
    const errorDescription = timedOut ? 'timeout' : 'network error';
    logTelegramResult({
      httpStatus: null,
      telegramOk: false,
      errorCode: null,
      errorDescription,
    });
    return response(
      502,
      timedOut ? 'Telegram не відповів упродовж 10 секунд.' : 'Не вдалося зв’язатися з Telegram. Спробуйте пізніше.',
      headers,
      { reason: timedOut ? 'Перевищено час очікування відповіді Telegram.' : 'Мережева помилка під час звернення до Telegram.' },
    );
  }

  let telegramResult;
  try {
    telegramResult = await telegramResponse.json();
  } catch {
    const errorDescription = 'invalid JSON response';
    logTelegramResult({
      httpStatus: telegramResponse.status,
      telegramOk: false,
      errorCode: null,
      errorDescription,
    });
    return response(502, 'Telegram повернув неочікувану відповідь.', headers, {
      telegram_http_status: telegramResponse.status,
      telegram_ok: false,
      reason: 'Telegram повернув некоректну JSON-відповідь.',
    });
  }
  const telegramOk = telegramResult?.ok === true;
  const errorCode = Number.isInteger(telegramResult?.error_code) ? telegramResult.error_code : null;
  const errorDescription = telegramOk
    ? null
    : safeTelegramErrorDescription(telegramResult?.description, errorCode);
  logTelegramResult({
    httpStatus: telegramResponse.status,
    telegramOk,
    errorCode,
    errorDescription,
  });

  if (!telegramResponse.ok || !telegramOk) {
    const reason = errorDescription || `Telegram повернув HTTP ${telegramResponse.status} без успішного підтвердження.`;
    return response(502, 'Не вдалося надіслати заявку в Telegram.', headers, {
      telegram_http_status: telegramResponse.status,
      telegram_ok: telegramOk,
      telegram_error_code: errorCode,
      reason,
    });
  }

  return response(200, 'Заявку надіслано. Після ознайомлення я відповім за вказаним контактом.', headers);
};

export const config = {
  path: '/.netlify/functions/send-telegram-preview',
  rateLimit: {
    windowLimit: 10,
    windowSize: 60,
    aggregateBy: ['ip', 'domain'],
  },
};

const ALLOWED_ORIGINS = [
  'https://nova-web-site.netlify.app',
  'https://nadiaskripetc-eng.github.io',
];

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

function response(status, message, headers) {
  return new Response(JSON.stringify({ message }), { status, headers });
}

export default async (request) => {
  const origin = request.headers.get('origin') || '';
  const isNetlifyPreviewOrigin = /^https:\/\/(?:deploy-preview-\d+|[a-z0-9][a-z0-9-]*)--nova-web-site\.netlify\.app$/i.test(origin);
  const allowedOrigin = ALLOWED_ORIGINS.includes(origin) || isNetlifyPreviewOrigin ? origin : '';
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
  } catch {
    return response(502, 'Не вдалося зв’язатися з Telegram. Спробуйте пізніше.', headers);
  }

  let telegramResult;
  try {
    telegramResult = await telegramResponse.json();
  } catch {
    return response(502, 'Telegram повернув неочікувану відповідь.', headers);
  }
  if (!telegramResponse.ok || telegramResult?.ok !== true) {
    return response(502, 'Не вдалося надіслати заявку в Telegram.', headers);
  }

  return response(200, 'Заявку надіслано. Після ознайомлення я відповім за вказаним контактом.', headers);
};

export const config = {
  path: '/.netlify/functions/send-telegram',
  rateLimit: {
    windowLimit: 10,
    windowSize: 60,
    aggregateBy: ['ip', 'domain'],
  },
};

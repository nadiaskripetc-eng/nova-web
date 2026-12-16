import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import test from 'node:test';
import { runInNewContext } from 'node:vm';
import handler, { config } from '../netlify/functions/send-telegram-preview.mjs';

const PREVIEW_ORIGIN = 'https://deploy-preview-1--nova-web-site.netlify.app';
const FUNCTION_URL = `${PREVIEW_ORIGIN}/.netlify/functions/send-telegram-preview`;
const payload = {
  name: 'TEST NOVA WEB',
  contact: 'test@example.invalid',
  service: 'Landing Page',
  message: 'Synthetic test payload',
  website: '',
};
const savedEnv = {
  TELEGRAM_BOT_TOKEN: process.env.TELEGRAM_BOT_TOKEN,
  TELEGRAM_CHAT_ID: process.env.TELEGRAM_CHAT_ID,
};
const originalFetch = globalThis.fetch;
const originalInfo = console.info;
const originalWarn = console.warn;
let logs;

function request(body = payload, method = 'POST', origin = PREVIEW_ORIGIN, url = FUNCTION_URL) {
  return new Request(url, {
    method,
    headers: { origin, 'content-type': 'application/json' },
    ...(method === 'POST' ? { body: JSON.stringify(body) } : {}),
  });
}

function configureEnv(token = 'mock-token-placeholder', chatId = '42') {
  if (token === undefined) delete process.env.TELEGRAM_BOT_TOKEN;
  else process.env.TELEGRAM_BOT_TOKEN = token;
  if (chatId === undefined) delete process.env.TELEGRAM_CHAT_ID;
  else process.env.TELEGRAM_CHAT_ID = chatId;
}

function captureLog(level, label, fields) {
  logs.push({ level, label, fields });
}

test('send-telegram Function and frontend report safe API diagnostics', async (t) => {
  console.info = (...args) => captureLog('info', ...args);
  console.warn = (...args) => captureLog('warn', ...args);
  logs = [];

  try {
    await t.test('success logs status and returns success only after Telegram ok', async () => {
      configureEnv(' mock-token-placeholder ', ' 42 ');
      let sentBody;
      globalThis.fetch = async (_url, options) => {
        sentBody = JSON.parse(options.body);
        return new Response(JSON.stringify({ ok: true, result: { message_id: 1 } }), { status: 200 });
      };

      const result = await handler(request());
      assert.equal(result.status, 200);
      assert.equal(sentBody.chat_id, '42');
      assert.match(sentBody.text, /TEST NOVA WEB/);
      assert.deepEqual(logs.at(-1), {
        level: 'info',
        label: '[send-telegram] Telegram API result',
        fields: { httpStatus: 200, telegramOk: true, errorCode: null, errorDescription: null },
      });
    });

    await t.test('Telegram error returns HTTP status, code and allowlisted safe reason', async () => {
      configureEnv();
      globalThis.fetch = async () => new Response(JSON.stringify({
        ok: false,
        error_code: 400,
        description: 'Bad Request: chat not found',
      }), { status: 400 });

      const result = await handler(request());
      const body = await result.json();
      assert.equal(result.status, 502);
      assert.equal(body.telegram_http_status, 400);
      assert.equal(body.telegram_ok, false);
      assert.equal(body.telegram_error_code, 400);
      assert.equal(body.reason, 'Telegram не знайшов чат одержувача.');
      assert.deepEqual(logs.at(-1).fields, {
        httpStatus: 400,
        telegramOk: false,
        errorCode: 400,
        errorDescription: 'Telegram не знайшов чат одержувача.',
      });
    });

    await t.test('unknown API text is not echoed into logs or frontend response', async () => {
      const sensitiveValues = ['mock-token-placeholder', '42', payload.name, payload.contact, payload.message];
      configureEnv();
      globalThis.fetch = async () => new Response(JSON.stringify({
        ok: false,
        error_code: 400,
        description: `Bad Request: ${sensitiveValues.join(' ')}`,
      }), { status: 200 });

      const result = await handler(request());
      const body = await result.json();
      const diagnostic = JSON.stringify({ body, logs: logs.at(-1) });
      for (const value of sensitiveValues) assert.equal(diagnostic.includes(value), false);
      assert.equal(body.telegram_error_code, 400);
      assert.equal(body.reason, 'Telegram відхилив параметри запиту.');
    });

    await t.test('HTTP failure is logged even if JSON says ok', async () => {
      configureEnv();
      globalThis.fetch = async () => new Response(JSON.stringify({ ok: true }), { status: 502 });
      const result = await handler(request());
      const body = await result.json();
      assert.equal(result.status, 502);
      assert.equal(body.telegram_http_status, 502);
      assert.equal(body.telegram_ok, true);
      assert.match(body.reason, /HTTP 502/);
      assert.deepEqual(logs.at(-1).fields, {
        httpStatus: 502,
        telegramOk: true,
        errorCode: null,
        errorDescription: null,
      });
    });

    await t.test('network failure is distinguished without logging exception details', async () => {
      configureEnv();
      globalThis.fetch = async () => { throw new TypeError('network failure with sensitive request data'); };
      const result = await handler(request());
      const body = await result.json();
      assert.equal(result.status, 502);
      assert.equal(body.reason, 'Мережева помилка під час звернення до Telegram.');
      assert.deepEqual(logs.at(-1).fields, {
        httpStatus: null,
        telegramOk: false,
        errorCode: null,
        errorDescription: 'network error',
      });
      assert.equal(JSON.stringify(logs.at(-1)).includes('sensitive request data'), false);
    });

    await t.test('timeout is distinguished from network failure', async () => {
      configureEnv();
      const timeout = new Error('timeout with sensitive request data');
      timeout.name = 'TimeoutError';
      globalThis.fetch = async () => { throw timeout; };
      const result = await handler(request());
      const body = await result.json();
      assert.equal(result.status, 502);
      assert.equal(body.reason, 'Перевищено час очікування відповіді Telegram.');
      assert.equal(logs.at(-1).fields.errorDescription, 'timeout');
      assert.equal(JSON.stringify(logs.at(-1)).includes('sensitive request data'), false);
    });

    await t.test('malformed Telegram JSON is diagnosed without echoing body', async () => {
      configureEnv();
      globalThis.fetch = async () => new Response('private response body', { status: 502 });
      const result = await handler(request());
      const body = await result.json();
      assert.equal(result.status, 502);
      assert.equal(body.telegram_http_status, 502);
      assert.equal(body.reason, 'Telegram повернув некоректну JSON-відповідь.');
      assert.equal(JSON.stringify(logs.at(-1)).includes('private response body'), false);
    });

    await t.test('frontend displays only the safe Function reason', async () => {
      const script = await readFile(new URL('../script.js', import.meta.url), 'utf8');
      const note = { textContent: '' };
      const button = { disabled: false };
      let submitHandler;
      let requestedUrl;
      const form = {
        addEventListener(type, callback) { if (type === 'submit') submitHandler = callback; },
        querySelector() { return button; },
        reset() {},
      };
      const document = {
        querySelector() { return null; },
        querySelectorAll() { return []; },
        getElementById(id) { return id === 'form' ? form : id === 'note' ? note : null; },
      };
      class MockFormData { get(name) { return payload[name] ?? ''; } }
      const fetch = async (url) => {
        requestedUrl = url;
        return new Response(JSON.stringify({
          message: 'Не вдалося надіслати заявку в Telegram.',
          telegram_http_status: 400,
          telegram_ok: false,
          telegram_error_code: 400,
          reason: 'Telegram не знайшов чат одержувача.',
        }), { status: 502 });
      };
      runInNewContext(script, {
        document,
        window: { location: { hostname: 'deploy-preview-1--nova-web-site.netlify.app' } },
        FormData: MockFormData,
        fetch,
        Response,
        Error,
        TypeError,
      });
      await submitHandler({ preventDefault() {} });
      assert.equal(requestedUrl, '/.netlify/functions/send-telegram-preview');
      assert.match(note.textContent, /HTTP Telegram 400/);
      assert.match(note.textContent, /код 400/);
      assert.match(note.textContent, /Telegram не знайшов чат одержувача/);
      assert.equal(button.disabled, false);
    });

    await t.test('Preview Function rejects Production hosts and mismatched Preview origins', async () => {
      const productionHost = request(
        payload,
        'POST',
        'https://nova-web-site.netlify.app',
        'https://nova-web-site.netlify.app/.netlify/functions/send-telegram-preview',
      );
      const otherPreviewOrigin = request(payload, 'POST', 'https://deploy-preview-2--nova-web-site.netlify.app');
      const productionResult = await handler(productionHost);
      const mismatchedPreviewResult = await handler(otherPreviewOrigin);
      assert.equal(productionResult.status, 403);
      assert.equal(mismatchedPreviewResult.status, 403);
    });

    await t.test('Production frontend continues to use the original Function endpoint', async () => {
      const script = await readFile(new URL('../script.js', import.meta.url), 'utf8');
      const note = { textContent: '' };
      const button = { disabled: false };
      let submitHandler;
      let requestedUrl;
      const form = {
        addEventListener(type, callback) { if (type === 'submit') submitHandler = callback; },
        querySelector() { return button; },
        reset() {},
      };
      const document = {
        querySelector() { return null; },
        querySelectorAll() { return []; },
        getElementById(id) { return id === 'form' ? form : id === 'note' ? note : null; },
      };
      class MockFormData { get(name) { return payload[name] ?? ''; } }
      const fetch = async (url) => {
        requestedUrl = url;
        return new Response(JSON.stringify({ message: 'Заявку успішно надіслано!' }), { status: 200 });
      };
      runInNewContext(script, {
        document,
        window: { location: { hostname: 'nova-web-site.netlify.app' } },
        FormData: MockFormData,
        fetch,
        Response,
        Error,
        TypeError,
      });
      await submitHandler({ preventDefault() {} });
      assert.equal(requestedUrl, '/.netlify/functions/send-telegram');
      assert.equal(note.textContent, 'Заявку успішно надіслано!');
    });

    await t.test('rate limit and CORS preflight remain intact', async () => {
      assert.equal(config.rateLimit.windowLimit, 10);
      assert.equal(config.rateLimit.windowSize, 60);
      assert.equal(config.path, '/.netlify/functions/send-telegram-preview');
      const result = await handler(request(undefined, 'OPTIONS'));
      assert.equal(result.status, 204);
      assert.equal(result.headers.get('access-control-allow-origin'), PREVIEW_ORIGIN);
    });
  } finally {
    if (savedEnv.TELEGRAM_BOT_TOKEN === undefined) delete process.env.TELEGRAM_BOT_TOKEN;
    else process.env.TELEGRAM_BOT_TOKEN = savedEnv.TELEGRAM_BOT_TOKEN;
    if (savedEnv.TELEGRAM_CHAT_ID === undefined) delete process.env.TELEGRAM_CHAT_ID;
    else process.env.TELEGRAM_CHAT_ID = savedEnv.TELEGRAM_CHAT_ID;
    globalThis.fetch = originalFetch;
    console.info = originalInfo;
    console.warn = originalWarn;
  }
});

test('frontend localizes a mocked Telegram failure without sending a request', async () => {
  const script = await readFile(new URL('../script.js', import.meta.url), 'utf8');
  const expectedReasons = {
    uk: 'Telegram не знайшов чат одержувача.',
    en: 'Telegram could not find the recipient chat.',
    de: 'Telegram konnte den Empfänger-Chat nicht finden.',
    pl: 'Telegram nie znalazł czatu odbiorcy.',
    es: 'Telegram no encontró el chat del destinatario.',
  };

  for (const [lang, expectedReason] of Object.entries(expectedReasons)) {
    const note = { textContent: '' };
    const button = { disabled: false };
    let submitHandler;
    const form = {
      addEventListener(type, callback) { if (type === 'submit') submitHandler = callback; },
      querySelector() { return button; },
      reset() {},
    };
    const document = {
      documentElement: { lang },
      querySelector() { return null; },
      querySelectorAll() { return []; },
      getElementById(id) { return id === 'form' ? form : id === 'note' ? note : null; },
    };
    class MockFormData { get(name) { return payload[name] ?? ''; } }
    const fetch = async () => new Response(JSON.stringify({
      message: 'Не вдалося надіслати заявку в Telegram.',
      telegram_http_status: 400,
      telegram_ok: false,
      telegram_error_code: 400,
      reason: 'Telegram не знайшов чат одержувача.',
    }), { status: 502 });

    runInNewContext(script, {
      document,
      window: { location: { hostname: 'deploy-preview-1--nova-web-site.netlify.app', hash: '' } },
      FormData: MockFormData,
      fetch,
      Response,
      Error,
      TypeError,
    });
    await submitHandler({ preventDefault() {} });
    assert.ok(note.textContent.includes(expectedReason), `${lang} should show its localized server reason`);
    assert.ok(note.textContent.includes('400'));
    if (lang !== 'uk') assert.doesNotMatch(note.textContent, /Telegram не знайшов чат/);
  }
});

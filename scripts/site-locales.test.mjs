import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import test from 'node:test';

const baseUrl = 'https://nova-web-site.netlify.app';
const locales = [
  { code: 'uk', path: '/', title: 'NOVA WEB — Landing Page, сайти для бізнесу та магазини' },
  { code: 'en', path: '/en/', title: 'NOVA WEB — Websites for Small Businesses | Landing Pages &amp; Online Stores' },
  { code: 'de', path: '/de/', title: 'NOVA WEB — Websites für kleine Unternehmen | Landingpages &amp; Onlineshops' },
  { code: 'pl', path: '/pl/', title: 'NOVA WEB — Strony internetowe dla małych firm | Landing page i sklepy' },
  { code: 'es', path: '/es/', title: 'NOVA WEB — Sitios web para pequeñas empresas | Landing pages y tiendas' },
];

async function pageFor(locale) {
  const file = locale.code === 'uk' ? 'dist/index.html' : `dist/${locale.code}/index.html`;
  return readFile(new URL(`../${file}`, import.meta.url), 'utf8');
}

test('all localized pages expose unique canonical URLs, language metadata and hreflang links', async () => {
  const canonicalUrls = new Set();
  for (const locale of locales) {
    const html = await pageFor(locale);
    assert.match(html, new RegExp(`<html lang="${locale.code}">`));
    assert.match(html, new RegExp(`<title>${locale.title.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')}</title>`));
    const canonical = `${baseUrl}${locale.path}`;
    assert.match(html, new RegExp(`<link rel="canonical" href="${canonical.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')}">`));
    canonicalUrls.add(canonical);
    assert.equal((html.match(/<h1\b/g) || []).length, 1);
    for (const alternate of locales) {
      assert.ok(html.includes(`hreflang="${alternate.code}" href="${baseUrl}${alternate.path}"`));
    }
    assert.ok(html.includes(`hreflang="x-default" href="${baseUrl}/"`));
  }
  assert.equal(canonicalUrls.size, 5);
});

test('Google Search Console verification tag is present once on all localized pages', async () => {
  for (const locale of locales) {
    const html = await pageFor(locale);
    assert.equal((html.match(/name="google-site-verification"/g) || []).length, 1, `${locale.code} must contain one verification tag`);
    assert.ok(html.includes('content="U6qMUWXRnCcpyZQOhIdkeGrs3kGL_-KLgHcQazNvpEs"'), `${locale.code} verification value must be preserved`);
  }
});

test('translated pages do not leave Ukrainian copy untranslated', async () => {
  for (const locale of locales.filter(({ code }) => code !== 'uk')) {
    const html = (await pageFor(locale)).replace(/<script\b[^>]*>[\s\S]*?<\/script>/gi, '');
    const remainingText = [...html.matchAll(/>([^<>]+)</g)]
      .map((match) => match[1].replace(/&amp;/g, '&').trim())
      .filter((text) => /[А-Яа-яІіЇїЄєҐґ]/.test(text) && text !== 'ДімМаркет');
    assert.deepEqual(remainingText, [], `${locale.code} has untranslated Cyrillic text`);

    const remainingAttributes = [...html.matchAll(/\b(?:aria-label|placeholder|alt|title)="([^"]*)"/gi)]
      .map((match) => match[1])
      .filter((text) => /[А-Яа-яІіЇїЄєҐґ]/.test(text.replaceAll('ДімМаркет', '').replaceAll('Українська', '')));
    assert.deepEqual(remainingAttributes, [], `${locale.code} has untranslated accessible labels`);
  }
});

test('localized form labels change while backend service values stay compatible', async () => {
  const expectedValues = ['Landing Page', 'Сайт для бізнесу', 'Інтернет-магазин', 'Редизайн сайту', 'SEO-підготовка', 'Підтримка сайту', 'Інше'];
  for (const locale of locales) {
    const html = await pageFor(locale);
    const optionValues = [...html.matchAll(/<option\s+value="([^"]+)"/g)].map((match) => match[1]);
    assert.deepEqual(optionValues, expectedValues, `${locale.code} must keep server-accepted service values`);
    assert.ok(html.includes('id="form"'));
    assert.ok(html.includes('action="/.netlify/functions/send-telegram"'));
  }
});

test('service and package price amounts remain unchanged in every language', async () => {
  const amountStrings = [];
  for (const locale of locales) {
    const html = await pageFor(locale);
    const amounts = [...html.matchAll(/>([^<>]*₴[^<>]*)</g)].map((match) => match[1].replace(/[^\d]/g, ''));
    amountStrings.push(amounts);
  }
  for (const amounts of amountStrings.slice(1)) assert.deepEqual(amounts, amountStrings[0]);
});

test('language switcher contains all locales and responsive styles', async () => {
  const html = await pageFor(locales[0]);
  const links = [...html.matchAll(/<a href="[^"]+" lang="(uk|en|de|pl|es)" hreflang="\1"/g)].map((match) => match[1]);
  assert.deepEqual(links, ['uk', 'en', 'de', 'pl', 'es']);
  const css = await readFile(new URL('../style.css', import.meta.url), 'utf8');
  assert.match(css, /@media\(max-width:920px\)/);
  assert.match(css, /@media\(max-width:380px\)/);
  assert.match(css, /\.language-switcher a\[aria-current="page"\]/);
});

test('all internal navigation targets and six portfolio destinations remain present', async () => {
  const html = await pageFor(locales[0]);
  const ids = new Set([...html.matchAll(/\bid="([^"]+)"/g)].map((match) => match[1]));
  for (const [, anchor] of html.matchAll(/href="#([^"]+)"/g)) {
    assert.ok(ids.has(anchor), `Missing internal target #${anchor}`);
  }

  const projectUrls = [...html.matchAll(/class="project [^"]+" href="([^"]+)"/g)].map((match) => match[1]);
  assert.equal(projectUrls.length, 6);
  assert.ok(projectUrls.some((href) => href.includes('/spartak-site/')));
  assert.ok(projectUrls.some((href) => href.includes('/beauty-salon/')));
  assert.ok(projectUrls.some((href) => href.includes('/LUXE-HOTEL/')));
  assert.ok(projectUrls.some((href) => href.includes('/MONO-RESTAURANT/')));
  assert.ok(projectUrls.some((href) => href.includes('/paroclean-product-card/')));
  assert.ok(projectUrls.some((href) => href.includes('dimmarket.co.ua')));
});

test('sitemap lists five language URLs and the publish output excludes Netlify Functions', async () => {
  const sitemap = await readFile(new URL('../dist/sitemap.xml', import.meta.url), 'utf8');
  assert.equal((sitemap.match(/<loc>/g) || []).length, 5);
  assert.equal((sitemap.match(/hreflang="x-default"/g) || []).length, 5);
  assert.match(sitemap, /xmlns:xhtml="http:\/\/www\.w3\.org\/1999\/xhtml"/);
  await assert.rejects(readFile(new URL('../dist/netlify/functions/send-telegram.mjs', import.meta.url)));
});

test('production build remains indexable', async () => {
  const production = await pageFor(locales[0]);
  assert.doesNotMatch(production, /<meta\s+name="robots"\s+content="noindex/i);
  assert.match(await readFile(new URL('../robots.txt', import.meta.url), 'utf8'), /Allow:\s*\//);
});

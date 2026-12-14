import { copyFile, mkdir, readFile, rm, writeFile } from 'node:fs/promises';
import { dirname, join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { localeOrder, locales } from './locales.mjs';

const projectRoot = resolve(dirname(fileURLToPath(import.meta.url)), '..');
const outputDirectory = resolve(process.env.NOVA_WEB_OUTPUT_DIR || join(projectRoot, 'dist'));
const baseUrl = 'https://nova-web-site.netlify.app';
const publicFiles = ['style.css', 'script.js', 'robots.txt', 'favicon.svg', 'og-image.png'];
const sourceHtml = await readFile(join(projectRoot, 'index.html'), 'utf8');
const isPreview = ['deploy-preview', 'branch-deploy'].includes(process.env.CONTEXT || '');

function escapeHtml(value) {
  return value.replaceAll('&', '&amp;').replaceAll('<', '&lt;').replaceAll('>', '&gt;').replaceAll('"', '&quot;');
}

function decodeHtml(value) {
  return value
    .replaceAll('&amp;', '&')
    .replaceAll('&lt;', '<')
    .replaceAll('&gt;', '>')
    .replaceAll('&quot;', '"')
    .replaceAll('&#39;', "'")
    .replaceAll('&apos;', "'");
}

function escapeAttribute(value) {
  return escapeHtml(value).replaceAll("'", '&#39;');
}

function translateDocument(html, localeCode) {
  const locale = locales[localeCode];
  const dictionary = locale.strings;

  let translated = html.replace(/>([^<>]+)</g, (match, rawText) => {
    const leading = rawText.match(/^\s*/)?.[0] || '';
    const trailing = rawText.match(/\s*$/)?.[0] || '';
    const sourceText = rawText.slice(leading.length, rawText.length - trailing.length || undefined);
    if (!sourceText) return match;
    const replacement = dictionary[decodeHtml(sourceText)];
    return replacement === undefined ? match : `>${leading}${escapeHtml(replacement)}${trailing}<`;
  });

  translated = translated.replace(/\b(aria-label|placeholder|alt|title)="([^"]*)"/gi, (match, attribute, value) => {
    const replacement = dictionary[decodeHtml(value)];
    return replacement === undefined ? match : `${attribute}="${escapeAttribute(replacement)}"`;
  });

  translated = translated.replace('<html lang="uk">', `<html lang="${localeCode}">`);
  translated = translated.replace(/<title>[^<]*<\/title>/i, `<title>${escapeHtml(locale.title)}</title>`);
  translated = setMeta(translated, 'name', 'description', locale.description);
  translated = setMeta(translated, 'property', 'og:locale', locale.ogLocale);
  translated = setMeta(translated, 'property', 'og:title', locale.ogTitle);
  translated = setMeta(translated, 'property', 'og:description', locale.ogDescription);
  translated = setMeta(translated, 'property', 'og:url', `${baseUrl}${locale.path}`);
  translated = setMeta(translated, 'property', 'og:image:alt', locale.imageAlt);
  translated = setMeta(translated, 'name', 'twitter:title', locale.ogTitle);
  translated = setMeta(translated, 'name', 'twitter:description', locale.twitterDescription);
  translated = setMeta(translated, 'name', 'twitter:image:alt', locale.imageAlt);

  const canonical = `<link rel="canonical" href="${baseUrl}${locale.path}">`;
  translated = translated.replace(/<link\s+rel="canonical"\s+href="[^"]*"\s*\/?>/i, canonical);
  translated = translated.replace('<!-- HREFLANG_LINKS -->', alternateLinks());
  translated = translated.replace('<!-- ROBOTS_META -->', isPreview ? '<meta name="robots" content="noindex,follow">' : '');
  translated = translated.replace('<!-- LANGUAGE_SWITCHER -->', languageSwitcher(localeCode));
  if (localeCode !== 'uk') {
    translated = translated.replace('href="favicon.svg"', 'href="../favicon.svg"');
    translated = translated.replace('href="style.css"', 'href="../style.css"');
    translated = translated.replace('src="script.js"', 'src="../script.js"');
    translated = translated.replace('href="sitemap.xml"', 'href="../sitemap.xml"');
  }
  translated = translateStructuredData(translated, locale);
  return translated;
}

function setMeta(html, selectorName, selectorValue, content) {
  const escapedSelector = selectorValue.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
  const tagPattern = new RegExp(`<meta\\b(?=[^>]*\\b${selectorName}="${escapedSelector}")[^>]*>`, 'i');
  return html.replace(tagPattern, (tag) => tag.replace(/\bcontent="[^"]*"/i, `content="${escapeAttribute(content)}"`));
}

function alternateLinks() {
  return [
    ...localeOrder.map((code) => `<link rel="alternate" hreflang="${code}" href="${baseUrl}${locales[code].path}">`),
    `<link rel="alternate" hreflang="x-default" href="${baseUrl}/">`,
  ].join('');
}

function languageSwitcher(activeCode) {
  const links = localeOrder.map((code) => {
    const active = code === activeCode ? ' aria-current="page"' : '';
    const href = activeCode === 'uk'
      ? (code === 'uk' ? './' : `./${code}/`)
      : (code === 'uk' ? '../' : `../${code}/`);
    return `<a href="${href}" lang="${code}" hreflang="${code}" aria-label="${escapeAttribute(locales[code].label)}"${active}>${code.toUpperCase()}</a>`;
  }).join('');
  return `<div class="language-switcher" role="group" aria-label="${escapeAttribute(locales[activeCode].languageSelectorLabel)}">${links}</div>`;
}

function translateStructuredData(html, locale) {
  const pattern = /(<script\s+type="application\/ld\+json">)([\s\S]*?)(<\/script>)/i;
  return html.replace(pattern, (_match, open, json, close) => {
    const schema = JSON.parse(json);
    schema.description = locale.description;
    delete schema.areaServed;
    if (schema.contactPoint) {
      schema.contactPoint.availableLanguage = ['Ukrainian', 'English', 'German', 'Polish', 'Spanish'];
    }
    return `${open}\n${JSON.stringify(schema, null, 2)}\n${close}`;
  });
}

function buildSitemap() {
  const lastModified = new Date().toISOString().slice(0, 10);
  const urlEntries = localeOrder.map((code) => {
    const alternates = localeOrder.map((alternateCode) =>
      `    <xhtml:link rel="alternate" hreflang="${alternateCode}" href="${baseUrl}${locales[alternateCode].path}" />`,
    ).join('\n');
    return [
      '  <url>',
      `    <loc>${baseUrl}${locales[code].path}</loc>`,
      `    <lastmod>${lastModified}</lastmod>`,
      alternates,
      `    <xhtml:link rel="alternate" hreflang="x-default" href="${baseUrl}/" />`,
      '  </url>',
    ].join('\n');
  }).join('\n');

  return `<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9" xmlns:xhtml="http://www.w3.org/1999/xhtml">\n${urlEntries}\n</urlset>\n`;
}

if (outputDirectory === resolve(projectRoot, 'dist')) {
  await rm(outputDirectory, { recursive: true, force: true });
}
await mkdir(outputDirectory, { recursive: true });
await Promise.all(publicFiles.map((file) => copyFile(join(projectRoot, file), join(outputDirectory, file))));
await writeFile(join(outputDirectory, 'index.html'), translateDocument(sourceHtml, 'uk'));
await writeFile(join(outputDirectory, 'sitemap.xml'), buildSitemap());

for (const localeCode of localeOrder.filter((code) => code !== 'uk')) {
  const localeDirectory = join(outputDirectory, locales[localeCode].path.slice(1, -1));
  await mkdir(localeDirectory, { recursive: true });
  await writeFile(join(localeDirectory, 'index.html'), translateDocument(sourceHtml, localeCode));
}

console.log(`Prepared ${localeOrder.length} localized pages and ${publicFiles.length + 2} public assets in ${outputDirectory}`);

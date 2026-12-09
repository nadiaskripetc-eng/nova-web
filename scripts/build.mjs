import { copyFile, mkdir, rm } from 'node:fs/promises';
import { dirname, join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';

const projectRoot = resolve(dirname(fileURLToPath(import.meta.url)), '..');
const outputDirectory = resolve(process.env.NOVA_WEB_OUTPUT_DIR || join(projectRoot, 'dist'));
const publicFiles = [
  'index.html',
  'style.css',
  'script.js',
  'robots.txt',
  'sitemap.xml',
  'favicon.svg',
  'og-image.png',
];

if (outputDirectory === resolve(projectRoot, 'dist')) {
  await rm(outputDirectory, { recursive: true, force: true });
}
await mkdir(outputDirectory, { recursive: true });
await Promise.all(publicFiles.map((file) => copyFile(join(projectRoot, file), join(outputDirectory, file))));
console.log(`Prepared ${publicFiles.length} public files in ${outputDirectory}`);

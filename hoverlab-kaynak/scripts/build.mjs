// src/ altındaki kaynaklardan yayın dosyalarını üretir.
//   index.html                 → kök sayfa: CSS ve JS gömülü, tek başına açılır.
//                                three.js önce vendor/'dan, yoksa CDN'den yüklenir.
//   dist/hoverlab-offline.html  → three.js de gömülü; internetsiz çalışır.
// Kullanım: node scripts/build.mjs   (veya npm run build)
import { readFileSync, writeFileSync, mkdirSync } from 'node:fs';

const root = new URL('../', import.meta.url);
const read = (p) => readFileSync(new URL(p, root), 'utf8');
const NOTE = '<!-- Bu dosya scripts/build.mjs ile üretilir; doğrudan düzenleme. Kaynak: src/ -->';

let html = read('src/index.html')
  .replace(/<!-- Geliştirme sayfası:[^>]*-->\n/, '')
  .replace('<!doctype html>', `<!doctype html>\n${NOTE}`)
  .replace('<link rel="stylesheet" href="css/style.css">', () => `<style>\n${read('src/css/style.css')}</style>`)
  .replace(/<script src="(js\/[\w-]+\.js)"><\/script>/g, (_, p) => `<script>\n${read('src/' + p)}</script>`);

const icon = Buffer.from(read('assets/favicon.svg')).toString('base64');
html = html.replace('href="../assets/favicon.svg"', `href="data:image/svg+xml;base64,${icon}"`);

const site = html.replace('<script src="../vendor/three.min.js"></script>', '<script src="vendor/three.min.js"></script>');
const offline = html.replace(/<script src="\.\.\/vendor\/three\.min\.js"><\/script>\n<script>window\.THREE\|\|[^\n]*<\/script>/,
  () => `<script>${read('vendor/three.min.js')}</script>`);

for (const [name, out] of [['index.html', site], ['dist/hoverlab-offline.html', offline]]) {
  if (/src="js\/|href="css\/|\.\.\/(vendor|assets)\//.test(out)) throw new Error(`${name}: gömülmemiş dosya kaldı`);
}
mkdirSync(new URL('dist/', root), { recursive: true });
writeFileSync(new URL('index.html', root), site);
writeFileSync(new URL('dist/hoverlab-offline.html', root), offline);
console.log(`index.html (${(site.length / 1024).toFixed(0)} KB) ve dist/hoverlab-offline.html (${(offline.length / 1024).toFixed(0)} KB) yazıldı`);

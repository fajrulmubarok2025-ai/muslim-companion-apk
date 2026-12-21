import { execSync } from 'node:child_process';
import fs from 'node:fs';
import path from 'node:path';

const root = path.resolve(import.meta.dirname, '..');
const tmpBundle = path.join(root, '.tmp_app_bundle.iife.js');

execSync(
  `npx esbuild src/main.tsx --bundle --format=iife --minify --jsx=automatic --target=es2020 --loader:.css=empty --alias:@=. --outfile=${JSON.stringify(tmpBundle)}`,
  { cwd: root, stdio: 'inherit' }
);

const distAssetsDir = path.join(root, 'dist', 'assets');
const cssFiles = fs.readdirSync(distAssetsDir).filter((f) => f.endsWith('.css'));
const css = cssFiles.map((f) => fs.readFileSync(path.join(distAssetsDir, f), 'utf8')).join('\n');

let js = fs.readFileSync(tmpBundle, 'utf8');
const imgPath = path.join(root, 'public', 'assets', 'aistudio', 'file_00000000d7ac8207b61bf6532464a421_e96ed9d6.png');
const imgDataUrl = 'data:image/png;base64,' + fs.readFileSync(imgPath).toString('base64');

const imgTokenRegex = /(["'`])\/assets\/aistudio\/file_00000000d7ac8207b61bf6532464a421_e96ed9d6\.png\1/g;
const imgCount = (js.match(imgTokenRegex) || []).length;
js = js.replace(imgTokenRegex, 'window.__FAMILY_PHOTO_DATA__');

const protoRegex = /window\.location\.protocol\s*!==\s*(["'])file:\1/g;
const protoMatches = (js.match(protoRegex) || []).length;
js = js.replace(protoRegex, 'false');

const safeJs = js.replace(/<\/script/gi, '<\\/script');
const safeCss = css.replace(/<\/style/gi, '<\\/style');

const html = `<!doctype html>
<html lang="id" class="dark">
<head>
  <meta charset="UTF-8" />
  <meta name="viewport" content="width=device-width, initial-scale=1.0, viewport-fit=cover" />
  <title>Muslim Companion — Pendamping Ibadah Harian</title>
  <meta name="description" content="Pendamping ibadah Muslim harian oleh Fajrul Mubarok: jadwal sholat Kemenag RI, Al-Qur'an offline, kompas kiblat, kalender hijriah, tasbih digital, dan kajian langsung." />
  <meta name="theme-color" content="#090f1d" />
  <link rel="preconnect" href="https://fonts.googleapis.com" />
  <link rel="preconnect" href="https://fonts.gstatic.com" crossorigin />
  <link href="https://fonts.googleapis.com/css2?family=Amiri:wght@400;700&family=Plus+Jakarta+Sans:wght@400;500;600;700;800&family=Scheherazade+New:wght@400;700&display=swap" rel="stylesheet" />
  <style>${safeCss}</style>
</head>
<body class="bg-slate-100 dark:bg-[#090f1d] text-slate-900 dark:text-slate-100 antialiased selection:bg-emerald-500 selection:text-white">
  <div id="root"></div>
  <script>window.__FAMILY_PHOTO_DATA__=${JSON.stringify(imgDataUrl)};</script>
  <script>${safeJs}</script>
</body>
</html>`;

const downloadsDir = path.join(root, 'public', 'downloads');
const androidWwwDir = path.join(root, 'android', 'app', 'src', 'main', 'assets', 'www');
fs.mkdirSync(downloadsDir, { recursive: true });
fs.mkdirSync(androidWwwDir, { recursive: true });

fs.writeFileSync(path.join(downloadsDir, 'muslim-companion.html'), html, 'utf8');
fs.writeFileSync(path.join(androidWwwDir, 'index.html'), html, 'utf8');
fs.unlinkSync(tmpBundle);

console.log({ bytes: html.length, imgCount, protoMatches, cssFiles });

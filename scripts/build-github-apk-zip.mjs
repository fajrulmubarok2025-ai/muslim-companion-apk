import fs from 'node:fs';
import path from 'node:path';
import JSZip from 'jszip';

const root = path.resolve(import.meta.dirname, '..');
const zip = new JSZip();

const includeFiles = [
  '.github/workflows/build-android-apk.yml',
  '.gitignore',
  '.env.example',
  'index.html',
  'metadata.json',
  'package.json',
  'package-lock.json',
  'tsconfig.json',
  'vite.config.ts',
  'public/manifest.json',
  'public/sw.js',
  'public/assets/aistudio/file_00000000d7ac8207b61bf6532464a421_e96ed9d6.png',
];

const includeDirs = ['src', 'scripts', 'android'];

function addFile(relPath) {
  const abs = path.join(root, relPath);
  if (fs.existsSync(abs) && fs.statSync(abs).isFile()) {
    zip.file(relPath, fs.readFileSync(abs));
  }
}

function addDir(relDir) {
  const absDir = path.join(root, relDir);
  if (!fs.existsSync(absDir)) return;
  for (const entry of fs.readdirSync(absDir, { withFileTypes: true })) {
    if (entry.name === 'build' || entry.name === '.gradle' || entry.name === 'node_modules') continue;
    const childRel = path.join(relDir, entry.name);
    if (entry.isDirectory()) {
      addDir(childRel);
    } else if (entry.isFile()) {
      // Avoid duplicating 4.4MB index.html inside assets/www since CI rebuilds it cleanly from src/
      if (childRel === path.join('android', 'app', 'src', 'main', 'assets', 'www', 'index.html')) {
        continue;
      }
      addFile(childRel);
    }
  }
}

for (const f of includeFiles) addFile(f);
for (const d of includeDirs) addDir(d);

const outDir = path.join(root, 'public', 'downloads');
fs.mkdirSync(outDir, { recursive: true });
const outPath = path.join(outDir, 'muslim-companion-github-apk.zip');
const buf = await zip.generateAsync({ type: 'nodebuffer', compression: 'DEFLATE', compressionOptions: { level: 6 } });
fs.writeFileSync(outPath, buf);

console.log({ zipBytes: buf.length, outPath: 'public/downloads/muslim-companion-github-apk.zip' });

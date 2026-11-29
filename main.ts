// Package the static site and its browser captures into the make.fun judging artifact.
import { cpSync, existsSync, lstatSync, mkdirSync, readdirSync, readFileSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { APP_PATH_MAX_BYTES, INDEX_HTML_MAX_BYTES, buildDossier, DossierError } from './vendor/makefun-frontend.ts';

const source = fileURLToPath(new URL('.', import.meta.url));
const output = process.env.MAKEFUN_OUTPUT_DIR ?? '/output';
const caps = {
  text_max_bytes: 160 * 1024,
  screenshots: { max: 4, max_bytes: 256 * 1024 },
  app_max_files: 993,
  app_max_bytes: 16 * 1024 * 1024,
};
const imageDir = join(output, 'screenshots');
mkdirSync(output, { recursive: true });
cpSync(join(source, 'app'), join(output, 'app'), { recursive: true });
mkdirSync(imageDir, { recursive: true });
if (existsSync(join(source, 'screenshots'))) {
  cpSync(join(source, 'screenshots'), imageDir, { recursive: true });
}

try {
  writeFileSync(join(output, 'dossier.json'), buildDossier(output, caps));
} catch (error) {
  if (!(error instanceof DossierError)) throw error;
  console.error('main.ts: dossier.json could not be written.');
  try {
    for (const issue of inspectCaps()) console.error('  ' + issue);
  } catch {
    // A failed diagnostic read must not hide the builder's original error.
  }
  console.error(error.message);
  process.exitCode = 1;
}

function inspectCaps(): string[] {
  const issues: string[] = [];
  let entries = 0;
  let totalBytes = 0;
  let hasIndex = false;
  function walk(dir: string, prefix = '') {
    for (const item of readdirSync(dir)) {
      const path = join(dir, item);
      const relative = prefix + item;
      const info = lstatSync(path);
      entries++;
      if (Buffer.byteLength(relative) > APP_PATH_MAX_BYTES) issues.push(`app/${relative}: path exceeds ${APP_PATH_MAX_BYTES} bytes`);
      if (info.isDirectory()) walk(path, relative + '/');
      else if (info.isFile()) {
        totalBytes += info.size;
        if (relative === 'index.html') {
          hasIndex = true;
          if (info.size > INDEX_HTML_MAX_BYTES) issues.push(`app/index.html: ${info.size} bytes exceeds ${INDEX_HTML_MAX_BYTES}`);
        }
      } else issues.push(`app/${relative}: expected a plain file or directory`);
    }
  }
  walk(join(output, 'app'));
  if (!hasIndex) issues.push('app/index.html: missing regular file');
  if (entries > caps.app_max_files) issues.push(`app/: ${entries} entries exceeds ${caps.app_max_files}`);
  if (totalBytes > caps.app_max_bytes) issues.push(`app/: ${totalBytes} bytes exceeds ${caps.app_max_bytes}`);

  const images = readdirSync(imageDir, { withFileTypes: true })
    .filter(item => item.isFile() && !item.name.startsWith('.')).map(item => item.name).sort();
  if (!images.length || images.length > caps.screenshots.max) issues.push(`screenshots/: found ${images.length} images, expected 1–${caps.screenshots.max} for the dossier`);
  const pngSignature = Buffer.from('89504e470d0a1a0a', 'hex');
  const jpegSignature = Buffer.from('ffd8ff', 'hex');
  for (const name of images) {
    const path = join(imageDir, name);
    if (!/^[A-Za-z0-9_][A-Za-z0-9._-]{0,127}$/.test(name)) issues.push(`screenshots/${name}: invalid filename`);
    const bytes = lstatSync(path).size;
    if (bytes > caps.screenshots.max_bytes) {
      issues.push(`screenshots/${name}: ${bytes} bytes exceeds ${caps.screenshots.max_bytes}`);
      continue;
    }
    const header = readFileSync(path).subarray(0, 8);
    if (!header.equals(pngSignature) && !header.subarray(0, 3).equals(jpegSignature)) issues.push(`screenshots/${name}: expected PNG or JPEG`);
  }
  return issues;
}

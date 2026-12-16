import { readFileSync } from 'node:fs';
import path from 'node:path';
import process from 'node:process';
import { fileURLToPath, URL } from 'node:url';

const root = fileURLToPath(new URL('../', import.meta.url));
const dist = path.join(root, 'dist');

function assert(condition, message) {
  if (!condition) {
    process.stderr.write(`FAIL: ${message}\n`);
    process.exitCode = 1;
  }
}

const robots = readFileSync(path.join(dist, 'robots.txt'), 'utf-8');
assert(
  robots === 'User-agent: *\nDisallow: /\n',
  `dist/robots.txt should disallow indexing in preview build, got:\n${robots}`,
);

for (const rel of [
  'index.html',
  'projects/satellite-insar/index.html',
  'projects/rag-knowledge-base/index.html',
]) {
  const html = readFileSync(path.join(dist, rel), 'utf-8');
  assert(
    html.includes('<meta name="robots" content="noindex, nofollow">'),
    `${rel}: missing <meta name="robots" content="noindex, nofollow">`,
  );
  assert(
    html.includes('data-env-banner="preview"'),
    `${rel}: missing preview environment banner`,
  );
}

if (!process.exitCode) {
  process.stdout.write(
    'OK: preview guard verified (Disallow: /, noindex, PREVIEW banner)\n',
  );
}

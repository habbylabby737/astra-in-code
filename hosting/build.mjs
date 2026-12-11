// Package all of the browser experience inside the Sites Worker.
import { mkdirSync, readFileSync, writeFileSync, copyFileSync, existsSync, readdirSync } from 'node:fs';
import { extname } from 'node:path';
import { gzipSync } from 'node:zlib';
import { strict as assert } from 'node:assert';
const types = {
  '.js': 'text/javascript; charset=utf-8',
  '.html': 'text/html; charset=utf-8',
  '.css': 'text/css; charset=utf-8',
  '.ttf': 'font/ttf',
  '.png': 'image/png',
  '.jpg': 'image/jpeg',
  '.vtt': 'text/vtt; charset=utf-8',
  '.mp4': 'video/mp4',
  '.bin': 'application/octet-stream',
  '.aac': 'audio/aac',
  '.txt': 'text/plain; charset=utf-8',
};
const files = {};
for (const file of readdirSync('site', { recursive: true, withFileTypes: true })) {
  if (!file.isFile() || file.name.startsWith('.')) continue;
  const path = file.parentPath + '/' + file.name;
  const name = path.slice('site'.length);
  const bytes = readFileSync(path);
  const type = types[extname(file.name)];
  assert.ok(type, 'Unexpected file ' + name);
  files[name] = [type, bytes.length, bytes.toString('base64')];
}
assert.equal(readFileSync('site/robots.txt', 'utf8').trim(), 'User-agent: *\nDisallow: /');
mkdirSync('dist/server', { recursive: true });
mkdirSync('dist/.openai', { recursive: true });
if (existsSync('.openai/hosting.json'))
  copyFileSync('.openai/hosting.json', 'dist/.openai/hosting.json');
const code =
  readFileSync('hosting/server.js', 'utf8') + '\nconst files=' + JSON.stringify(files) + ';\n';
writeFileSync('dist/server/index.js', code);
const worker = (await import('../dist/server/index.js')).default;
for (const url of ['/', ...Object.keys(files), '/missing']) {
  for (const method of ['GET', 'HEAD']) {
    const res = await worker.fetch(new Request('https://example.org' + url, { method }));
    assert.equal(res.status, url === '/missing' ? 404 : 200);
    const policy = 'noindex, nofollow, noarchive, nosnippet';
    assert.equal(res.headers.get('X-Robots-Tag'), policy);
    const bytes = Buffer.from(await res.arrayBuffer());
    if (method === 'HEAD') assert.equal(bytes.length, 0);
    else {
      const src = url === '/' ? '/index.html' : url === '/missing' ? '/404.html' : url;
      assert.ok(bytes.equals(readFileSync('site' + src)));
      if (src.endsWith('.html'))
        assert.ok(
          bytes
            .toString()
            .split('</head>')[0]
            .includes('name="robots" content="' + policy + '"'),
        );
    }
  }
}
const clip = readFileSync('site/film.mp4');
for (const [range, expected] of [
  ['0-1', clip.subarray(0, 2)],
  ['533-662', clip.subarray(533, 663)],
  ['-151', clip.subarray(-151)],
  ['99999999-', null],
]) {
  const r = await worker.fetch(
    new Request('https://example.org/film.mp4', { headers: { range: 'bytes=' + range } }),
  );
  assert.equal(r.status, expected ? 206 : 416);
  if (expected) assert.ok(Buffer.from(await r.arrayBuffer()).equals(expected));
}
console.log(
  Object.keys(files).length +
    ' assets, GET/HEAD, crawler policy, 404 and video ranges verified. Gzip size ' +
    gzipSync(code).length,
);

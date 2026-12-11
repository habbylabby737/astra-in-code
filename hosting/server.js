// Byte ranges let Safari and Chrome seek through the short screening copy.
// The build appends data as immutable, same-origin resources. There is no upload endpoint.
const policy = 'noindex, nofollow, noarchive, nosnippet';
function contentRange(value, n) {
  const match = /^bytes=(\d*)-(\d*)$/i.exec(value);
  if (!match || (!match[1] && !match[2])) return null;
  const start = match[1] ? Number(match[1]) : Math.max(0, n - Number(match[2]));
  const end = match[1] && match[2] ? Math.min(n - 1, Number(match[2])) : n - 1;
  return start <= end && start < n ? [start, end] : null;
}
function unpack(text, start, end) {
  const first = Math.floor(start / 3);
  const block = text.slice(first * 4, 4 * Math.ceil((end + 1) / 3));
  let decoded;
  if (Uint8Array.fromBase64) decoded = Uint8Array.fromBase64(block);
  else {
    const s = atob(block);
    decoded = new Uint8Array(s.length);
    for (let i = 0; i < s.length; i++) decoded[i] = s.charCodeAt(i);
  }
  return decoded.subarray(start - first * 3, end + 1 - first * 3);
}
export default {
  async fetch(request) {
    const path = new URL(request.url).pathname;
    const entry = files[path === '/' ? '/index.html' : path];
    const [mime, n, body] = entry || files['/404.html'];
    let status = entry ? 200 : 404;
    const headers = new Headers({
      'X-Robots-Tag': policy,
      'Content-Type': mime,
      'X-Content-Type-Options': 'nosniff',
      'Cache-Control':
        !entry || mime.startsWith('text/html')
          ? 'public, max-age=0, must-revalidate, no-transform'
          : 'public, max-age=900, no-transform',
      'Permissions-Policy': 'camera=(), microphone=(), geolocation=()',
      'Referrer-Policy': 'no-referrer',
      'Content-Security-Policy':
        "default-src 'self'; img-src 'self' blob: data:; media-src 'self' blob:; style-src 'self' 'unsafe-inline'; base-uri 'none'; object-src 'none'; form-action 'none'; connect-src 'self'",
    });
    if (request.method !== 'GET' && request.method !== 'HEAD') {
      headers.set('Allow', 'GET, HEAD');
      return new Response(null, { status: 405, headers });
    }
    let a = 0,
      b = n - 1;
    if (entry && mime === 'video/mp4') {
      headers.set('Accept-Ranges', 'bytes');
      const range = request.headers.get('Range');
      if (range) {
        const selection = contentRange(range, n);
        if (!selection) {
          headers.set('Content-Range', 'bytes */' + n);
          return new Response(null, { status: 416, headers });
        }
        [a, b] = selection;
        status = 206;
        headers.set('Content-Range', 'bytes ' + a + '-' + b + '/' + n);
      }
    }
    headers.set('Content-Length', String(b - a + 1));
    return new Response(request.method === 'HEAD' ? null : unpack(body, a, b), { headers, status });
  },
};

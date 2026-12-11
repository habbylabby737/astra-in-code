// A two-track MP4 writer for this one fixed-rate performance.
// WebCodecs supplies length-prefixed AVC access units. The included music is ADTS AAC-LC.
const cat = (...items) => {
  const result = new Uint8Array(items.reduce((n, b) => n + b.length, 0));
  let off = 0;
  for (const b of items) {
    result.set(b, off);
    off += b.length;
  }
  return result;
};
const word = (n) => new Uint8Array([(n >>> 8) & 255, n & 255]);
const dword = (n) => new Uint8Array([n >>> 24, n >>> 16, n >>> 8, n]);
const zero = (n) => new Uint8Array(n);
const ascii = (s) => new TextEncoder().encode(s);
const box = (name, ...bodies) => {
  const payload = cat(...bodies);
  return cat(dword(8 + payload.length), ascii(name), payload);
};
const full = (name, flags, ...data) => box(name, dword(flags), ...data);
const list = (name, entries) => full(name, 0, dword(entries.length), ...entries);
const matrix = cat(dword(65536), zero(12), dword(65536), zero(12), dword(0x40000000));
const W = 720,
  H = 900,
  FPS = 30,
  FRAMES = 189,
  MS = 6300;
const SETTINGS = {
  codec: 'avc1.420029',
  width: W,
  height: H,
  bitrate: 20700000,
  framerate: FPS,
  latencyMode: 'realtime',
  avc: { format: 'avc' },
};

function audioFrames(bytes) {
  const frames = [];
  let cursor = 0;
  while (cursor + 7 <= bytes.length) {
    const d = bytes.subarray(cursor);
    if (d[0] !== 255 || (d[1] & 240) !== 240) throw Error('Invalid ADTS');
    const len = ((d[3] & 3) << 11) | (d[4] << 3) | (d[5] >>> 5);
    if (len < 7 || cursor + len > bytes.length) throw Error('Truncated music');
    frames.push(d.subarray(d[1] & 1 ? 7 : 9, len));
    cursor += len;
  }
  if (frames.length < 297) throw Error('Missing music');
  return frames.slice(1, 297); // remove AAC encoder delay
}
function track(samples, offset, config, keys) {
  const video = !!config,
    id = video ? 1 : 2;
  const header = full(
    'tkhd',
    7,
    zero(8),
    dword(id),
    zero(4),
    dword(MS),
    zero(12),
    word(video ? 0 : 256),
    word(0),
    matrix,
    dword(video ? W * 65536 : 0),
    dword(video ? H * 65536 : 0),
  );
  const timescale = video ? 30000 : 48000;
  const info = full(
    'mdhd',
    0,
    zero(8),
    dword(timescale),
    dword((timescale * MS) / 1000),
    word(0x55c4),
    word(0),
  );
  const kind = full(
    'hdlr',
    0,
    zero(4),
    ascii(video ? 'vide' : 'soun'),
    zero(12),
    ascii(video ? 'Astra' : 'Score'),
    zero(1),
  );
  const data = box('dinf', list('dref', [full('url ', 1)]));
  const v = video ? full('vmhd', 1, zero(8)) : full('smhd', 0, zero(4));
  const desc = video
    ? box(
        'avc1',
        zero(6),
        word(1),
        zero(16),
        word(W),
        word(H),
        dword(0x480000),
        dword(0x480000),
        zero(4),
        word(1),
        zero(32),
        word(24),
        word(65535),
        box('avcC', config),
      )
    : box(
        'mp4a',
        zero(6),
        word(1),
        zero(8),
        word(2),
        word(16),
        zero(4),
        dword(48000 * 65536),
        full(
          'esds',
          0,
          [3, 25, 0, 2, 0, 4, 17, 64, 21, 0, 0, 0],
          dword(192000),
          dword(192000),
          [5, 2, 17, 144, 6, 1, 2],
        ),
      );
  const timing = video
    ? [cat(dword(FRAMES), dword(1000))]
    : [
        cat(dword(samples.length - 1), dword(1024)),
        cat(dword(1), dword(302400 - 1024 * (samples.length - 1))),
      ];
  const table = box(
    'stbl',
    list('stsd', [desc]),
    list('stts', timing),
    video ? list('stss', keys.map(dword)) : zero(0),
    list('stsc', [cat(dword(1), dword(samples.length), dword(1))]),
    full('stsz', 0, dword(0), dword(samples.length), ...samples.map((s) => dword(s.length))),
    list('stco', [dword(offset)]),
  );
  return box('trak', header, box('mdia', info, kind, box('minf', v, data, table)));
}
function movie(video, config, keys, music) {
  const ftyp = box('ftyp', ascii('isom'), dword(512), ascii('isomiso2avc1mp41'));
  const mvhd = full(
    'mvhd',
    0,
    zero(8),
    dword(1000),
    dword(MS),
    dword(65536),
    word(256),
    zero(10),
    matrix,
    zero(24),
    dword(3),
  );
  const audio = audioFrames(new Uint8Array(music));
  const vSize = video.reduce((n, frame) => n + frame.length, 0);
  const moov = (base) =>
    box('moov', mvhd, track(video, base, config, keys), track(audio, base + vSize));
  const header = moov(ftyp.length + moov(0).length + 8);
  return new Blob([ftyp, header, box('mdat', ...video, ...audio)], { type: 'video/mp4' });
}
export async function canMakeFilm() {
  if (!window.VideoEncoder || !window.VideoFrame) return false;
  try {
    return (await VideoEncoder.isConfigSupported(SETTINGS)).supported;
  } catch {
    return false;
  }
}
export async function record(sky, music, progress, { path, motif }) {
  const samples = [],
    keys = [];
  let conf, problem;
  const encoder = new VideoEncoder({
    output(chunk, metadata) {
      const data = new Uint8Array(chunk.byteLength);
      chunk.copyTo(data);
      samples.push(data);
      if (chunk.type === 'key') keys.push(samples.length);
      if (metadata?.decoderConfig?.description)
        conf = new Uint8Array(metadata.decoderConfig.description);
    },
    error(e) {
      problem = e;
    },
  });
  const yieldBrowser = () => new Promise((ok) => setTimeout(ok, 12));
  try {
    encoder.configure(SETTINGS);
    sky.size(W, H);
    for (let k = 0; k < FRAMES; k++) {
      if (problem) throw problem;
      const t = k / FPS;
      // Gesture samples live for this page only. Stretch them over the first phrase.
      const g = Math.max(0, Math.min(1, (t - 0.36) / 1.94)),
        at = g * Math.max(0, path.length - 1),
        j = Math.floor(at);
      const sample = path[j]?.map((v, k) => v + (at - j) * ((path[j + 1]?.[k] ?? v) - v)) ?? [
        1.6 * (g - 0.5),
        0.46 * Math.sin(g * 5.9),
        0.87,
      ];
      const [hx, hy, push] = sample;
      const u = t < 3 ? (t - 1.31) / 1.26 : 1 - (t - 3.35) / 1.45;
      const hand = [hx, hy, push * Math.pow(Math.sin(g * Math.PI), 0.74), t];
      sky.render(
        t,
        4,
        motif,
        Math.max(0, Math.min(1, u)),
        hand,
        [Math.sin(t * 1.93) * 0.115, Math.sin(t * 2.2) * 0.054],
        false,
        true,
      );
      const frame = new VideoFrame(sky.canvas, {
        timestamp: Math.round((k * 1e6) / FPS),
        duration: Math.round(1e6 / FPS),
      });
      try {
        encoder.encode(frame, { keyFrame: k % 45 === 0 });
      } finally {
        frame.close();
      }
      if (k % 4 === 0 || encoder.encodeQueueSize > 5) {
        progress(Math.round(((k + 1) * 100) / FRAMES));
        do {
          await yieldBrowser();
        } while (!problem && encoder.encodeQueueSize > 5);
      }
    }
    await encoder.flush();
    if (problem || !conf || samples.length !== FRAMES)
      throw problem || Error('Encoder did not return all frames');
    return movie(samples, conf, keys, music);
  } finally {
    if (encoder.state !== 'closed') encoder.close();
  }
}

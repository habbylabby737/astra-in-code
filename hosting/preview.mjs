// Serve the same response bytes, policy and range logic used by Sites.
import { createServer } from 'node:http';
import worker from '../dist/server/index.js';

const port = Number(process.env.PORT || 8613);
const origin = 'http://127.0.0.1:' + port;

createServer(async (req, res) => {
  try {
    const request = new Request(new URL(req.url, origin), {
      method: req.method,
      headers: req.headers,
    });
    const response = await worker.fetch(request);
    res.writeHead(response.status, Object.fromEntries(response.headers));
    res.end(Buffer.from(await response.arrayBuffer()));
  } catch {
    res.writeHead(400);
    res.end();
  }
}).listen(port, '127.0.0.1', () => console.log('The Fourth Note at ' + origin));

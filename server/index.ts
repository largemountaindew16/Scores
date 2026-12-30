import http from 'node:http';
import { readFile, stat } from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import zlib from 'node:zlib';
import { COMP_BY_ID, isCompetitionId } from '../shared/competitions';
import { isIsoDate } from '../shared/dates';
import { UpstreamError, source } from './espn';
import { getMatch, getScores, getStandings, getTeams } from './routes';

const PORT = Number(process.env.PORT ?? 3000);
const HOST = process.env.HOST ?? '0.0.0.0';
const ROOT = path.join(path.dirname(fileURLToPath(import.meta.url)), 'public');

const TYPES: Record<string, string> = {
  '.html': 'text/html; charset=utf-8',
  '.js': 'text/javascript; charset=utf-8',
  '.css': 'text/css; charset=utf-8',
  '.json': 'application/json; charset=utf-8',
  '.webmanifest': 'application/manifest+json; charset=utf-8',
  '.png': 'image/png',
  '.svg': 'image/svg+xml',
  '.ico': 'image/x-icon',
  '.txt': 'text/plain; charset=utf-8',
};

const CSP = [
  "default-src 'self'",
  "script-src 'self'",
  "style-src 'self' https://fonts.googleapis.com",
  "font-src 'self' https://fonts.gstatic.com",
  "img-src 'self' data: https://*.espncdn.com",
  "connect-src 'self' https://*.espncdn.com https://fonts.googleapis.com https://fonts.gstatic.com",
  "manifest-src 'self'",
  "worker-src 'self'",
  "base-uri 'self'",
  "frame-ancestors 'none'",
].join('; ');

const BASE_HEADERS = {
  'content-security-policy': CSP,
  'x-content-type-options': 'nosniff',
  'referrer-policy': 'strict-origin-when-cross-origin',
};

function send(req: http.IncomingMessage, res: http.ServerResponse, status: number, body: Buffer | string, type: string, headers: Record<string, string> = {}) {
  let buf = typeof body === 'string' ? Buffer.from(body) : body;
  const h: Record<string, string> = { ...BASE_HEADERS, 'content-type': type, vary: 'accept-encoding', ...headers };
  const compressible = /text|json|javascript|svg|manifest/.test(type);
  if (compressible && buf.length > 1024 && /\bgzip\b/.test(String(req.headers['accept-encoding'] ?? ''))) {
    buf = zlib.gzipSync(buf);
    h['content-encoding'] = 'gzip';
  }
  h['content-length'] = String(buf.length);
  res.writeHead(status, h);
  res.end(req.method === 'HEAD' ? undefined : buf);
}

const json = (req: http.IncomingMessage, res: http.ServerResponse, status: number, obj: unknown) =>
  send(req, res, status, JSON.stringify(obj), TYPES['.json'], { 'cache-control': 'no-store' });

async function handleApi(req: http.IncomingMessage, res: http.ServerResponse, url: URL) {
  const parts = url.pathname.split('/').filter(Boolean).slice(1); // drop "api"
  try {
    if (parts[0] === 'health') return json(req, res, 200, { ok: true, source, time: Date.now() });

    if (parts[0] === 'scores' && parts.length === 1) {
      const date = url.searchParams.get('date') ?? '';
      if (!isIsoDate(date)) return json(req, res, 400, { error: 'Use ?date=YYYY-MM-DD' });
      return json(req, res, 200, await getScores(date));
    }

    if (!['match', 'standings', 'teams'].includes(parts[0] ?? '')) return json(req, res, 404, { error: 'Not found' });
    const comp = parts[1] ?? '';
    if (!isCompetitionId(comp)) return json(req, res, 404, { error: 'Unknown competition' });

    if (parts[0] === 'match' && parts.length === 3) {
      if (!/^\d{1,12}$/.test(parts[2])) return json(req, res, 400, { error: 'Invalid match id' });
      return json(req, res, 200, await getMatch(comp, parts[2]));
    }
    if (parts[0] === 'standings' && parts.length === 2) {
      if (!COMP_BY_ID[comp].hasTable) return json(req, res, 404, { error: 'This competition has no table' });
      return json(req, res, 200, await getStandings(comp));
    }
    if (parts[0] === 'teams' && parts.length === 2) return json(req, res, 200, await getTeams(comp));

    return json(req, res, 404, { error: 'Not found' });
  } catch (e) {
    const upstream = e instanceof UpstreamError;
    if (!upstream) console.error(e);
    const status = upstream && e.status === 404 ? 404 : upstream ? 502 : 500;
    return json(req, res, status, { error: upstream ? e.message : 'The server hit an unexpected error' });
  }
}

const fileCache = new Map<string, Buffer>();

async function handleStatic(req: http.IncomingMessage, res: http.ServerResponse, url: URL) {
  let rel = decodeURIComponent(url.pathname);
  if (rel === '/' || !path.extname(rel)) rel = '/index.html'; // SPA fallback
  const file = path.normalize(path.join(ROOT, rel));
  if (!file.startsWith(ROOT)) return send(req, res, 403, 'Forbidden', TYPES['.txt']);

  let buf = fileCache.get(file);
  if (!buf) {
    try {
      if (!(await stat(file)).isFile()) throw new Error();
      buf = await readFile(file);
      fileCache.set(file, buf);
    } catch {
      return send(req, res, 404, 'Not found', TYPES['.txt']);
    }
  }
  const ext = path.extname(file);
  const cache = rel.startsWith('/assets/')
    ? 'public, max-age=31536000, immutable'
    : rel.startsWith('/icons/')
      ? 'public, max-age=604800'
      : 'no-cache';
  const extra: Record<string, string> = { 'cache-control': cache };
  if (rel === '/sw.js') extra['service-worker-allowed'] = '/';
  return send(req, res, 200, buf, TYPES[ext] ?? 'application/octet-stream', extra);
}

const server = http.createServer((req, res) => {
  if (req.method !== 'GET' && req.method !== 'HEAD') {
    res.writeHead(405, { allow: 'GET, HEAD' });
    return res.end();
  }
  const url = new URL(req.url ?? '/', 'http://localhost');
  if (url.pathname.startsWith('/api/')) return void handleApi(req, res, url);
  return void handleStatic(req, res, url);
});

server.listen(PORT, HOST, () => {
  console.log(`Scores running on http://localhost:${PORT} (data: ${source === 'espn' ? 'ESPN live' : 'TEST FIXTURES'})`);
});

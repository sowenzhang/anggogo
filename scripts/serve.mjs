import { createReadStream } from 'node:fs';
import { readFile, realpath, stat } from 'node:fs/promises';
import { createServer } from 'node:http';
import { dirname, extname, isAbsolute, relative, resolve } from 'node:path';
import { pipeline } from 'node:stream/promises';
import { fileURLToPath } from 'node:url';
import { createContactHandler } from './contact.mjs';

const studio = dirname(dirname(fileURLToPath(import.meta.url)));
const gameRoute = '/juanzhongke';
const legacyRoute = '/play/juan-zhong-ke';
const types = {
  '.html': 'text/html; charset=utf-8', '.css': 'text/css; charset=utf-8',
  '.js': 'text/javascript; charset=utf-8', '.json': 'application/json',
  '.xml': 'application/xml', '.txt': 'text/plain; charset=utf-8',
  '.vtt': 'text/vtt; charset=utf-8', '.svg': 'image/svg+xml',
  '.webp': 'image/webp', '.jpg': 'image/jpeg', '.png': 'image/png',
  '.ico': 'image/x-icon', '.mp4': 'video/mp4', '.webm': 'video/webm',
  '.woff2': 'font/woff2', '.woff': 'font/woff', '.mp3': 'audio/mpeg',
  '.ogg': 'audio/ogg', '.wav': 'audio/wav',
};
const inside = (root, file) => {
  const path = relative(root, file);
  return path !== '..' && !path.startsWith(`..${process.platform === 'win32' ? '\\' : '/'}`) && !isAbsolute(path);
};

function byteRange(value, size) {
  const match = /^bytes=(\d*)-(\d*)$/i.exec(value ?? '');
  if (!match || (!match[1] && !match[2])) return;
  const [, first, last] = match;
  if (!first) return { start: Math.max(0, size - Number(last)), end: size - 1 };
  const start = Number(first);
  const end = last ? Number(last) : size - 1;
  if (last && end < start) return;
  return { start, end: Math.min(end, size - 1) };
}

export function createStudioServer({
  siteDirectory = resolve(studio, 'site'),
  gameDirectory = resolve(process.env.JUANZHONGKE_DIST ?? resolve(studio, '..', 'juanzhongke', 'dist')),
  contactHandler = createContactHandler(),
} = {}) {
  return createServer(async (request, response) => {
    try {
      if (new URL(request.url, 'http://localhost').pathname === '/api/contact') {
        await contactHandler(request, response);
        return;
      }
      if (request.method !== 'GET' && request.method !== 'HEAD') {
        response.writeHead(405, { Allow: 'GET, HEAD' }).end();
        return;
      }
      const url = new URL(request.url, 'http://localhost');
      let path;
      try {
        path = decodeURIComponent(url.pathname);
      } catch {
        response.writeHead(400).end('Invalid URL encoding');
        return;
      }
      if (path.includes('\0') || path.includes('\\') || path.split('/').includes('..')) {
        response.writeHead(400).end('Invalid path');
        return;
      }
      if (path === legacyRoute || path.startsWith(`${legacyRoute}/`)) {
        response.writeHead(308, { Location: gameRoute + (path.slice(legacyRoute.length) || '/') + url.search }).end();
        return;
      }
      if (path === gameRoute) {
        response.writeHead(308, { Location: `${gameRoute}/${url.search}` }).end();
        return;
      }
      const isGame = path.startsWith(`${gameRoute}/`);
      const root = await realpath(isGame ? gameDirectory : siteDirectory);
      const requested = resolve(root, `.${isGame ? path.slice(gameRoute.length) : path}`);
      if (!inside(root, requested)) {
        response.writeHead(403).end('Forbidden');
        return;
      }
      let file = await realpath(requested);
      if ((await stat(file)).isDirectory()) {
        if (!path.endsWith('/')) {
          response.writeHead(308, { Location: `${url.pathname}/${url.search}` }).end();
          return;
        }
        file = await realpath(resolve(file, 'index.html'));
      }
      if (!inside(root, file)) {
        response.writeHead(403).end('Forbidden');
        return;
      }
      const info = await stat(file);
      if (!info.isFile()) {
        response.writeHead(404).end('Not found');
        return;
      }
      const contentType = types[extname(file)] ?? 'application/octet-stream';
      const headers = {
        'Content-Type': contentType,
        'Content-Length': info.size,
        'X-Content-Type-Options': 'nosniff',
      };
      let range;
      if (contentType.startsWith('video/')) {
        headers['Accept-Ranges'] = 'bytes';
        if (request.method === 'GET' && !request.headers['if-range']) {
          range = byteRange(request.headers.range, info.size);
        }
      }
      if (range) {
        if (range.start > range.end) {
          response.writeHead(416, { ...headers, 'Content-Length': 0, 'Content-Range': `bytes */${info.size}` }).end();
          return;
        }
        headers['Content-Range'] = `bytes ${range.start}-${range.end}/${info.size}`;
        headers['Content-Length'] = range.end - range.start + 1;
      }
      response.writeHead(range ? 206 : 200, headers);
      if (request.method === 'HEAD') response.end();
      else await pipeline(createReadStream(file, range), response);
    } catch (error) {
      if (response.headersSent) {
        console.error('Response stream failed:', error);
        response.destroy(error);
      } else if (error.code === 'ENOENT' || error.code === 'ENOTDIR') {
        try {
          const body = await readFile(resolve(siteDirectory, '404.html'));
          response.writeHead(404, { 'Content-Type': 'text/html; charset=utf-8' });
          response.end(request.method === 'HEAD' ? undefined : body);
        } catch (pageError) {
          console.error('Unable to serve the studio 404 page:', pageError);
          response.writeHead(500).end('Internal server error');
        }
      } else {
        console.error('Request failed:', error);
        response.writeHead(500).end('Internal server error');
      }
    }
  });
}

if (process.argv[1] && resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  const gameDirectory = resolve(process.env.JUANZHONGKE_DIST ?? resolve(studio, '..', 'juanzhongke', 'dist'));
  await stat(resolve(gameDirectory, 'index.html'));
  const host = process.env.HOST ?? '127.0.0.1';
  const port = Number(process.env.PORT ?? 4173);
  createStudioServer({ gameDirectory }).listen(port, host, () => {
    console.log(`Studio: http://${host}:${port}/; ${gameRoute}/ -> ${gameDirectory}`);
  });
}

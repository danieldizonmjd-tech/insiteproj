// i worked on the backend
const fs = require('fs');
const http = require('http');
const path = require('path');
const { URL } = require('url');
const loadEnv = require('./load-env');

loadEnv();

const ROOT = path.join(__dirname, '..');
const PORT = Number(process.env.PORT) || 3000;
const TYPES = {
  '.css': 'text/css',
  '.geojson': 'application/geo+json',
  '.html': 'text/html',
  '.ico': 'image/x-icon',
  '.jpeg': 'image/jpeg',
  '.jpg': 'image/jpeg',
  '.js': 'text/javascript',
  '.json': 'application/json',
  '.png': 'image/png',
  '.svg': 'image/svg+xml',
  '.txt': 'text/plain',
  '.webp': 'image/webp',
  '.woff': 'font/woff',
  '.woff2': 'font/woff2'
};

function sendJson(res, status, body) {
  res.writeHead(status, {
    'Content-Type': 'application/json',
    'Cache-Control': 'no-store'
  });
  res.end(JSON.stringify(body));
}

function serveFile(res, pathname) {
  let parts;
  try {
    parts = decodeURIComponent(pathname).split('/').filter(Boolean);
  } catch {
    return sendJson(res, 400, { error: 'Invalid path' });
  }

  if (parts.some(part => part === '..' || part.startsWith('.') ||
      part.includes('\\') || part.includes(':') || part === 'node_modules')) {
    return sendJson(res, 403, { error: 'Forbidden' });
  }

  let file = path.join(ROOT, ...parts);
  if (parts.length === 0) file = path.join(ROOT, 'index.html');
  if (pathname === '/USPS_Zip_Codes_enriched.geojson') {
    file = path.join(__dirname, 'USPS_Zip_Codes_enriched.geojson');
  }

  fs.stat(file, (error, info) => {
    if (error) return sendJson(res, 404, { error: 'Not found' });
    if (info.isDirectory()) file = path.join(file, 'index.html');

    const stream = fs.createReadStream(file);
    stream.on('error', () => {
      if (!res.headersSent) sendJson(res, 404, { error: 'Not found' });
      else res.destroy();
    });
    res.setHeader('Content-Type', TYPES[path.extname(file).toLowerCase()] || 'application/octet-stream');
    stream.pipe(res);
  });
}

http.createServer((req, res) => {
  if (req.method !== 'GET') return sendJson(res, 405, { error: 'Method not allowed' });

  let url;
  try {
    url = new URL(req.url, 'http://localhost');
  } catch {
    return sendJson(res, 400, { error: 'Invalid URL' });
  }
  if (url.pathname === '/access_api_keys.php') {
    const keys = {
      google_maps: process.env.GOOGLE_MAPS_API_KEY,
      stripe: process.env.STRIPE_PUBLISHABLE_KEY
    };
    const key = keys[url.searchParams.get('key')];
    if (!key) return sendJson(res, 404, { error: 'Key not configured' });
    return sendJson(res, 200, { api_key: key });
  }

  serveFile(res, url.pathname);
}).listen(PORT, () => console.log(`Insite running at http://localhost:${PORT}`));

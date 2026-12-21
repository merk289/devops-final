import { createServer } from 'node:http';
import { collectDefaultMetrics, Counter, Registry } from 'prom-client';

export function createApp() {
  const register = new Registry();
  collectDefaultMetrics({ register });
  const requests = new Counter({
    name: 'http_requests_total',
    help: 'Total number of HTTP requests received by the application.',
    labelNames: ['route', 'status'],
    registers: [register],
  });

  return createServer(async (req, res) => {
    const path = req.url.split('?')[0];
    const route = ['/', '/health', '/metrics'].includes(path) ? path : 'unknown';

    function send(status, body, type = 'text/plain; charset=utf-8') {
      requests.inc({ route, status });
      res.writeHead(status, { 'Content-Type': type });
      res.end(body);
    }

    if (route === 'unknown') return send(404, 'Not Found');
    if (req.method !== 'GET') {
      res.setHeader('Allow', 'GET');
      return send(405, 'Method Not Allowed');
    }
    if (route === '/') return send(200, 'DevOps Final Project');
    if (route === '/health') return send(200, JSON.stringify({ status: 'ok' }), 'application/json');

    try {
      send(200, await register.metrics(), register.contentType);
    } catch (error) {
      console.error(error);
      send(500, 'Metrics unavailable');
    }
  });
}

import http from 'node:http';
import fs from 'node:fs';
import path from 'node:path';
import express from 'express';
import config from './config.js';
import logger, { createLogger } from './core/logger.js';
import { openDb } from './core/db.js';
import { CoinglassProvider } from './core/coinglass.js';
import { TelegramAlerter } from './core/telegram.js';
import { Aggregator } from './core/aggregator.js';
import { Hub } from './core/hub.js';
import { createApiRouter } from './routes/api.js';
import { createAdapters } from './exchanges/index.js';

const log = createLogger('main');
const db = openDb(config.dbPath);
const coinglass = new CoinglassProvider(config);
const telegram = new TelegramAlerter(config, db);
const aggregator = new Aggregator({ db, coinglass, telegram });

const ctx = {
  config,
  metrics: (id, patch) => aggregator.onMetrics(id, patch),
  status: (id, status, error) => aggregator.onStatus(id, status, error),
  liquidation: (raw) => aggregator.onLiquidation(raw),
};
aggregator.registerAdapters(createAdapters(ctx));

const app = express();
app.disable('x-powered-by');
app.use(express.json({ limit: '100kb' }));
app.use((req, res, next) => {
  res.setHeader('Access-Control-Allow-Origin', '*');
  res.setHeader('Access-Control-Allow-Methods', 'GET,POST,OPTIONS');
  res.setHeader('Access-Control-Allow-Headers', 'Content-Type');
  if (req.method === 'OPTIONS') return res.sendStatus(204);
  next();
});
app.use('/api', createApiRouter({ aggregator, db, config, telegram }));
if (fs.existsSync(config.clientDist)) {
  app.use(express.static(config.clientDist));
  app.get('*', (req, res, next) => {
    if (req.path.startsWith('/api')) return next();
    res.sendFile(path.join(config.clientDist, 'index.html'));
  });
}
app.use((req, res) => res.status(404).json({ error: 'not found' }));
app.use((err, req, res, next) => { log.error('unhandled route error:', err.message); res.status(500).json({ error: 'internal error' }); });

const server = http.createServer(app);
const hub = new Hub({ server, aggregator });
aggregator.attachHub(hub);
coinglass.start();
aggregator.start();
server.listen(config.port, config.host, () => {
  log.info(`listening on http://${config.host}:${config.port} (ws path /ws)`);
  if (!fs.existsSync(config.clientDist)) log.info('client/dist not found — dev mode: run the Vite client separately');
});

let shuttingDown = false;
function shutdown(signal) {
  if (shuttingDown) return;
  shuttingDown = true;
  log.info(`${signal} received — shutting down`);
  aggregator.stop(); coinglass.stop(); hub.close();
  server.close(() => { db.close(); process.exit(0); });
  setTimeout(() => process.exit(0), 5000).unref();
}
process.on('SIGINT', () => shutdown('SIGINT'));
process.on('SIGTERM', () => shutdown('SIGTERM'));
process.on('unhandledRejection', (reason) => logger.error('unhandled rejection:', reason));
process.on('uncaughtException', (err) => logger.error('uncaught exception:', err.message));

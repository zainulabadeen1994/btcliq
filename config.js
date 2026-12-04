import path from 'node:path';
import { fileURLToPath } from 'node:url';
import dotenv from 'dotenv';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const REPO_ROOT = path.resolve(__dirname, '..');
dotenv.config({ path: path.join(REPO_ROOT, '.env') });

const num = (v, d) => { const n = Number(v); return Number.isFinite(n) ? n : d; };
const list = (v, d) => (v ? String(v).split(',') : d).map((s) => s.trim().toLowerCase()).filter(Boolean);

function parseWeights(v) {
  const fallback = [
    { lev: 5, weight: 0.3 }, { lev: 10, weight: 0.3 }, { lev: 25, weight: 0.2 },
    { lev: 50, weight: 0.12 }, { lev: 100, weight: 0.08 },
  ];
  if (!v) return fallback;
  try {
    const out = String(v).split(',').map((p) => {
      const [lev, weight] = p.split(':').map(Number);
      if (!Number.isFinite(lev) || lev <= 1 || !Number.isFinite(weight) || weight < 0) return null;
      return { lev, weight };
    }).filter(Boolean);
    if (!out.length) return fallback;
    const sum = out.reduce((a, b) => a + b.weight, 0) || 1;
    return out.map((w) => ({ lev: w.lev, weight: w.weight / sum }));
  } catch { return fallback; }
}

const dbPathRaw = process.env.DB_PATH || './server/data/liquidations.db';

const config = {
  isProd: process.env.NODE_ENV === 'production',
  port: num(process.env.PORT, 3001),
  host: process.env.HOST || '0.0.0.0',
  logLevel: process.env.LOG_LEVEL || 'info',
  repoRoot: REPO_ROOT,
  clientDist: path.join(REPO_ROOT, 'client', 'dist'),
  dbPath: path.isAbsolute(dbPathRaw) ? dbPathRaw : path.resolve(REPO_ROOT, dbPathRaw),
  retentionHours: Math.min(72, Math.max(24, num(process.env.RETENTION_HOURS, 48))),
  bigLiqThresholdUsd: num(process.env.BIG_LIQ_THRESHOLD_USD, 100000),
  telegram: {
    token: process.env.TELEGRAM_BOT_TOKEN || '',
    chatId: process.env.TELEGRAM_CHAT_ID || '',
    minUsd: num(process.env.TELEGRAM_MIN_USD, num(process.env.BIG_LIQ_THRESHOLD_USD, 100000)),
  },
  coinglass: {
    apiKey: process.env.COINGLASS_API_KEY || '',
    exchange: process.env.COINGLASS_EXCHANGE || 'Binance',
    symbol: process.env.COINGLASS_SYMBOL || 'BTCUSDT',
    range: process.env.COINGLASS_RANGE || '1d',
    pollMs: Math.max(30000, num(process.env.COINGLASS_POLL_MS, 60000)),
  },
  enabledExchanges: list(process.env.ENABLED_EXCHANGES, [
    'binance', 'bybit', 'okx', 'bitget', 'deribit', 'bitmex', 'gate', 'kucoin',
    'hyperliquid', 'dydx', 'gmx', 'gains', 'drift',
  ]),
  model: {
    mmr: num(process.env.MODEL_MMR, 0.004),
    entryBand: num(process.env.MODEL_ENTRY_BAND, 0.005),
    leverageWeights: parseWeights(process.env.MODEL_LEVERAGE_WEIGHTS),
  },
  dex: {
    gmxOracleUrl: process.env.GMX_ORACLE_URL || 'https://arbitrum-api.gmxinfra.io',
    gmxSquidUrl: process.env.GMX_SQUID_URL || 'https://gmx.squids.live/gmx-synthetics-arbitrum:prod/api/graphql',
    gainsBackendUrl: process.env.GAINS_BACKEND_URL || 'https://backend-arbitrum.gains.trade',
    gainsPricingWs: process.env.GAINS_PRICING_WS || 'wss://backend-pricing.eu.gains.trade',
    driftDataUrl: process.env.DRIFT_DATA_URL || 'https://data.api.drift.trade',
  },
};

export default config;

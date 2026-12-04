# BTC Liquidation Dashboard

Real-time BTC liquidation terminal across 13 CEX + DEX perpetual venues:
live liquidation tape, liquidation level map (Coinglass or OI-based estimate),
risk-zone summary, OI/funding panel, 24h history, cumulative delta, market
pressure gauge, watchlist + Telegram alerts, SQLite history and CSV export.

## Quick start

Requires **Node.js 22.5+** (uses built-in `node:sqlite` — no native DB compile).

    npm install
    cp .env.example .env
    npm run dev
    # open http://localhost:5173

Production (single origin, server serves the built client):

    npm run build
    npm start          # http://localhost:3001

Docker:

    docker compose up --build -d

## Optional keys (.env)

- COINGLASS_API_KEY -> "Exchange data" map view. Coinglass map values are model
  intensity, not USD; the USD risk summary always uses the labeled OI estimate.
- TELEGRAM_BOT_TOKEN + TELEGRAM_CHAT_ID -> big-liquidation Telegram alerts.

## Data sources & honesty notes

- Binance: forceOrder (sampled <=1/s/symbol); OI REST may be geo-blocked (451).
- Bybit: allLiquidation (S = position side).
- OKX: liquidation-orders on port 443 (8443 retired Oct 2026); replays deduped.
- Bitget: v3 liquidation topic (sampled 1 long + 1 short/s).
- Deribit: trades with liquidation M/T/B flag.
- BitMEX: liquidation table (throttled upstream).
- Gate.io: futures.public_liquidates + REST liq_orders.
- KuCoin: no public tape -> price/OI only.
- Hyperliquid: no public tape -> price/OI only.
- dYdX v4: v4_trades types LIQUIDATED/DELEVERAGED.
- GMX v2: squid tradeActions orderType 7 + OrderExecuted.
- Gains: backend new-trade-history TradeClosedLIQ.
- Drift: public data API paused upstream (Dec 2026); adapter auto-recovers.

Estimated map: OI x leverage tiers (5/10/25/50/100x), 0.4% maintenance margin,
entries assumed +/-0.5% around price, long/short split from L/S ratio or funding.
Always labeled "Estimated".

All events normalized to {exchange, type, symbol, side, size_btc, price,
value_usd, timestamp}, deduplicated, stored 48h in SQLite (server/data/).

## Deployment (VPS)

Run npm run build && npm start under systemd/pm2, or use Docker. Put nginx in
front with WebSocket upgrade for /ws:

    location /ws {
      proxy_pass http://127.0.0.1:3001;
      proxy_http_version 1.1;
      proxy_set_header Upgrade $http_upgrade;
      proxy_set_header Connection "upgrade";
      proxy_read_timeout 3600s;
    }
    location / { proxy_pass http://127.0.0.1:3001; }

Persist server/data/. Keys never reach the browser.

## Disclaimer

Liquidation map data is an estimate where marked. Information only — not
financial advice.

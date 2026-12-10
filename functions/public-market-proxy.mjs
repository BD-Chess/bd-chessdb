/**
 * 8zTrade WASM Arena — Tier-2 Public Market REST Warmup & Metadata Proxy (R1)
 * Target runtime: Netlify Functions v2 (ESM) / standard Fetch API serverless runtime.
 * Security model:
 *   - Read-only public market data ONLY (zero API keys, zero private endpoints).
 *   - Strict hostname ALLOWLIST for the 8 supported exchanges (prevents SSRF).
 *   - No arbitrary URL parameter accepted; URLs are constructed strictly from validated templates.
 *   - fetch(..., { redirect: "error" }) prevents upstream open-redirect bypasses.
 */

export const config = {
  path: "/api/public-market-proxy",
};

export const ALLOWED_HOSTS = Object.freeze(
  new Set([
    "fapi.binance.com",
    "contract.mexc.com",
    "api.coinbase.com",
    "www.okx.com",
    "api.bybit.com",
    "api.bitget.com",
    "open-api.bingx.com",
    "api.hyperliquid.xyz",
  ])
);

const EXCHANGE_ID_MAP = Object.freeze({
  "1": "binance",
  binance: "binance",
  "2": "mexc",
  mexc: "mexc",
  "3": "coinbase",
  coinbase: "coinbase",
  "4": "okx",
  okx: "okx",
  "5": "bybit",
  bybit: "bybit",
  "6": "bitget",
  bitget: "bitget",
  "7": "bingx",
  bingx: "bingx",
  "8": "hyperliquid",
  hyperliquid: "hyperliquid",
});

const SYMBOL_RE = /^[A-Za-z0-9_-]{2,32}$/;

// Canonical interval keys -> native exchange labels (null = not offered by that exchange; the
// arena frontend then requests the nearest lower divisor and aggregates client-side).
// OKX/Bitget >= 6h use the explicit UTC-aligned variants ("6Hutc", "12Hutc", "1Dutc").
export const INTERVAL_MAP = Object.freeze({
  "1m": { binance: "1m", mexc: "Min1", coinbase: "ONE_MINUTE", okx: "1m", bybit: "1", bitget: "1m", bingx: "1m", hyperliquid: "1m", sec: 60 },
  "3m": { binance: "3m", mexc: null, coinbase: null, okx: "3m", bybit: "3", bitget: "3m", bingx: "3m", hyperliquid: "3m", sec: 180 },
  "5m": { binance: "5m", mexc: "Min5", coinbase: "FIVE_MINUTE", okx: "5m", bybit: "5", bitget: "5m", bingx: "5m", hyperliquid: "5m", sec: 300 },
  "15m": { binance: "15m", mexc: "Min15", coinbase: "FIFTEEN_MINUTE", okx: "15m", bybit: "15", bitget: "15m", bingx: "15m", hyperliquid: "15m", sec: 900 },
  "30m": { binance: "30m", mexc: "Min30", coinbase: "THIRTY_MINUTE", okx: "30m", bybit: "30", bitget: "30m", bingx: "30m", hyperliquid: "30m", sec: 1800 },
  "1h": { binance: "1h", mexc: "Min60", coinbase: "ONE_HOUR", okx: "1H", bybit: "60", bitget: "1H", bingx: "1h", hyperliquid: "1h", sec: 3600 },
  "2h": { binance: "2h", mexc: null, coinbase: "TWO_HOUR", okx: "2H", bybit: "120", bitget: null, bingx: "2h", hyperliquid: "2h", sec: 7200 },
  "4h": { binance: "4h", mexc: "Hour4", coinbase: null, okx: "4H", bybit: "240", bitget: "4H", bingx: "4h", hyperliquid: "4h", sec: 14400 },
  "6h": { binance: "6h", mexc: null, coinbase: "SIX_HOUR", okx: "6Hutc", bybit: "360", bitget: "6Hutc", bingx: "6h", hyperliquid: null, sec: 21600 },
  "8h": { binance: "8h", mexc: "Hour8", coinbase: null, okx: null, bybit: null, bitget: null, bingx: "8h", hyperliquid: "8h", sec: 28800 },
  "12h": { binance: "12h", mexc: null, coinbase: null, okx: "12Hutc", bybit: "720", bitget: "12Hutc", bingx: "12h", hyperliquid: "12h", sec: 43200 },
  "1d": { binance: "1d", mexc: "Day1", coinbase: "ONE_DAY", okx: "1Dutc", bybit: "D", bitget: "1Dutc", bingx: "1d", hyperliquid: "1d", sec: 86400 },
});

export const MAX_PROXY_LIMIT = 1000;

function buildCorsHeaders(origin) {
  let allowOrigin = "*";
  if (origin) {
    try {
      const parsed = new URL(origin);
      const h = parsed.hostname.toLowerCase();
      if (
        h === "mdlxdcc.org" ||
        h.endsWith(".mdlxdcc.org") ||
        h.endsWith(".netlify.app") ||
        h === "localhost" ||
        h === "127.0.0.1"
      ) {
        allowOrigin = origin;
      }
    } catch (_) {
      allowOrigin = "*";
    }
  }
  return {
    "Access-Control-Allow-Origin": allowOrigin,
    "Access-Control-Allow-Methods": "GET, OPTIONS",
    "Access-Control-Allow-Headers": "Content-Type, Accept",
    "Cache-Control": "public, max-age=5, stale-while-revalidate=10",
    "X-Content-Type-Options": "nosniff",
    "Vary": "Origin",
  };
}

function jsonResponse(payload, status, origin) {
  return new Response(JSON.stringify(payload), {
    status,
    headers: {
      "Content-Type": "application/json; charset=utf-8",
      ...buildCorsHeaders(origin),
    },
  });
}

/**
 * Pure deterministic builder for upstream public market requests.
 * Throws Error on invalid exchange, symbol, type, or disallowed host.
 */
export function buildUpstreamRequest({ exchange, symbol, type = "klines", interval = "1m", limit = 200, nowMs = Date.now() }) {
  const exKey = EXCHANGE_ID_MAP[String(exchange || "").trim().toLowerCase()];
  if (!exKey) {
    throw new Error("Unsupported exchange parameter.");
  }

  const cleanSym = String(symbol || "").trim();
  if (!SYMBOL_RE.test(cleanSym)) {
    throw new Error("Invalid symbol format.");
  }

  const reqType = String(type || "klines").trim().toLowerCase();
  if (reqType !== "klines" && reqType !== "meta") {
    throw new Error("Unsupported request type (expected 'klines' or 'meta').");
  }

  const ivKey = String(interval || "1m").trim();
  const iv = Object.prototype.hasOwnProperty.call(INTERVAL_MAP, ivKey) ? INTERVAL_MAP[ivKey] : null;
  if (!iv || (reqType === "klines" && !iv[exKey])) {
    throw new Error("Unsupported interval parameter.");
  }

  const parsedLimit = Number.parseInt(String(limit ?? 200), 10);
  const maxLimit = exKey === "okx" ? 300 : exKey === "coinbase" ? 350 : MAX_PROXY_LIMIT;
  const clampedLimit = Number.isFinite(parsedLimit) ? Math.min(Math.max(parsedLimit, 1), maxLimit) : 200;
  const encSym = encodeURIComponent(cleanSym);

  let url = "";
  let method = "GET";
  let body = null;

  if (reqType === "meta") {
    switch (exKey) {
      case "binance":
        url = "https://fapi.binance.com/fapi/v1/exchangeInfo";
        break;
      case "mexc":
        url = `https://contract.mexc.com/api/v1/contract/detail?symbol=${encSym}`;
        break;
      case "coinbase":
        url = `https://api.coinbase.com/api/v3/brokerage/market/products/${encSym}`;
        break;
      case "okx":
        url = `https://www.okx.com/api/v5/public/instruments?instType=SWAP&instId=${encSym}`;
        break;
      case "bybit":
        url = `https://api.bybit.com/v5/market/instruments-info?category=linear&symbol=${encSym}`;
        break;
      case "bitget":
        url = `https://api.bitget.com/api/v2/mix/market/contracts?productType=usdt-futures&symbol=${encSym}`;
        break;
      case "bingx":
        url = "https://open-api.bingx.com/openApi/swap/v2/quote/contracts";
        break;
      case "hyperliquid":
        url = "https://api.hyperliquid.xyz/info";
        method = "POST";
        body = JSON.stringify({ type: "meta" });
        break;
      default:
        throw new Error("Unsupported exchange.");
    }
  } else {
    const endSec = Math.floor(nowMs / 1000);
    const startSec = endSec - clampedLimit * iv.sec;
    switch (exKey) {
      case "binance":
        url = `https://fapi.binance.com/fapi/v1/klines?symbol=${encSym}&interval=${iv.binance}&limit=${clampedLimit}`;
        break;
      case "mexc":
        url = `https://contract.mexc.com/api/v1/contract/kline/${encSym}?interval=${iv.mexc}&start=${startSec}&end=${endSec}`;
        break;
      case "coinbase":
        url = `https://api.coinbase.com/api/v3/brokerage/market/products/${encSym}/candles?granularity=${iv.coinbase}&start=${startSec}&end=${endSec}`;
        break;
      case "okx":
        url = `https://www.okx.com/api/v5/market/candles?instId=${encSym}&bar=${iv.okx}&limit=${clampedLimit}`;
        break;
      case "bybit":
        url = `https://api.bybit.com/v5/market/kline?category=linear&symbol=${encSym}&interval=${iv.bybit}&limit=${clampedLimit}`;
        break;
      case "bitget":
        url = `https://api.bitget.com/api/v2/mix/market/candles?symbol=${encSym}&productType=usdt-futures&granularity=${iv.bitget}&limit=${clampedLimit}`;
        break;
      case "bingx":
        url = `https://open-api.bingx.com/openApi/swap/v3/quote/klines?symbol=${encSym}&interval=${iv.bingx}&limit=${clampedLimit}`;
        break;
      case "hyperliquid":
        url = "https://api.hyperliquid.xyz/info";
        method = "POST";
        body = JSON.stringify({
          type: "candleSnapshot",
          req: {
            coin: cleanSym,
            interval: iv.hyperliquid,
            startTime: startSec * 1000,
            endTime: nowMs,
          },
        });
        break;
      default:
        throw new Error("Unsupported exchange.");
    }
  }

  const parsedUrl = new URL(url);
  if (parsedUrl.protocol !== "https:" || !ALLOWED_HOSTS.has(parsedUrl.hostname)) {
    throw new Error("Blocked upstream host (not in ALLOWLIST).");
  }

  return { exchange: exKey, url: parsedUrl.toString(), method, body };
}

export default async function handler(req) {
  const origin = req.headers.get("origin") || "";

  if (req.method === "OPTIONS") {
    return new Response(null, { status: 204, headers: buildCorsHeaders(origin) });
  }
  if (req.method !== "GET") {
    return jsonResponse({ error: "Method Not Allowed (GET only)." }, 405, origin);
  }

  const reqUrl = new URL(req.url);
  if (reqUrl.searchParams.has("url") || reqUrl.searchParams.has("target")) {
    return jsonResponse({ error: "Direct URL proxying is strictly forbidden." }, 400, origin);
  }

  let upstream;
  try {
    upstream = buildUpstreamRequest({
      exchange: reqUrl.searchParams.get("exchange"),
      symbol: reqUrl.searchParams.get("symbol"),
      type: reqUrl.searchParams.get("type") || "klines",
      interval: reqUrl.searchParams.get("interval") || "1m",
      limit: reqUrl.searchParams.get("limit") || "200",
    });
  } catch (err) {
    return jsonResponse({ error: err.message || "Bad Request" }, 400, origin);
  }

  try {
    const fetchOpts = {
      method: upstream.method,
      redirect: "error",
      signal: AbortSignal.timeout(5000),
      headers: {
        Accept: "application/json",
        "User-Agent": "8zTrade-WASM-Arena-Proxy/1.0",
        ...(upstream.body ? { "Content-Type": "application/json" } : {}),
      },
      ...(upstream.body ? { body: upstream.body } : {}),
    };

    const res = await fetch(upstream.url, fetchOpts);
    const rawBody = await res.text();

    return new Response(rawBody, {
      status: res.status,
      headers: {
        "Content-Type": "application/json; charset=utf-8",
        "X-8z-Proxy-Exchange": upstream.exchange,
        "X-8z-Proxy-Status": String(res.status),
        ...buildCorsHeaders(origin),
      },
    });
  } catch (err) {
    return jsonResponse(
      {
        error: "Upstream exchange fetch failed.",
        exchange: upstream.exchange,
        detail: err && err.name === "TimeoutError" ? "Upstream timeout (5000 ms)" : "Network/Redirect error",
      },
      502,
      origin
    );
  }
}

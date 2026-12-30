'use strict';

const fs = require('node:fs');
const path = require('node:path');
const { Transform } = require('node:stream');

const DEFAULT_BASE_URL = 'https://recruitintell.co.in';
const MAX_PAGE_SIZE = 50;
const DEFAULT_PAGE_SIZE = 20;
const MAX_QUERY_LENGTH = 200;
const MAX_APPLY_BYTES = 6 * 1024 * 1024;
const LIST_TIMEOUT_MS = 15_000;
const APPLY_TIMEOUT_MS = 30_000;
const PUBLIC_CACHE_HEADER = 'public, max-age=60, s-maxage=60, stale-while-revalidate=300';
const NO_STORE_HEADER = 'no-store';
const CACHE_FRESH_MS = 60_000;
const CACHE_STALE_MS = 300_000;
const MAX_CACHE_ENTRIES = 60;

const responseCache = new Map();
const inFlightRequests = new Map();

function clearProxyCache() {
  responseCache.clear();
  inFlightRequests.clear();
}

function getCachedEntry(key) {
  const entry = responseCache.get(key);
  if (!entry) return null;
  const age = Date.now() - entry.cachedAt;
  if (age > CACHE_STALE_MS) {
    responseCache.delete(key);
    return null;
  }
  return { data: entry.data, isFresh: age <= CACHE_FRESH_MS };
}

function setCachedEntry(key, data) {
  if (responseCache.has(key)) responseCache.delete(key);
  responseCache.set(key, { data, cachedAt: Date.now() });
  while (responseCache.size > MAX_CACHE_ENTRIES) {
    const oldestKey = responseCache.keys().next().value;
    responseCache.delete(oldestKey);
  }
}

async function fetchJsonDeduped(cacheKey, upstreamUrl, apiKey, timeoutMs) {
  const existing = inFlightRequests.get(cacheKey);
  if (existing) return existing;

  const promise = (async () => {
    const upstream = await fetchWithTimeout(
      upstreamUrl,
      {
        method: 'GET',
        headers: {
          'X-API-Key': apiKey,
          Accept: 'application/json',
        },
      },
      timeoutMs
    );
    const data = await readJsonSafe(upstream);
    return { status: upstream.status, ok: upstream.ok, retryAfter: upstream.headers.get('retry-after'), data };
  })();

  inFlightRequests.set(cacheKey, promise);
  try {
    return await promise;
  } finally {
    inFlightRequests.delete(cacheKey);
  }
}

function warmDetailCacheFromList(baseUrl, data) {
  if (!data || !Array.isArray(data.jobs)) return;
  for (const job of data.jobs) {
    if (job && job.id !== undefined && job.title) {
      setCachedEntry(`detail:${baseUrl}:${job.id}`, { job });
    }
  }
}

function loadDotEnvLocal(rootDir) {
  const envPath = path.join(rootDir, '.env.local');
  if (!fs.existsSync(envPath)) return;

  const content = fs.readFileSync(envPath, 'utf8');
  for (const rawLine of content.split(/\r?\n/)) {
    const line = rawLine.trim();
    if (!line || line.startsWith('#')) continue;
    const eqIdx = line.indexOf('=');
    if (eqIdx <= 0) continue;

    const key = line.slice(0, eqIdx).trim();
    if (!key || Object.prototype.hasOwnProperty.call(process.env, key)) continue;

    let value = line.slice(eqIdx + 1).trim();
    if (
      (value.startsWith('"') && value.endsWith('"')) ||
      (value.startsWith("'") && value.endsWith("'"))
    ) {
      value = value.slice(1, -1);
    }
    process.env[key] = value;
  }
}

function getProxyConfig(env = process.env) {
  const apiKey = typeof env.RECRUITINTELL_API_KEY === 'string'
    ? env.RECRUITINTELL_API_KEY.trim()
    : '';
  const rawBase = typeof env.RECRUITINTELL_BASE_URL === 'string' && env.RECRUITINTELL_BASE_URL.trim()
    ? env.RECRUITINTELL_BASE_URL.trim()
    : DEFAULT_BASE_URL;

  let baseUrl = DEFAULT_BASE_URL;
  try {
    const parsed = new URL(rawBase);
    if (parsed.protocol === 'https:' || parsed.protocol === 'http:') {
      baseUrl = `${parsed.origin}${parsed.pathname.replace(/\/+$/, '')}`;
    }
  } catch {
    baseUrl = DEFAULT_BASE_URL;
  }

  return { apiKey, baseUrl };
}

function sendJson(res, status, payload, extraHeaders = {}) {
  const body = JSON.stringify(payload);
  res.writeHead(status, {
    'Content-Type': 'application/json; charset=utf-8',
    'X-Content-Type-Options': 'nosniff',
    'Cache-Control': NO_STORE_HEADER,
    ...extraHeaders,
    'Content-Length': Buffer.byteLength(body),
  });
  res.end(body);
}

function rejectMethod(res, allowed) {
  sendJson(
    res,
    405,
    { detail: `Method not allowed. Expected ${allowed}.` },
    { Allow: allowed }
  );
}

function parsePositiveInt(raw, fallback) {
  if (typeof raw !== 'string' || !/^\d+$/.test(raw.trim())) return fallback;
  const parsed = Number.parseInt(raw.trim(), 10);
  return Number.isSafeInteger(parsed) && parsed >= 1 ? parsed : fallback;
}

function buildListQuery(searchParams) {
  const page = parsePositiveInt(searchParams.get('page'), 1);
  const requestedSize = parsePositiveInt(searchParams.get('page_size'), DEFAULT_PAGE_SIZE);
  const pageSize = Math.min(MAX_PAGE_SIZE, Math.max(1, requestedSize));

  const upstream = new URLSearchParams();
  upstream.set('page', String(page));
  upstream.set('page_size', String(pageSize));

  const q = (searchParams.get('q') || '').trim().slice(0, MAX_QUERY_LENGTH);
  const location = (searchParams.get('location') || '').trim().slice(0, MAX_QUERY_LENGTH);
  if (q) upstream.set('q', q);
  if (location) upstream.set('location', location);

  return upstream;
}

function isValidJobId(id) {
  return typeof id === 'string' && /^\d+$/.test(id.trim());
}

async function fetchWithTimeout(url, options, timeoutMs) {
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), timeoutMs);
  try {
    return await fetch(url, { ...options, signal: controller.signal });
  } finally {
    clearTimeout(timer);
  }
}

async function readJsonSafe(response) {
  const text = await response.text();
  if (!text) return null;
  try {
    return JSON.parse(text);
  } catch {
    return null;
  }
}

function createByteLimitStream(maxBytes, onLimitExceeded) {
  let total = 0;
  return {
    stream: new Transform({
      transform(chunk, _encoding, callback) {
        total += chunk.length;
        if (total > maxBytes) {
          onLimitExceeded();
          const err = new Error('Payload exceeds maximum upload size.');
          err.code = 'PAYLOAD_TOO_LARGE';
          callback(err);
          return;
        }
        callback(null, chunk);
      },
    }),
    getBytes: () => total,
  };
}

function ensureConfigured(res, config, emptyPayload) {
  if (config.apiKey) return true;
  console.error('[careers-proxy] RECRUITINTELL_API_KEY is not configured.');
  sendJson(res, 503, emptyPayload);
  return false;
}

async function handleJobsList(req, res, env = process.env) {
  if (req.method !== 'GET') {
    rejectMethod(res, 'GET');
    return;
  }

  const config = getProxyConfig(env);
  if (
    !ensureConfigured(res, config, {
      jobs: [],
      error: 'Job listings are temporarily unavailable.',
    })
  ) {
    return;
  }

  const url = new URL(req.url || '/', 'http://localhost');
  const query = buildListQuery(url.searchParams);
  const upstreamUrl = `${config.baseUrl}/api/public/careers/jobs?${query.toString()}`;
  const cacheKey = `list:${upstreamUrl}`;
  const cached = getCachedEntry(cacheKey);

  if (cached) {
    sendJson(res, 200, cached.data, {
      'Cache-Control': PUBLIC_CACHE_HEADER,
      'X-Cache': cached.isFresh ? 'HIT' : 'STALE',
    });
    if (!cached.isFresh) {
      fetchJsonDeduped(cacheKey, upstreamUrl, config.apiKey, LIST_TIMEOUT_MS)
        .then((upstream) => {
          const hasError =
            upstream.data &&
            typeof upstream.data.error === 'string' &&
            upstream.data.error.trim().length > 0;
          if (upstream.ok && upstream.data && typeof upstream.data === 'object' && !hasError) {
            setCachedEntry(cacheKey, upstream.data);
            warmDetailCacheFromList(config.baseUrl, upstream.data);
          }
        })
        .catch(() => {});
    }
    return;
  }

  try {
    const upstream = await fetchJsonDeduped(
      cacheKey,
      upstreamUrl,
      config.apiKey,
      LIST_TIMEOUT_MS
    );

    const data = upstream.data;

    if (upstream.status === 401 || upstream.status === 503) {
      console.error(`[careers-proxy] Upstream jobs list returned ${upstream.status}.`);
      sendJson(res, 503, {
        jobs: [],
        error: 'Job listings are temporarily unavailable.',
      });
      return;
    }

    if (upstream.status === 429) {
      sendJson(
        res,
        429,
        { jobs: [], error: 'Too many requests. Please try again shortly.' },
        upstream.retryAfter ? { 'Retry-After': upstream.retryAfter } : undefined
      );
      return;
    }

    if (!upstream.ok || !data || typeof data !== 'object') {
      console.error(`[careers-proxy] Upstream jobs list failed with ${upstream.status}.`);
      sendJson(res, 502, {
        jobs: [],
        error: 'Could not load jobs right now.',
      });
      return;
    }

    const hasError = typeof data.error === 'string' && data.error.trim().length > 0;
    if (!hasError) {
      setCachedEntry(cacheKey, data);
      warmDetailCacheFromList(config.baseUrl, data);
    }
    sendJson(
      res,
      200,
      data,
      hasError
        ? { 'Cache-Control': NO_STORE_HEADER, 'X-Cache': 'BYPASS' }
        : { 'Cache-Control': PUBLIC_CACHE_HEADER, 'X-Cache': 'MISS' }
    );
  } catch (err) {
    console.error('[careers-proxy] Failed to reach jobs list upstream:', err?.name || 'Error');
    sendJson(res, 502, {
      jobs: [],
      error: 'Could not load jobs right now.',
    });
  }
}

async function handleJobDetail(req, res, rawId, env = process.env) {
  if (req.method !== 'GET') {
    rejectMethod(res, 'GET');
    return;
  }

  const id = Array.isArray(rawId) ? rawId[0] : rawId;
  if (!isValidJobId(id)) {
    sendJson(res, 404, { detail: 'This role has closed.' });
    return;
  }

  const config = getProxyConfig(env);
  if (!ensureConfigured(res, config, { detail: 'Job details are temporarily unavailable.' })) {
    return;
  }

  const cleanId = id.trim();
  const upstreamUrl = `${config.baseUrl}/api/public/careers/jobs/${encodeURIComponent(cleanId)}`;
  const cacheKey = `detail:${config.baseUrl}:${cleanId}`;
  const cached = getCachedEntry(cacheKey);

  if (cached) {
    sendJson(res, 200, cached.data, {
      'Cache-Control': PUBLIC_CACHE_HEADER,
      'X-Cache': cached.isFresh ? 'HIT' : 'STALE',
    });
    if (!cached.isFresh) {
      fetchJsonDeduped(cacheKey, upstreamUrl, config.apiKey, LIST_TIMEOUT_MS)
        .then((upstream) => {
          if (upstream.status === 404) {
            responseCache.delete(cacheKey);
          } else if (upstream.ok && upstream.data && typeof upstream.data === 'object') {
            setCachedEntry(cacheKey, upstream.data);
          }
        })
        .catch(() => {});
    }
    return;
  }

  try {
    const upstream = await fetchJsonDeduped(
      cacheKey,
      upstreamUrl,
      config.apiKey,
      LIST_TIMEOUT_MS
    );

    const data = upstream.data;

    if (upstream.status === 404) {
      responseCache.delete(cacheKey);
      sendJson(res, 404, data || { detail: 'This role has closed.' });
      return;
    }

    if (upstream.status === 401 || upstream.status === 503) {
      console.error(`[careers-proxy] Upstream job detail returned ${upstream.status}.`);
      sendJson(res, 503, { detail: 'Job details are temporarily unavailable.' });
      return;
    }

    if (upstream.status === 429) {
      sendJson(
        res,
        429,
        { detail: 'Too many requests. Please try again shortly.' },
        upstream.retryAfter ? { 'Retry-After': upstream.retryAfter } : undefined
      );
      return;
    }

    if (!upstream.ok || !data || typeof data !== 'object') {
      sendJson(res, 502, { detail: 'Could not load this role right now.' });
      return;
    }

    setCachedEntry(cacheKey, data);
    sendJson(res, 200, data, {
      'Cache-Control': PUBLIC_CACHE_HEADER,
      'X-Cache': 'MISS',
    });
  } catch (err) {
    console.error('[careers-proxy] Failed to reach job detail upstream:', err?.name || 'Error');
    sendJson(res, 502, { detail: 'Could not load this role right now.' });
  }
}

async function handleApply(req, res, env = process.env) {
  if (req.method !== 'POST') {
    rejectMethod(res, 'POST');
    return;
  }

  const config = getProxyConfig(env);
  if (!ensureConfigured(res, config, { detail: 'Applications are temporarily unavailable.' })) {
    return;
  }

  const contentType = String(req.headers['content-type'] || '');
  if (!contentType.toLowerCase().startsWith('multipart/form-data;')) {
    sendJson(res, 415, { detail: 'Expected a multipart/form-data application submission.' });
    return;
  }

  const contentLengthRaw = req.headers['content-length'];
  const contentLengthHeader = Number(contentLengthRaw);
  const hasValidContentLength =
    typeof contentLengthRaw === 'string' &&
    /^\d+$/.test(contentLengthRaw.trim()) &&
    Number.isFinite(contentLengthHeader) &&
    contentLengthHeader >= 0;

  if (hasValidContentLength && contentLengthHeader > MAX_APPLY_BYTES) {
    sendJson(res, 413, { detail: 'Resume file must be 5 MB or smaller.' });
    return;
  }

  // Fail fast if a runtime already drained the request stream before reaching us.
  const prebufferedBody = Buffer.isBuffer(req.body) ? req.body : null;
  if (prebufferedBody && prebufferedBody.length > MAX_APPLY_BYTES) {
    sendJson(res, 413, { detail: 'Resume file must be 5 MB or smaller.' });
    return;
  }
  if (!prebufferedBody && req.readableEnded) {
    sendJson(res, 400, { detail: 'Could not read application upload.' });
    return;
  }

  const upstreamUrl = `${config.baseUrl}/api/public/careers/apply`;
  const upstreamHeaders = {
    'X-API-Key': config.apiKey,
    'Content-Type': contentType,
    Accept: 'application/json',
  };

  let limitExceeded = false;
  let byteCounter = null;
  let upstreamBody;
  let useDuplex = false;

  if (prebufferedBody) {
    upstreamBody = prebufferedBody;
    upstreamHeaders['Content-Length'] = String(prebufferedBody.length);
  } else {
    byteCounter = createByteLimitStream(MAX_APPLY_BYTES, () => {
      limitExceeded = true;
    });
    req.on('error', (err) => {
      if (!byteCounter.stream.destroyed) byteCounter.stream.destroy(err);
    });
    req.pipe(byteCounter.stream);
    upstreamBody = byteCounter.stream;
    useDuplex = true;
    if (hasValidContentLength) {
      upstreamHeaders['Content-Length'] = String(contentLengthHeader);
    }
  }

  const startedAt = Date.now();
  try {
    const fetchOptions = {
      method: 'POST',
      headers: upstreamHeaders,
      body: upstreamBody,
    };
    if (useDuplex) fetchOptions.duplex = 'half';

    const upstream = await fetchWithTimeout(upstreamUrl, fetchOptions, APPLY_TIMEOUT_MS);

    const data = await readJsonSafe(upstream);
    const bytesSent = prebufferedBody
      ? prebufferedBody.length
      : byteCounter
        ? byteCounter.getBytes()
        : 0;
    console.info(
      `[careers-proxy] POST /apply -> ${upstream.status} in ${Date.now() - startedAt}ms (${bytesSent} bytes)`
    );

    if (upstream.status === 401 || upstream.status === 503) {
      console.error(`[careers-proxy] Upstream apply returned ${upstream.status}.`);
      sendJson(res, 503, { detail: 'Applications are temporarily unavailable.' });
      return;
    }

    if (upstream.status === 429) {
      const retryAfter = upstream.headers.get('retry-after');
      sendJson(
        res,
        429,
        data || { detail: 'Too many applications submitted. Please wait and try again.' },
        retryAfter ? { 'Retry-After': retryAfter } : undefined
      );
      return;
    }

    sendJson(
      res,
      upstream.status,
      data || { detail: upstream.ok ? 'Application received.' : 'Could not submit application.' }
    );
  } catch (err) {
    if (byteCounter) {
      if (typeof req.unpipe === 'function') req.unpipe(byteCounter.stream);
      if (!byteCounter.stream.destroyed) byteCounter.stream.destroy();
    }
    if (
      limitExceeded ||
      err?.code === 'PAYLOAD_TOO_LARGE' ||
      err?.cause?.code === 'PAYLOAD_TOO_LARGE'
    ) {
      if (typeof req.resume === 'function' && !req.destroyed) req.resume();
      sendJson(res, 413, { detail: 'Resume file must be 5 MB or smaller.' });
      return;
    }
    console.error(
      `[careers-proxy] Failed to reach apply upstream after ${Date.now() - startedAt}ms:`,
      err?.name || 'Error'
    );
    sendJson(res, 502, { detail: 'Could not submit application right now.' });
  }
}

module.exports = {
  loadDotEnvLocal,
  clearProxyCache,
  handleJobsList,
  handleJobDetail,
  handleApply,
  isValidJobId,
};

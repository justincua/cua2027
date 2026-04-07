const crypto = require('crypto');
const { db } = require('./firebase');

const EA_TOKEN = process.env.EA_TOKEN || 'cua';
const PANEL_TOKEN = process.env.PANEL_TOKEN || '07072000';

function nowIso() {
  return new Date().toISOString();
}

function cleanStr(v, fallback = '') {
  if (v === undefined || v === null) return fallback;
  return String(v).trim();
}

function cleanNum(v, fallback = 0) {
  const n = Number(v);
  return Number.isFinite(n) ? n : fallback;
}

function twDayKey(date = new Date()) {
  const parts = new Intl.DateTimeFormat('en-CA', {
    timeZone: 'Asia/Taipei',
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
  }).formatToParts(date);
  const get = (type) => parts.find((p) => p.type === type)?.value || '00';
  return `${get('year')}-${get('month')}-${get('day')}`;
}

function makeBotKey({ id, bot, symbol }) {
  const safeId = cleanStr(id, '0');
  const safeBot = cleanStr(bot, 'BOT').replace(/[.#$\[\]/]/g, '_');
  const safeSymbol = cleanStr(symbol, 'SYMBOL').replace(/[.#$\[\]/]/g, '_');
  return `${safeId}__${safeBot}__${safeSymbol}`;
}

function pickHeartbeat(query = {}) {
  const base = {
    id: cleanStr(query.id),
    bot: cleanStr(query.bot),
    name: cleanStr(query.name),
    symbol: cleanStr(query.symbol),

    balance: cleanNum(query.balance),
    equity: cleanNum(query.equity),
    freeMargin: cleanNum(query.freeMargin),
    margin: cleanNum(query.margin),
    marginLevel: cleanNum(query.marginLevel),

    realProfit: cleanNum(query.realProfit),
    realPct: cleanNum(query.realPct),
    dayFloating: cleanNum(query.dayFloating),
    dayClosed: cleanNum(query.dayClosed),
    dayTotal: cleanNum(query.dayTotal),
    dayPct: cleanNum(query.dayPct),

    dd: cleanNum(query.dd),
    dayMaxDD: cleanNum(query.dayMaxDD),
    dayWorstEDD: cleanNum(query.dayWorstEDD),

    buyOpen: cleanNum(query.buyOpen),
    sellOpen: cleanNum(query.sellOpen),
    pairOpen: cleanNum(query.pairOpen),
    buyLotsOpen: cleanNum(query.buyLotsOpen),
    sellLotsOpen: cleanNum(query.sellLotsOpen),

    dayBuy: cleanNum(query.dayBuy),
    daySell: cleanNum(query.daySell),
    dayOrders: cleanNum(query.dayOrders),
    dayLots: cleanNum(query.dayLots),
    dayVolume: cleanNum(query.dayVolume),

    trend: cleanStr(query.trend),
    m1: cleanNum(query.m1),
    m5: cleanNum(query.m5),
    m15: cleanNum(query.m15),
    buyScore: cleanNum(query.buyScore),
    sellScore: cleanNum(query.sellScore),

    spread: cleanNum(query.spread),
    atrPts: cleanNum(query.atrPts),
    rsiM1: cleanNum(query.rsiM1),
    adxM1: cleanNum(query.adxM1),
    rsiM5: cleanNum(query.rsiM5),
    adxM5: cleanNum(query.adxM5),

    hedgeRatio: cleanNum(query.hedgeRatio),
    tpUSD: cleanNum(query.tpUSD),
    state: cleanStr(query.state),
    reason: cleanStr(query.reason),
    status: cleanStr(query.status),
    action: cleanStr(query.action),
    autoTrade: cleanStr(query.autoTrade),
    cooldown: cleanStr(query.cooldown),
    targetReached: cleanStr(query.targetReached),

    eaTs: cleanNum(query.ts),
  };

  base.botKey = makeBotKey(base);
  base.dayKey = twDayKey();
  base.serverTime = nowIso();
  base.heartbeatAt = Date.now();
  base.isAlive = true;
  return base;
}

async function getMergedManual(botKey) {
  const snap = await db().ref(`manual/${botKey}`).get();
  return snap.exists() ? snap.val() : {};
}

async function getIgnored(botKey) {
  const snap = await db().ref(`ignoredBots/${botKey}`).get();
  return !!snap.val();
}

async function pruneRecent(botKey, keep = 200) {
  const ref = db().ref(`bots/${botKey}/recentHeartbeats`).orderByKey().limitToLast(keep + 50);
  const snap = await ref.get();
  if (!snap.exists()) return;

  const keys = Object.keys(snap.val() || {});
  if (keys.length <= keep) return;

  const updates = {};
  for (const key of keys.slice(0, keys.length - keep)) {
    updates[`bots/${botKey}/recentHeartbeats/${key}`] = null;
  }
  await db().ref().update(updates);
}

function json(statusCode, payload) {
  return {
    statusCode,
    headers: {
      'content-type': 'application/json; charset=utf-8',
      'cache-control': 'no-store',
      'access-control-allow-origin': '*',
      'access-control-allow-methods': 'GET,POST,OPTIONS',
      'access-control-allow-headers': 'content-type',
    },
    body: JSON.stringify(payload),
  };
}

function ok(payload) {
  return json(200, payload);
}

function fail(statusCode, error, message = '') {
  return json(statusCode, {
    ok: false,
    error,
    message,
    server_time: nowIso(),
  });
}

function getQuery(event) {
  return event.queryStringParameters || {};
}

function parseBody(event) {
  if (!event.body) return {};
  try {
    return JSON.parse(event.body);
  } catch {
    return {};
  }
}

function methodNotAllowed() {
  return fail(405, 'METHOD_NOT_ALLOWED');
}

function optionsResponse() {
  return {
    statusCode: 204,
    headers: {
      'access-control-allow-origin': '*',
      'access-control-allow-methods': 'GET,POST,OPTIONS',
      'access-control-allow-headers': 'content-type',
      'cache-control': 'no-store',
    },
    body: '',
  };
}

function randomNonce() {
  return `${Date.now()}_${crypto.randomBytes(4).toString('hex')}`;
}

module.exports = {
  EA_TOKEN,
  PANEL_TOKEN,
  db,
  nowIso,
  cleanStr,
  cleanNum,
  twDayKey,
  makeBotKey,
  pickHeartbeat,
  getMergedManual,
  getIgnored,
  pruneRecent,
  json,
  ok,
  fail,
  getQuery,
  parseBody,
  methodNotAllowed,
  optionsResponse,
  randomNonce,
};

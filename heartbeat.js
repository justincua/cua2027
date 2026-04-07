const {
  EA_TOKEN,
  db,
  nowIso,
  cleanStr,
  pickHeartbeat,
  getMergedManual,
  getIgnored,
  pruneRecent,
  ok,
  fail,
  getQuery,
  methodNotAllowed,
  optionsResponse,
} = require('./_lib/common');

exports.handler = async (event) => {
  if (event.httpMethod === 'OPTIONS') return optionsResponse();
  if (event.httpMethod !== 'GET') return methodNotAllowed();

  try {
    const query = getQuery(event);
    if (cleanStr(query.ea_token) !== EA_TOKEN) {
      return fail(401, 'UNAUTHORIZED');
    }

    const hb = pickHeartbeat(query);
    if (!hb.id || !hb.bot || !hb.symbol) {
      return fail(400, 'MISSING_ID_BOT_SYMBOL');
    }

    if (await getIgnored(hb.botKey)) {
      return ok({ ok: true, ignored: true, botKey: hb.botKey, server_time: nowIso() });
    }

    const manual = await getMergedManual(hb.botKey);
    const display = { ...hb, ...(manual.liveOverrides || {}) };

    const dayRef = db().ref(`bots/${hb.botKey}/days/${hb.dayKey}`);
    const daySnap = await dayRef.get();
    const prevDay = daySnap.exists() ? (daySnap.val() || {}) : {};
    const hasOpenPositions = Number(hb.buyOpen || 0) > 0 || Number(hb.sellOpen || 0) > 0 || Number(hb.pairOpen || 0) > 0;
    const paused = String(hb.state || '').toUpperCase() === 'PAUSED';
    const stopLike = paused && !hasOpenPositions;
    const dayStartBalance = Number.isFinite(Number(prevDay.dayStartBalance)) ? Number(prevDay.dayStartBalance) : hb.balance;
    const dayStartEquity = Number.isFinite(Number(prevDay.dayStartEquity)) ? Number(prevDay.dayStartEquity) : hb.equity;
    const latestBalance = hb.balance;
    const latestEquity = hb.equity;
    const stopBalance = stopLike ? hb.balance : (Number.isFinite(Number(prevDay.stopBalance)) ? Number(prevDay.stopBalance) : null);
    const stopEquity = stopLike ? hb.equity : (Number.isFinite(Number(prevDay.stopEquity)) ? Number(prevDay.stopEquity) : null);
    const endBalance = stopBalance !== null ? stopBalance : latestBalance;
    const endEquity = stopEquity !== null ? stopEquity : latestEquity;
    const actualDayProfitBalance = endBalance - dayStartBalance;
    const actualDayProfitEquity = endEquity - dayStartEquity;
    const actualDayPctBalance = dayStartBalance > 0 ? (actualDayProfitBalance / dayStartBalance) * 100.0 : 0;
    const actualDayPctEquity = dayStartEquity > 0 ? (actualDayProfitEquity / dayStartEquity) * 100.0 : 0;

    const updates = {};
    updates[`bots/${hb.botKey}/live`] = display;
    updates[`bots/${hb.botKey}/meta`] = {
      botKey: hb.botKey,
      id: hb.id,
      bot: hb.bot,
      symbol: hb.symbol,
      name: hb.name,
      updatedAt: hb.serverTime,
      updatedTs: hb.heartbeatAt,
    };
    updates[`bots/${hb.botKey}/days/${hb.dayKey}`] = {
      id: hb.id,
      bot: hb.bot,
      symbol: hb.symbol,
      name: hb.name,
      balance: hb.balance,
      equity: hb.equity,
      realProfit: hb.realProfit,
      realPct: hb.realPct,
      dayFloating: hb.dayFloating,
      dayClosed: hb.dayClosed,
      dayTotal: hb.dayTotal,
      dayPct: hb.dayPct,
      dd: hb.dd,
      dayMaxDD: hb.dayMaxDD,
      dayWorstEDD: hb.dayWorstEDD,
      dayBuy: hb.dayBuy,
      daySell: hb.daySell,
      dayOrders: hb.dayOrders,
      dayLots: hb.dayLots,
      dayVolume: hb.dayVolume,
      buyOpen: hb.buyOpen,
      sellOpen: hb.sellOpen,
      pairOpen: hb.pairOpen,
      state: hb.state,
      reason: hb.reason,
      status: hb.status,
      trend: hb.trend,
      dayStartBalance,
      dayStartEquity,
      latestBalance,
      latestEquity,
      stopBalance,
      stopEquity,
      endBalance,
      endEquity,
      actualDayProfitBalance,
      actualDayProfitEquity,
      actualDayPctBalance,
      actualDayPctEquity,
      stoppedTrade: stopLike,
      updatedAt: hb.serverTime,
      updatedTs: hb.heartbeatAt,
    };
    updates[`bots/${hb.botKey}/recentHeartbeats/${String(hb.heartbeatAt)}`] = hb;
    updates[`indexes/byAccount/${hb.id}/${hb.botKey}`] = true;
    updates[`indexes/byBotName/${hb.bot}/${hb.botKey}`] = true;
    updates[`lastHeartbeat/${hb.botKey}`] = hb.serverTime;

    await db().ref().update(updates);
    pruneRecent(hb.botKey).catch(() => {});

    return ok({ ok: true, botKey: hb.botKey, saved: true, server_time: nowIso() });
  } catch (error) {
    console.error('/ea/heartbeat error', error);
    return fail(500, 'SERVER_ERROR', error.message || 'Unknown error');
  }
};

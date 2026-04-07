const {
  PANEL_TOKEN,
  db,
  nowIso,
  cleanStr,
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
    if (cleanStr(query.token) !== PANEL_TOKEN) {
      return fail(401, 'UNAUTHORIZED');
    }

    const snap = await db().ref('bots').get();
    const raw = snap.val() || {};
    const items = Object.keys(raw).map((botKey) => ({ botKey, ...(raw[botKey].live || {}) }));
    items.sort((a, b) => (b.updatedTs || 0) - (a.updatedTs || 0));

    return ok({ ok: true, items, count: items.length, server_time: nowIso() });
  } catch (error) {
    console.error('/panel/summary error', error);
    return fail(500, 'SERVER_ERROR', error.message || 'Unknown error');
  }
};

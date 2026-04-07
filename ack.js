const {
  EA_TOKEN,
  db,
  nowIso,
  cleanStr,
  makeBotKey,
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

    const botKey = makeBotKey(query);
    const nonce = cleanStr(query.nonce);
    if (!nonce) {
      return fail(400, 'MISSING_NONCE');
    }

    await db().ref(`commands/${botKey}/${nonce}`).update({
      status: 'acked',
      result: cleanStr(query.result),
      ackAt: nowIso(),
    });

    return ok({ ok: true, botKey, nonce, server_time: nowIso() });
  } catch (error) {
    console.error('/ea/ack error', error);
    return fail(500, 'SERVER_ERROR', error.message || 'Unknown error');
  }
};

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
    const snap = await db().ref(`commands/${botKey}`).orderByChild('status').equalTo('queued').limitToFirst(1).get();
    if (!snap.exists()) {
      return ok({ ok: true, cmd: '', server_time: nowIso() });
    }

    const data = snap.val() || {};
    const [nonce, item] = Object.entries(data)[0];

    await db().ref(`commands/${botKey}/${nonce}`).update({
      status: 'sent',
      sentAt: nowIso(),
    });

    return ok({
      ok: true,
      nonce,
      cmd: item.cmd || '',
      timemode: item.timemode || '',
      createdAt: item.createdAt || '',
      server_time: nowIso(),
    });
  } catch (error) {
    console.error('/ea/next error', error);
    return fail(500, 'SERVER_ERROR', error.message || 'Unknown error');
  }
};

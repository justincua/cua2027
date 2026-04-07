const {
  PANEL_TOKEN,
  db,
  nowIso,
  cleanStr,
  randomNonce,
  ok,
  fail,
  getQuery,
  parseBody,
  optionsResponse,
} = require('./_lib/common');

exports.handler = async (event) => {
  if (event.httpMethod === 'OPTIONS') return optionsResponse();
  if (!['GET', 'POST'].includes(event.httpMethod)) return fail(405, 'METHOD_NOT_ALLOWED');

  try {
    const query = getQuery(event);
    const body = parseBody(event);
    const token = cleanStr(body.token || query.token);
    if (token !== PANEL_TOKEN) {
      return fail(401, 'UNAUTHORIZED');
    }

    const botKey = cleanStr(body.botKey || query.botKey);
    const cmd = cleanStr(body.cmd || query.cmd);
    const timemode = cleanStr(body.timemode || query.timemode);
    if (!botKey || !cmd) {
      return fail(400, 'MISSING_BOTKEY_OR_CMD');
    }

    const nonce = randomNonce();
    await db().ref(`commands/${botKey}/${nonce}`).set({
      cmd,
      timemode,
      status: 'queued',
      createdAt: nowIso(),
    });

    return ok({ ok: true, botKey, nonce, server_time: nowIso() });
  } catch (error) {
    console.error('/panel/cmd error', error);
    return fail(500, 'SERVER_ERROR', error.message || 'Unknown error');
  }
};

const express = require('express');
const path = require('path');
require('dotenv').config();

const heartbeat = require('./heartbeat');
const next = require('./next');
const ack = require('./ack');
const summary = require('./summary');
const cmd = require('./cmd');

const app = express();
const PORT = Number(process.env.PORT || 3000);

app.disable('x-powered-by');
app.use(express.json({ limit: '1mb' }));
app.use(express.urlencoded({ extended: true }));

function toLambdaEvent(req) {
  return {
    httpMethod: req.method,
    queryStringParameters: req.query || {},
    headers: req.headers || {},
    body:
      req.method === 'GET' || req.method === 'HEAD'
        ? null
        : Object.keys(req.body || {}).length
          ? JSON.stringify(req.body)
          : null,
    path: req.path,
    rawUrl: req.originalUrl,
  };
}

async function runHandler(handler, req, res) {
  try {
    const response = await handler({
      httpMethod: req.method,
      queryStringParameters: req.query || {},
      headers: req.headers || {},
      body:
        req.method === 'GET' || req.method === 'HEAD'
          ? null
          : Object.keys(req.body || {}).length
            ? JSON.stringify(req.body)
            : null,
      path: req.path,
      rawUrl: req.originalUrl,
    });

    const statusCode = Number(response?.statusCode || 200);
    const headers = response?.headers || {};
    Object.entries(headers).forEach(([key, value]) => {
      if (value !== undefined) res.setHeader(key, value);
    });

    if (statusCode === 204) {
      return res.status(204).end();
    }

    const body = response?.body;
    if (typeof body === 'string') {
      return res.status(statusCode).send(body);
    }
    return res.status(statusCode).json(body || {});
  } catch (error) {
    console.error('Route execution error', error);
    return res.status(500).json({
      ok: false,
      error: 'SERVER_ERROR',
      message: error?.message || 'Unknown error',
      server_time: new Date().toISOString(),
    });
  }
}

app.get('/health', (req, res) => {
  res.json({ ok: true, service: 'firebase-ea-dashboard-railway', server_time: new Date().toISOString() });
});

app.options('/ea/heartbeat', (req, res) => runHandler(heartbeat.handler, req, res));
app.get('/ea/heartbeat', (req, res) => runHandler(heartbeat.handler, req, res));

app.options('/ea/next', (req, res) => runHandler(next.handler, req, res));
app.get('/ea/next', (req, res) => runHandler(next.handler, req, res));

app.options('/ea/ack', (req, res) => runHandler(ack.handler, req, res));
app.get('/ea/ack', (req, res) => runHandler(ack.handler, req, res));

app.options('/panel/summary', (req, res) => runHandler(summary.handler, req, res));
app.get('/panel/summary', (req, res) => runHandler(summary.handler, req, res));

app.options('/panel/cmd', (req, res) => runHandler(cmd.handler, req, res));
app.get('/panel/cmd', (req, res) => runHandler(cmd.handler, req, res));
app.post('/panel/cmd', (req, res) => runHandler(cmd.handler, req, res));

app.use(express.static(__dirname, { extensions: ['html'] }));

app.get('*', (req, res) => {
  res.sendFile(path.join(__dirname, 'index.html'));
});

app.listen(PORT, '0.0.0.0', () => {
  console.log(`Railway server running on port ${PORT}`);
});

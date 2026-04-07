RAILWAY FULL BUNDLE
===================

1) Upload the whole folder to Railway as a Node.js service.
2) Railway -> Variables:
   - EA_TOKEN=cua
   - PANEL_TOKEN=07072000
   - FIREBASE_DATABASE_URL=https://cua-caro-token-default-rtdb.asia-southeast1.firebasedatabase.app
   - FIREBASE_SERVICE_ACCOUNT_JSON={...firebase service account json one line...}
3) Deploy. Railway will run: npm start
4) Frontend is served by the same Railway domain.
5) In MT5 EA:
   BridgeURL = "https://YOUR-RAILWAY-DOMAIN.up.railway.app"
   BridgeEaToken = "cua"
6) Keep EA endpoints exactly like this:
   /ea/heartbeat
   /ea/next
   /ea/ack

Quick test:
- https://YOUR-RAILWAY-DOMAIN.up.railway.app/health
- https://YOUR-RAILWAY-DOMAIN.up.railway.app/ea/heartbeat?id=1&bot=Demo&symbol=XAUUSDm&ea_token=cua
- https://YOUR-RAILWAY-DOMAIN.up.railway.app/panel/summary?token=07072000

Notes:
- Do not expose .env or service account publicly.
- If your old .env.example contained a real Firebase private key, rotate it in Google Cloud / Firebase before production.

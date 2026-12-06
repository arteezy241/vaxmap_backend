# VaxMap backend (Render)

This service proxies Cal.com availability requests so the API key stays on the server.

## Render settings
- Runtime: Node
- Build command: `npm install`
- Start command: `npm start`
- Health check path: `/health`

## Environment variables
Set these in Render's Environment tab:

- `ALLOW_ORIGIN` = `https://vaxmap.vercel.app`
- `CAL_API_KEY` = your Cal.com API key (keep it secret)
- `CAL_EVENT_TYPES` = JSON object mapping VaxMap clinic IDs to Cal.com event type IDs, e.g. `{"1":111,"2":222}`

Do not commit real API keys or private credentials to GitHub.

## Test
Open `https://YOUR-RENDER-SERVICE.onrender.com/health`.
Expected response: `{"status":"ok","service":"vaxmap-cal-proxy"}`

Then test an event type after configuring the credentials:
`https://YOUR-RENDER-SERVICE.onrender.com/api/slots?clinic=1`

## Frontend
After Render is deployed, set `CONFIG.PROXY_URL` in the Vercel frontend to the Render base URL, without a trailing slash, e.g. `https://your-service.onrender.com`. Commit the change to GitHub so Vercel redeploys.

# TBH Network

An open-source prototype for a custom **.tbh naming namespace**.

> **Important:** `.tbh` is not a globally delegated public DNS top-level domain. This project initially provides its own registry API and resolver-style lookup service. A normal browser cannot resolve `.tbh` names on the public internet unless a compatible resolver, gateway, browser integration, or official DNS delegation is configured.

## Current milestone

- [x] Project scaffold
- [x] JSON-backed domain registry
- [x] Public domain lookup API
- [x] Admin-token protected registration and deletion
- [x] Minimal browser dashboard
- [ ] DNS resolver integration
- [ ] HTTPS gateway and custom browser integration
- [ ] Persistent production database and abuse controls

## Requirements

- Node.js 20 or newer
- npm (included with Node.js)

## Run locally

```bash
npm start
```

Open http://localhost:8787.

For registration, set an admin token before starting the server:

```bash
TBH_ADMIN_TOKEN="replace-with-a-long-random-token" npm start
```

Enter that token in the dashboard when registering a name.

## API

### Health

`GET /api/health`

### List registered names

`GET /api/v1/domains`

### Look up a name

`GET /api/v1/domains/:name`

Example:

`GET /api/v1/domains/islamiccompanionofficialdownload.tbh`

### Register a name

`POST /api/v1/domains`

Header: `Authorization: Bearer YOUR_ADMIN_TOKEN`

JSON body:

```json
{
  "name": "islamiccompanionofficialdownload.tbh",
  "target": "https://example.com"
}
```

Only HTTPS targets are accepted.

### Delete a name

`DELETE /api/v1/domains/:name`

Header: `Authorization: Bearer YOUR_ADMIN_TOKEN`

## Data

The prototype stores records in `data/domains.json`. Back up this file before moving or redeploying the service. This file-based storage is suitable for local development, not concurrent multi-instance production hosting.

## Security notes

- Keep `TBH_ADMIN_TOKEN` private.
- Do not commit real tokens.
- Use HTTPS when exposing the service publicly.
- Before production, add durable database storage, rate limiting, audit logs, domain ownership verification, and abuse reporting.
- This prototype does not alter public DNS or create a globally working TLD.

## License

MIT

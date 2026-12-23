# TBH Network

An open-source prototype for a custom **.tbh naming namespace**.

> **Important:** `.tbh` is not a globally delegated public DNS top-level domain. This project provides its own registry, resolver API, and HTTP redirect gateway. A normal browser cannot resolve a bare `.tbh` name by itself. Users must open a gateway URL hosted on the TBH service, or use a compatible resolver/browser integration.

## Current milestone

- [x] JSON-backed domain registry
- [x] Admin-token protected registration and deletion
- [x] Browser dashboard
- [x] Resolver API (`GET /api/v1/resolve/:name`)
- [x] HTTP redirect gateway (`GET /go/:name`)
- [ ] Custom browser integration / operating-system resolver
- [ ] Persistent production database and abuse controls

## Run locally

Requires Node.js 20 or newer.

```bash
npm install
TBH_ADMIN_TOKEN="replace-with-a-long-random-token" npm start
```

Open http://localhost:8787. Keep the admin token private; never commit it to Git.

## Use the gateway

After registering `example.tbh` with an HTTPS destination, open:

```text
http://localhost:8787/go/example.tbh
```

The gateway looks up the name and responds with an HTTP 302 redirect to its registered HTTPS destination. When deployed behind an HTTPS hosting provider, use that provider's HTTPS gateway URL. The dashboard displays an **Open via TBH Gateway** link for every registered name.

## Resolver API

`GET /api/v1/resolve/:name` returns the registered name, HTTPS target, and gateway path as JSON.

## Registry API

- `GET /api/health` — service status
- `GET /api/v1/domains` — list names
- `GET /api/v1/domains/:name` — look up a name
- `POST /api/v1/domains` — register (requires admin bearer token)
- `DELETE /api/v1/domains/:name` — delete (requires admin bearer token)

Registration JSON:

```json
{
  "name": "example.tbh",
  "target": "https://example.com"
}
```

Only HTTPS targets are accepted.

## Data and security

The prototype stores records in `data/domains.json`. File storage is for local development, not concurrent multi-instance production hosting. Before production, use a durable database and add rate limiting, audit logs, ownership verification, abuse reporting, and monitoring. Use HTTPS when exposing the gateway publicly.

This gateway redirects users; it does not proxy website content, issue TLS certificates for `.tbh`, change public DNS, or make bare `.tbh` names globally resolvable.

## License

MIT

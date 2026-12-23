# TBH Network

An open-source prototype for a custom **.tbh naming namespace**.

> **Important:** `.tbh` is not a globally delegated public DNS top-level domain. This project provides its own registry, resolver API, and HTTPS gateway. A bare `.tbh` name cannot be expected to resolve directly in every browser or operating system.

## Cross-platform browser access

The supported universal path is the TBH HTTPS gateway:

1. Open the deployed TBH Network HTTPS website in any modern browser.
2. Enter a registered name such as `example.tbh` in **Open a .tbh website**.
3. TBH Gateway looks up the name and redirects to its registered HTTPS destination.

This gateway flow works through ordinary HTTPS navigation and does not require a browser extension. It is suitable for modern desktop and mobile browsers, subject to access to the deployed gateway.

**Not yet supported:** typing a bare `example.tbh` into every browser's address bar and having it resolve automatically. Browser DNS-over-HTTPS settings alone do not solve the TLS certificate and public DNS delegation requirements. A public TLD requires the appropriate ICANN/IANA process and root-zone delegation.


## Install TBH Network as a web app

The dashboard now includes a web app manifest and a service worker. On browsers that support PWA installation, users can install the TBH Network dashboard from the browser menu. Safari users may use the browser's **Add to Home Screen** option where available.

- The dashboard shell can load from cache after its first successful visit.
- Registry lookups and `/go/` redirects always require a network connection.
- Serve the site over HTTPS in production; localhost is allowed for local development.
- Install prompts and icon requirements vary by browser and operating system. This PWA does not enable bare `.tbh` address-bar resolution.

## Current milestone

- [x] JSON-backed domain registry
- [x] Admin-token protected registration and deletion
- [x] Browser dashboard
- [x] Resolver API (`GET /api/v1/resolve/:name`)
- [x] Resolver discovery metadata (`GET /.well-known/tbh-resolver` and `GET /api/v1/resolver-info`)
- [x] Shared resolver protocol module with absolute gateway URLs
- [x] HTTP redirect gateway (`GET /go/:name`)
- [x] Cross-browser gateway lookup form
- [x] PWA manifest, app icons, and offline dashboard shell
- [ ] Direct address-bar resolution through a compatible resolver and trusted HTTPS naming design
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

When deployed behind an HTTPS hosting provider, use that provider's HTTPS gateway URL. The dashboard includes an **Open via TBH Gateway** link for every registered name.

## APIs

- `GET /api/health` — service status
- `GET /api/v1/domains` — list names
- `GET /api/v1/resolve/:name` — resolve a name to its registered HTTPS target and absolute gateway URL
- `GET /.well-known/tbh-resolver` — machine-readable resolver discovery document
- `GET /api/v1/resolver-info` — resolver protocol metadata
- `GET /go/:name` — redirect to the registered HTTPS target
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

The gateway redirects users; it does not proxy website content, issue TLS certificates for `.tbh`, change public DNS, or make bare `.tbh` names globally resolvable.

## License

MIT

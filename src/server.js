import { createServer } from "node:http";
import { readFile } from "node:fs/promises";
import { fileURLToPath } from "node:url";
import { dirname, join } from "node:path";
import { Registry } from "./registry.js";
import { getResolverMetadata, resolveDomain } from "./resolver.js";

const ROOT = dirname(fileURLToPath(import.meta.url));
const PUBLIC_DIR = join(ROOT, "..", "public");
const DATA_FILE = join(ROOT, "..", "data", "domains.json");
const PORT = Number.parseInt(process.env.PORT || "8787", 10);
const ADMIN_TOKEN = process.env.TBH_ADMIN_TOKEN || "";

const registry = new Registry(DATA_FILE);
await registry.load();

function sendJson(res, status, payload) {
  res.writeHead(status, {
    "content-type": "application/json; charset=utf-8",
    "cache-control": "no-store",
    "x-content-type-options": "nosniff"
  });
  res.end(JSON.stringify(payload));
}

function isAuthorized(req) {
  if (!ADMIN_TOKEN) return false;
  const header = req.headers.authorization || "";
  return header === `Bearer ${ADMIN_TOKEN}`;
}

async function readJson(req) {
  let body = "";
  for await (const chunk of req) {
    body += chunk;
    if (body.length > 16_384) {
      const error = new Error("Request body is too large.");
      error.statusCode = 413;
      throw error;
    }
  }
  try {
    return JSON.parse(body || "{}");
  } catch {
    const error = new Error("Request body must be valid JSON.");
    error.statusCode = 400;
    throw error;
  }
}

const server = createServer(async (req, res) => {
  try {
    const url = new URL(req.url || "/", `http://${req.headers.host || "localhost"}`);

    if (req.method === "GET" && (url.pathname === "/.well-known/tbh-resolver" || url.pathname === "/api/v1/resolver-info")) {
      return sendJson(res, 200, getResolverMetadata(url.origin));
    }

    if (req.method === "GET" && url.pathname === "/api/health") {
      return sendJson(res, 200, {
        ok: true,
        service: "TBH Network",
        namespace: ".tbh",
        gateway: true,
        registeredNames: registry.list().length
      });
    }

    if (req.method === "GET" && url.pathname === "/api/v1/domains") {
      return sendJson(res, 200, { domains: registry.list() });
    }

    if (req.method === "GET" && url.pathname.startsWith("/api/v1/resolve/")) {
      const name = decodeURIComponent(url.pathname.slice("/api/v1/resolve/".length));
      const result = resolveDomain(registry, name, url.origin);
      if (!result) return sendJson(res, 404, { error: "TBH name not found.", namespace: ".tbh" });
      return sendJson(res, 200, result);
    }

    if (req.method === "GET" && url.pathname.startsWith("/go/")) {
      const name = decodeURIComponent(url.pathname.slice("/go/".length));
      const record = registry.get(name);
      if (!record) return sendJson(res, 404, { error: "TBH name not found in the TBH registry." });
      res.writeHead(302, {
        location: record.target,
        "cache-control": "no-store",
        "referrer-policy": "no-referrer",
        "x-content-type-options": "nosniff"
      });
      return res.end();
    }

    if (req.method === "GET" && url.pathname.startsWith("/api/v1/domains/")) {
      const name = decodeURIComponent(url.pathname.slice("/api/v1/domains/".length));
      const record = registry.get(name);
      if (!record) return sendJson(res, 404, { error: "TBH name not found." });
      return sendJson(res, 200, record);
    }

    if (req.method === "POST" && url.pathname === "/api/v1/domains") {
      if (!isAuthorized(req)) return sendJson(res, 401, { error: "Admin token required." });
      const body = await readJson(req);
      const record = await registry.add(body.name, body.target);
      return sendJson(res, 201, record);
    }

    if (req.method === "DELETE" && url.pathname.startsWith("/api/v1/domains/")) {
      if (!isAuthorized(req)) return sendJson(res, 401, { error: "Admin token required." });
      const name = decodeURIComponent(url.pathname.slice("/api/v1/domains/".length));
      const removed = await registry.remove(name);
      if (!removed) return sendJson(res, 404, { error: "TBH name not found." });
      return sendJson(res, 200, { ok: true, name: name.toLowerCase() });
    }

    if (req.method === "GET" && url.pathname === "/manifest.webmanifest") {
      const manifest = await readFile(join(PUBLIC_DIR, "manifest.webmanifest"));
      res.writeHead(200, {
        "content-type": "application/manifest+json; charset=utf-8",
        "cache-control": "no-cache",
        "x-content-type-options": "nosniff"
      });
      return res.end(manifest);
    }

    if (req.method === "GET" && url.pathname === "/sw.js") {
      const worker = await readFile(join(PUBLIC_DIR, "sw.js"));
      res.writeHead(200, {
        "content-type": "text/javascript; charset=utf-8",
        "cache-control": "no-cache",
        "service-worker-allowed": "/",
        "x-content-type-options": "nosniff"
      });
      return res.end(worker);
    }

    if (req.method === "GET" && url.pathname === "/icon.svg") {
      const icon = await readFile(join(PUBLIC_DIR, "icon.svg"));
      res.writeHead(200, {
        "content-type": "image/svg+xml",
        "cache-control": "public, max-age=86400",
        "x-content-type-options": "nosniff"
      });
      return res.end(icon);
    }

    if (req.method === "GET" && url.pathname === "/app.js") {
      const script = await readFile(join(PUBLIC_DIR, "app.js"));
      res.writeHead(200, {
        "content-type": "text/javascript; charset=utf-8",
        "x-content-type-options": "nosniff",
        "cache-control": "no-cache"
      });
      return res.end(script);
    }

    if (req.method === "GET" && (url.pathname === "/" || url.pathname === "/index.html")) {
      const html = await readFile(join(PUBLIC_DIR, "index.html"));
      res.writeHead(200, {
        "content-type": "text/html; charset=utf-8",
        "x-content-type-options": "nosniff",
        "content-security-policy": "default-src 'self'; style-src 'self' 'unsafe-inline'; script-src 'self'; connect-src 'self'; base-uri 'none'; frame-ancestors 'none'"
      });
      return res.end(html);
    }

    return sendJson(res, 404, { error: "Route not found." });
  } catch (error) {
    const status = error.statusCode || 400;
    return sendJson(res, status, { error: error.message || "Unexpected server error." });
  }
});

server.listen(PORT, "0.0.0.0", () => {
  console.log(`TBH Network running at http://localhost:${PORT}`);
  if (!ADMIN_TOKEN) {
    console.warn("Registration is disabled: set TBH_ADMIN_TOKEN to enable admin actions.");
  }
});

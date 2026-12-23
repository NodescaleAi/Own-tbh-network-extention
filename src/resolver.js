export const RESOLVER_PROTOCOL_VERSION = "1.0";

export function getResolverMetadata(baseUrl) {
  return {
    service: "TBH Network Resolver",
    namespace: ".tbh",
    protocolVersion: RESOLVER_PROTOCOL_VERSION,
    resolutionMode: "https-registry",
    directDns: false,
    endpoints: {
      resolve: new URL("/api/v1/resolve/{name}", baseUrl).toString(),
      gateway: new URL("/go/{name}", baseUrl).toString()
    },
    supportedClients: ["web", "desktop", "mobile"],
    requirements: {
      gatewayAccess: "HTTPS recommended for public deployments",
      bareAddressBarResolution: "Requires a separately installed compatible resolver and trusted naming/TLS infrastructure"
    }
  };
}

export function resolveDomain(registry, value, baseUrl) {
  const record = registry.get(value);
  if (!record) return null;

  return {
    name: record.name,
    target: record.target,
    gatewayUrl: new URL(`/go/${encodeURIComponent(record.name)}`, baseUrl).toString(),
    createdAt: record.createdAt
  };
}

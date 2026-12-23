import { mkdir, readFile, writeFile, rename } from "node:fs/promises";
import { dirname } from "node:path";

const DOMAIN_PATTERN = /^[a-z0-9](?:[a-z0-9-]{0,61}[a-z0-9])?\.tbh$/;
const RESERVED = new Set(["www.tbh", "api.tbh", "admin.tbh", "registry.tbh"]);

export function normalizeDomain(value) {
  if (typeof value !== "string") {
    throw new Error("Domain name must be a string.");
  }

  const name = value.trim().toLowerCase();
  if (!DOMAIN_PATTERN.test(name)) {
    throw new Error("Use a valid name such as example.tbh (letters, numbers and hyphens).");
  }
  if (RESERVED.has(name)) {
    throw new Error("That .tbh name is reserved by the system.");
  }
  return name;
}

export function validateTarget(value) {
  if (typeof value !== "string" || value.length > 2048) {
    throw new Error("Target must be a valid HTTPS URL.");
  }

  let url;
  try {
    url = new URL(value);
  } catch {
    throw new Error("Target must be a valid HTTPS URL.");
  }

  if (url.protocol !== "https:" || !url.hostname || url.username || url.password) {
    throw new Error("Only HTTPS targets without embedded credentials are allowed.");
  }

  return url.toString();
}

export class Registry {
  constructor(filePath) {
    this.filePath = filePath;
    this.records = new Map();
    this.writeQueue = Promise.resolve();
  }

  async load() {
    await mkdir(dirname(this.filePath), { recursive: true });
    try {
      const raw = await readFile(this.filePath, "utf8");
      const parsed = JSON.parse(raw);
      if (!Array.isArray(parsed)) throw new Error("Registry file must contain an array.");
      for (const item of parsed) {
        try {
          const name = normalizeDomain(item.name);
          const target = validateTarget(item.target);
          this.records.set(name, {
            name,
            target,
            createdAt: item.createdAt || new Date().toISOString()
          });
        } catch {
          // Ignore invalid records instead of making the whole registry unavailable.
        }
      }
    } catch (error) {
      if (error.code !== "ENOENT") throw error;
      await this.#persist();
    }
  }

  list() {
    return [...this.records.values()].sort((a, b) => a.name.localeCompare(b.name));
  }

  get(value) {
    const name = normalizeDomain(value);
    return this.records.get(name) ?? null;
  }

  async add(value, targetValue) {
    const name = normalizeDomain(value);
    const target = validateTarget(targetValue);
    if (this.records.has(name)) {
      const error = new Error("That .tbh name is already registered.");
      error.statusCode = 409;
      throw error;
    }

    const record = { name, target, createdAt: new Date().toISOString() };
    this.records.set(name, record);
    await this.#persist();
    return record;
  }

  async remove(value) {
    const name = normalizeDomain(value);
    if (!this.records.has(name)) return false;
    this.records.delete(name);
    await this.#persist();
    return true;
  }

  async #persist() {
    const operation = async () => {
      const tempPath = this.filePath + ".tmp";
      await writeFile(tempPath, JSON.stringify(this.list(), null, 2) + "\n", "utf8");
      await rename(tempPath, this.filePath);
    };
    this.writeQueue = this.writeQueue.then(operation, operation);
    return this.writeQueue;
  }
}

import test from "node:test";
import assert from "node:assert/strict";

// `next build` imports every route module. The Redis client must not be created (or throw) at import.
test("importing the redis module does not create a client or require REDIS_URL", async () => {
  const saved = process.env.REDIS_URL;
  delete process.env.REDIS_URL;
  (globalThis as { redis?: unknown }).redis = undefined;
  try {
    const mod = await import("../../src/lib/redis");
    assert.equal((globalThis as { redis?: unknown }).redis, undefined);
    // First use is where the helpful configuration error belongs.
    assert.throws(() => mod.redis.get("k"), /REDIS_URL is not set/);
  } finally {
    if (saved !== undefined) process.env.REDIS_URL = saved;
  }
});

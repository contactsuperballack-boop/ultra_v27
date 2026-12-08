import test from "node:test";
import assert from "node:assert/strict";

// `next build` imports every route module while collecting page data. Importing @ultra/db must not
// construct a PrismaClient, because DATABASE_URL may not exist in the build environment.
test("importing the db module does not construct a Prisma client", async () => {
  const saved = process.env.DATABASE_URL;
  delete process.env.DATABASE_URL;
  (globalThis as { prisma?: unknown }).prisma = undefined;
  try {
    const mod = await import("../../src/index");
    assert.equal(typeof mod.db, "object");
    assert.equal((globalThis as { prisma?: unknown }).prisma, undefined);
  } finally {
    if (saved !== undefined) process.env.DATABASE_URL = saved;
  }
});

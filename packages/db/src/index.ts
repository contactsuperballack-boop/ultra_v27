import { PrismaClient } from "@prisma/client";

// Standard Next.js-safe singleton pattern — prevents exhausting DB
// connections from hot-reload spawning a new PrismaClient per request.
//
// The client is created on first use, not when this module is imported. Next.js
// imports every route module during `next build` ("Collecting page data"); an
// eager `new PrismaClient()` there fails whenever DATABASE_URL is not present in
// the build environment. Deferring creation also keeps cold starts cheap on
// serverless hosts, where an unused client would otherwise open a connection pool.
const globalForPrisma = globalThis as unknown as { prisma?: PrismaClient };

function createPrismaClient(): PrismaClient {
  return new PrismaClient({
    log: process.env.NODE_ENV === "development" ? ["query", "error", "warn"] : ["error"],
  });
}

function getPrisma(): PrismaClient {
  if (!globalForPrisma.prisma) globalForPrisma.prisma = createPrismaClient();
  return globalForPrisma.prisma;
}

export const db = new Proxy({} as PrismaClient, {
  get(_target, prop) {
    const client = getPrisma();
    const value = Reflect.get(client, prop, client);
    return typeof value === "function" ? value.bind(client) : value;
  },
});

export * from "@prisma/client";
export * from "./priceBand";
export * from "./commission";
export * from "./duplicateDetection";
export * from "./platformConfig";
export * from "./listingTransitions";
export * from "./mortgage";
export * from "./listingFeatures";
export * from "./youtube";
export * from "./servicePriceTiming";
export * from "./modelAsset";
export * from "./searchFilters";
// Not `export *`: inspection.ts re-exports InspectionKind/Slot/Status, which "@prisma/client" (exported
// above) already provides, and TypeScript rejects the duplicate wildcard (TS2308).
export {
  INSPECTION_KINDS,
  INSPECTION_SLOTS,
  INSPECTION_STATUS_LABELS,
  MAX_ADVANCE_DAYS,
  MAX_OPEN_REQUESTS_PER_LISTING,
  OPEN_STATUSES,
  kindLabel,
  slotLabel,
  todayInNigeria,
  validateInspectionDate,
  applyInspectionAction,
  availableActions,
  formatInspectionDate,
  upcomingInspectionDates,
  type InspectionAction,
  type InspectionActor,
  type DateCheck,
  type ActionResult,
} from "./inspection";
export * from "./development";
export * from "./textLists";
export * from "./phone";
export * from "./redirect";

export * from "./services";

import { config } from "dotenv";
import { resolve } from "node:path";

// The Prisma CLI reads .env on its own; `tsx prisma/seed.ts` does not. `pnpm --filter @ultra/db seed`
// runs from packages/db, while the repository's .env sits two levels up, so look in both.
// dotenv never overrides a variable that is already set, so a real environment value always wins.
for (const path of [resolve(process.cwd(), ".env"), resolve(process.cwd(), "../../.env")]) config({ path });

# Stage 25 — response to the v24 build audit

Source: "ULTRA v24 — Production Build Audit & Migration Report" (6 December 2026). All seven v19 findings were reported resolved. Four local changes were needed and one new finding (N-1) is open.

## Local changes from the audit, now in the archive

| Audit change | In this stage |
|---|---|
| 4.1 `baseUrl: "."` in `apps/web/tsconfig.json` | Added. `pnpm check:aliases` (CI) now fails when `paths` exists without `baseUrl`, so the omission is caught |
| 4.2 Lazy Prisma client | `db` is a proxy that creates the client on first use. Importing `@ultra/db` no longer needs `DATABASE_URL` |
| 4.3 Lazy Redis client | Same for `redis`. `lib/sentry.ts` needed no change (already lazy) |
| 4.4 `dotenv` in the seed | `prisma/loadEnv.ts`, imported first, loads `.env` from `packages/db` and the repository root (`dotenv` added to `@ultra/db`). Plain `import "dotenv/config"` would only find a `.env` in `packages/db`, because `pnpm --filter` runs from there |
| `typescript.ignoreBuildErrors: true` | **Not adopted as a default.** Replaced by an explicit opt-in, `ULTRA_SKIP_BUILD_TYPECHECK=1`, which CI refuses. Masking type errors by default would hide real ones |
| `force-dynamic` on API routes | Added to the reconcile, Paystack webhook and price follow-up routes |

Tests: `lazyRedis.test.ts` (run here with a stubbed `ioredis`, passing) and `lazyClient.test.ts` for Prisma (written; needs the generated client, so runs in CI after `db:generate`).

## N-1 — compiler stack overflow: not fixed, not reproduced

The compiler overflows while checking `service-price-followup/route.ts`, through `@ultra/api`'s index and `lib/sentry.ts`. It could not be reproduced here (no dependencies or generated Prisma client are available), so no code change was made for it. Changing types blind would be a guess.

What is in this stage to find it quickly:

- `pnpm find:typecheck-overflow [tsconfig]` checks the project one file at a time through the compiler API and prints the first file that overflows and the checker functions at the top of the stack. The finder's logic is tested; its command-line path was run on a small project.

Order to try on the workstation:

1. `pnpm typecheck` shows which workspace crashes: `apps/web`, `packages/api` or `packages/db`.
2. `pnpm find:typecheck-overflow`, then `pnpm find:typecheck-overflow packages/api/tsconfig.json`. Send the output.
3. Suspects, in the order I would check them: (a) `@sentry/node` is only constrained to `^8.26.0`, so a newer 8.x with heavy OpenTelemetry types may be installed; check the lockfile version and try an exact earlier 8.x; (b) the price-settlement helpers added in Stage 18 build large Prisma input types through object spreads; (c) the size of the inferred `AppRouter` type that `@ultra/api`'s index exports.
4. Whatever is found: give the exported value an explicit type annotation, then run the finder again.

The v24 report says the same crash happened on 5.9.x in v19, where the follow-up route did not exist. If so, the cause predates Stage 18 and (b) is unlikely.

## Verification

- Script tests: 10 passing (alias and toolchain checks, `baseUrl` rule, overflow finder).
- Alias check on the real tree: 139 imports across 111 files resolve.
- Not run: `pnpm install`, `next build`, `pnpm typecheck`, the Prisma lazy-client test, the CI workflow.

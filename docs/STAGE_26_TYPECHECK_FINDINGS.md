# Stage 26 — typecheck findings (N-2 to N-8)

From the v24 addendum: `pnpm typecheck` passes in `@ultra/db` after N-2 and fails in `@ultra/api` with 20 errors across 5 files. All are fixed here. `@ultra/web` and `@ultra/mobile` were not reached by that run.

| Finding | Fix |
|---|---|
| N-2 `@ultra/db` wildcard collision (`InspectionKind`, `InspectionSlot`, `InspectionStatus`) | The package index now exports `./inspection` by name and leaves out the three Prisma-generated types. `inspection.ts` now imports those three from `@prisma/client` instead of redefining them (the long-term fix the addendum suggested); the enum values were identical. Imports from `@ultra/db/src/inspection` still work |
| N-3 Prisma JSON field (`notify.ts`) | Cast at the write site to `Prisma.InputJsonValue` |
| N-4 `json` is `unknown` (`paystack.ts`, 10 errors) | One typed `PaystackEnvelope<T>` per call. Both calls also now fail if Paystack returns no `data`, instead of reading a field off `undefined` |
| N-5 role union omits PROVIDER | `AccessTokenPayload.role` is now the Prisma `UserRole`. The hand-written union is gone, so a new role cannot be forgotten again |
| N-6 moderation log without `actorAdminId` | See below |
| N-7 `string \| null` (`realtors.ts:28`) | The failing value is `ctx.ipAddress`. The public `realtors.byId` rate limit now runs only when an IP is known, the same pattern `listings.search` and `listings.compare` already use. When no IP is known the endpoint is not rate limited |
| N-8 `superjson` not declared | Added to `packages/api/package.json` (`^2.2.1`, same as `apps/web`) |

## N-6 is a runtime bug, but not where the addendum placed it

The failing write is in `auth.requestAccountDeletion`, not the admin "remove listing" flow. The admin removals (`listings.ts`, `providers.ts`, `realtors.ts`) already pass `actorAdminId`. When a **realtor deletes their account while having live listings**, the code logs each takedown without an admin id, the database rejects the insert, and the whole transaction rolls back, so the account is not deleted. The existing integration test `auth.test.ts` (realtor with a LIVE listing requests deletion) covers exactly this and would have failed on a real database.

Fix: `ListingModerationLog.actorAdminId` is now nullable (migration `20261207100000_moderation_log_system_actor`, a single `DROP NOT NULL`), matching the other audit tables, which already allow no actor for system-initiated actions. The test now also asserts the log row exists with a null actor.

This is the 6th migration: run `prisma migrate deploy`.

## Before you remove the build-time workaround

The archive does **not** set `ignoreBuildErrors` by default; it needs `ULTRA_SKIP_BUILD_TYPECHECK=1`. A Vercel or CI build without that variable runs the type check, so it would have failed on N-3 to N-7 before this stage. If a build passed, it was using a local `ignoreBuildErrors: true`. After this stage, run `pnpm typecheck` and report whether `@ultra/web` passes. That result also decides what N-1 is.

## Verification

- All changed TypeScript parses without syntax errors.
- Not run: `pnpm typecheck` (needs the generated Prisma client), the migration, the integration tests. I could not confirm that the 20 errors are gone; that needs your `pnpm typecheck`.

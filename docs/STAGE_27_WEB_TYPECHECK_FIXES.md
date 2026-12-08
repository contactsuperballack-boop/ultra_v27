# Stage 27 — web typecheck fixes

From the Stage 24 typecheck run: `tsc --noEmit` in `@ultra/web` reports five ordinary type errors and does not hit the stack overflow. N-1 is therefore specific to the Next.js build worker's type-check, and the five errors are why `ULTRA_SKIP_BUILD_TYPECHECK=1` is still needed. All five are fixed here; the first is also a user-facing bug.

| Error | Cause | Fix |
|---|---|---|
| `compare/page.tsx:60` `identityVerified` missing | The `listings.compare` query did not select it, so the page read `undefined` and **showed "Not reviewed" for every realtor**, including reviewed ones | The query now selects `identityVerified`; a regression test checks the flag is returned and changes when the realtor is reviewed |
| `compare/page.tsx:62` possibly undefined | TypeScript does not carry the `listings` check into the row-renderer callbacks | A non-undefined `shown` array and a named `CompareListing` type; no behaviour change |
| `messages/page.tsx:21`, `dashboard/inquiries/page.tsx:64` | The optimistic message object had no `readAt`, which the real message type requires | Added `readAt: null` (an unsent message is unread). Same fix in mobile `ThreadScreen.tsx`, which had the same root cause |
| `dashboard/listings/new/page.tsx:175` | Uploaded photos were typed `roomType?: string`, but the API takes the room-type enum | Typed as the enum already defined in that file; also removed an `as any` on the room-type select |

## What this means for N-1

With the five errors gone, `next build` should get past the "Linting and checking validity of types" stage without the skip, or it will overflow. Either way that is the answer to what N-1 is:

1. Run `pnpm typecheck` (all workspaces, including mobile), then `pnpm build` with `ULTRA_SKIP_BUILD_TYPECHECK` **unset**.
2. Green: remove the skip variable from Vercel. N-1 was masked by ordinary type errors, not a separate problem.
3. Overflow: run `pnpm find:typecheck-overflow` and send the output.

## Verification

- All changed TypeScript parses without syntax errors.
- Not run: `pnpm typecheck`, `next build`, the integration test. I could not confirm that the errors are gone; the typecheck is the check.

-- Account deactivation takes a realtor's live listings down and logs it in ListingModerationLog.
-- That removal is done by the account owner, not an admin, so there is no admin to record; the
-- column was NOT NULL and the write failed, rolling back the whole deactivation. The other audit
-- tables already allow a null actor for system-initiated actions. Additive and reversible.
ALTER TABLE "ListingModerationLog" ALTER COLUMN "actorAdminId" DROP NOT NULL;

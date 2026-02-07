-- AlterTable TaskProgress: completedByUserId -> completedByUserIds (array of userId)
ALTER TABLE "TaskProgress" ADD COLUMN "completedByUserIds" JSONB NOT NULL DEFAULT '[]';

-- Migrate: copy completedByUserId into array where set
UPDATE "TaskProgress"
SET "completedByUserIds" = jsonb_build_array("completedByUserId")
WHERE "completedByUserId" IS NOT NULL;

-- Drop old columns
ALTER TABLE "TaskProgress" DROP COLUMN "completedByUserId";
ALTER TABLE "TaskProgress" DROP COLUMN "completedAt";

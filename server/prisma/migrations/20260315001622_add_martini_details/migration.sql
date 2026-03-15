-- AlterTable
ALTER TABLE "MartiniRating" ADD COLUMN     "spirit" TEXT,
ADD COLUMN     "strength" TEXT,
ADD COLUMN     "style" TEXT,
ALTER COLUMN "martiniName" SET DEFAULT '';

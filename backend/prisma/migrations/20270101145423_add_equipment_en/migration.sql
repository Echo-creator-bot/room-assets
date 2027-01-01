-- AlterTable
ALTER TABLE "Room" ADD COLUMN     "equipmentEn" TEXT[] DEFAULT ARRAY[]::TEXT[],
ALTER COLUMN "equipment" SET DEFAULT ARRAY[]::TEXT[];

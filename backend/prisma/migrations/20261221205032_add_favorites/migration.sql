-- CreateTable
CREATE TABLE "UserFavoriteRoom" (
    "id" TEXT NOT NULL,
    "userId" TEXT NOT NULL,
    "roomId" TEXT NOT NULL,

    CONSTRAINT "UserFavoriteRoom_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE UNIQUE INDEX "UserFavoriteRoom_userId_roomId_key" ON "UserFavoriteRoom"("userId", "roomId");

-- AddForeignKey
ALTER TABLE "UserFavoriteRoom" ADD CONSTRAINT "UserFavoriteRoom_userId_fkey" FOREIGN KEY ("userId") REFERENCES "User"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "UserFavoriteRoom" ADD CONSTRAINT "UserFavoriteRoom_roomId_fkey" FOREIGN KEY ("roomId") REFERENCES "Room"("id") ON DELETE CASCADE ON UPDATE CASCADE;

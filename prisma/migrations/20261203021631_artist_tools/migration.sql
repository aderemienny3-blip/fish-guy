-- AlterTable
ALTER TABLE "Track" ADD COLUMN     "submittedByArtist" BOOLEAN NOT NULL DEFAULT false,
ADD COLUMN     "syncAvailable" BOOLEAN NOT NULL DEFAULT false;

-- CreateTable
CREATE TABLE "ArtistInvite" (
    "id" TEXT NOT NULL,
    "token" TEXT NOT NULL,
    "label" TEXT NOT NULL,
    "expiresAt" TIMESTAMP(3) NOT NULL,
    "usedAt" TIMESTAMP(3),
    "artistId" TEXT,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "ArtistInvite_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "SyncRequest" (
    "id" TEXT NOT NULL,
    "trackId" TEXT NOT NULL,
    "name" TEXT NOT NULL,
    "email" TEXT NOT NULL,
    "company" TEXT,
    "useType" TEXT NOT NULL,
    "details" TEXT NOT NULL,
    "territory" TEXT,
    "duration" TEXT,
    "budgetKobo" INTEGER,
    "status" TEXT NOT NULL DEFAULT 'NEW',
    "quoteKobo" INTEGER,
    "note" TEXT,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "SyncRequest_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE UNIQUE INDEX "ArtistInvite_token_key" ON "ArtistInvite"("token");

-- CreateIndex
CREATE INDEX "SyncRequest_status_createdAt_idx" ON "SyncRequest"("status", "createdAt");

-- CreateIndex
CREATE INDEX "SyncRequest_email_createdAt_idx" ON "SyncRequest"("email", "createdAt");

-- AddForeignKey
ALTER TABLE "ArtistInvite" ADD CONSTRAINT "ArtistInvite_artistId_fkey" FOREIGN KEY ("artistId") REFERENCES "Artist"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "SyncRequest" ADD CONSTRAINT "SyncRequest_trackId_fkey" FOREIGN KEY ("trackId") REFERENCES "Track"("id") ON DELETE CASCADE ON UPDATE CASCADE;

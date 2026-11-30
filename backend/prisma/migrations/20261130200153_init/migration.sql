-- CreateEnum
CREATE TYPE "EvidenceType" AS ENUM ('PHOTO', 'AUDIO', 'TEXT');

-- CreateTable
CREATE TABLE "advent_days" (
    "day" INTEGER NOT NULL,
    "reference" TEXT NOT NULL,
    "verse" TEXT NOT NULL,
    "challenge" TEXT NOT NULL,
    "evidenceType" "EvidenceType" NOT NULL,
    "icon" TEXT NOT NULL,

    CONSTRAINT "advent_days_pkey" PRIMARY KEY ("day")
);

-- CreateTable
CREATE TABLE "participants" (
    "id" TEXT NOT NULL,
    "name" TEXT NOT NULL,
    "email" TEXT,
    "avatarColor" TEXT NOT NULL DEFAULT '#7c3aed',
    "lives" INTEGER NOT NULL DEFAULT 3,
    "streak" INTEGER NOT NULL DEFAULT 0,
    "bestStreak" INTEGER NOT NULL DEFAULT 0,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "participants_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "day_progress" (
    "id" TEXT NOT NULL,
    "participantId" TEXT NOT NULL,
    "day" INTEGER NOT NULL,
    "verseReadAt" TIMESTAMP(3),
    "completedAt" TIMESTAMP(3),
    "lifeLostAt" TIMESTAMP(3),
    "evidenceType" "EvidenceType",
    "evidenceText" TEXT,
    "evidenceData" BYTEA,
    "evidenceMime" TEXT,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "day_progress_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE INDEX "day_progress_participantId_idx" ON "day_progress"("participantId");

-- CreateIndex
CREATE UNIQUE INDEX "day_progress_participantId_day_key" ON "day_progress"("participantId", "day");

-- AddForeignKey
ALTER TABLE "day_progress" ADD CONSTRAINT "day_progress_participantId_fkey" FOREIGN KEY ("participantId") REFERENCES "participants"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "day_progress" ADD CONSTRAINT "day_progress_day_fkey" FOREIGN KEY ("day") REFERENCES "advent_days"("day") ON DELETE CASCADE ON UPDATE CASCADE;

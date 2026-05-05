-- Add curation workflow fields to movies
ALTER TABLE "Movie"
ADD COLUMN "tmdbId" INTEGER,
ADD COLUMN "isPublished" BOOLEAN NOT NULL DEFAULT false;

-- videoKey becomes optional for pre-curation records
ALTER TABLE "Movie"
ALTER COLUMN "videoKey" DROP NOT NULL;

-- Ensure one TMDB movie maps to one catalog entry
CREATE UNIQUE INDEX "Movie_tmdbId_key" ON "Movie"("tmdbId");

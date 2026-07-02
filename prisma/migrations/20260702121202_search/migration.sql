-- Fuzzy name matching needs the trigram extension.
CREATE EXTENSION IF NOT EXISTS pg_trgm;

-- Full-text search vectors as GENERATED STORED columns (auto-maintained by
-- Postgres). Prisma can't express GENERATED, so this is hand-authored; the
-- schema keeps the column as Unsupported("tsvector") to avoid drift.
ALTER TABLE "Organization" ADD COLUMN "searchVector" tsvector
  GENERATED ALWAYS AS (
    to_tsvector(
      'simple',
      coalesce("name", '') || ' ' ||
      coalesce("description", '') || ' ' ||
      coalesce("region", '') || ' ' ||
      coalesce("country", '')
    )
  ) STORED;

ALTER TABLE "Person" ADD COLUMN "searchVector" tsvector
  GENERATED ALWAYS AS (
    to_tsvector(
      'simple',
      coalesce("fullName", '') || ' ' ||
      coalesce("bio", '') || ' ' ||
      coalesce("region", '') || ' ' ||
      coalesce("country", '')
    )
  ) STORED;

-- CreateIndex
CREATE INDEX "Organization_searchVector_idx" ON "Organization" USING GIN ("searchVector");

-- CreateIndex
CREATE INDEX "organization_name_trgm" ON "Organization" USING GIN ("name" gin_trgm_ops);

-- CreateIndex
CREATE INDEX "Person_searchVector_idx" ON "Person" USING GIN ("searchVector");

-- CreateIndex
CREATE INDEX "person_fullname_trgm" ON "Person" USING GIN ("fullName" gin_trgm_ops);

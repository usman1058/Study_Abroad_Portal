-- Catalog visibility for universities. Inactive universities are kept (and
-- keep their programs) but are hidden from the course catalog and pickers.
ALTER TABLE "University" ADD COLUMN "isActive" BOOLEAN NOT NULL DEFAULT true;

CREATE INDEX "University_country_isActive_idx" ON "University"("country", "isActive");

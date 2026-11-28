CREATE TYPE "BlogStatus" AS ENUM ('DRAFT', 'SCHEDULED', 'PUBLISHED', 'ARCHIVED');
CREATE TYPE "BlogCategory" AS ENUM ('STUDY_GUIDE', 'SCHOLARSHIP', 'PROGRAM', 'SHORT_COURSE', 'NEWS');

CREATE TABLE "BlogPost" (
    "id" TEXT NOT NULL,
    "slug" TEXT NOT NULL,
    "title" TEXT NOT NULL,
    "excerpt" VARCHAR(500) NOT NULL,
    "contentMarkdown" TEXT NOT NULL,
    "coverImageUrl" TEXT,
    "category" "BlogCategory" NOT NULL DEFAULT 'STUDY_GUIDE',
    "status" "BlogStatus" NOT NULL DEFAULT 'DRAFT',
    "featured" BOOLEAN NOT NULL DEFAULT false,
    "tags" TEXT[] NOT NULL DEFAULT ARRAY[]::TEXT[],
    "seoTitle" VARCHAR(70),
    "seoDescription" VARCHAR(180),
    "scheduledAt" TIMESTAMP(3),
    "publishedAt" TIMESTAMP(3),
    "adBreakAfterParagraph" INTEGER NOT NULL DEFAULT 4,
    "authorId" TEXT NOT NULL,
    "scholarshipId" TEXT,
    "programId" TEXT,
    "shortCourseId" TEXT,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,
    CONSTRAINT "BlogPost_pkey" PRIMARY KEY ("id"),
    CONSTRAINT "BlogPost_authorId_fkey" FOREIGN KEY ("authorId") REFERENCES "User"("id") ON DELETE RESTRICT ON UPDATE CASCADE,
    CONSTRAINT "BlogPost_scholarshipId_fkey" FOREIGN KEY ("scholarshipId") REFERENCES "Scholarship"("id") ON DELETE SET NULL ON UPDATE CASCADE,
    CONSTRAINT "BlogPost_programId_fkey" FOREIGN KEY ("programId") REFERENCES "Program"("id") ON DELETE SET NULL ON UPDATE CASCADE,
    CONSTRAINT "BlogPost_shortCourseId_fkey" FOREIGN KEY ("shortCourseId") REFERENCES "ShortCourse"("id") ON DELETE SET NULL ON UPDATE CASCADE
);

CREATE UNIQUE INDEX "BlogPost_slug_key" ON "BlogPost"("slug");
CREATE INDEX "BlogPost_status_scheduledAt_idx" ON "BlogPost"("status", "scheduledAt");
CREATE INDEX "BlogPost_status_publishedAt_idx" ON "BlogPost"("status", "publishedAt");
CREATE INDEX "BlogPost_category_status_idx" ON "BlogPost"("category", "status");
CREATE INDEX "BlogPost_scholarshipId_idx" ON "BlogPost"("scholarshipId");

ALTER TYPE "Role" ADD VALUE 'PLATFORM_STAFF';

ALTER TABLE "User" ADD COLUMN "agencyOwnerId" TEXT,
                   ADD COLUMN "staffPermissions" TEXT[] NOT NULL DEFAULT ARRAY[]::TEXT[],
                   ADD COLUMN "platformManaged" BOOLEAN NOT NULL DEFAULT false;
ALTER TABLE "User" ADD CONSTRAINT "User_agencyOwnerId_fkey"
  FOREIGN KEY ("agencyOwnerId") REFERENCES "User"("id") ON DELETE RESTRICT ON UPDATE CASCADE;
CREATE INDEX "User_agencyOwnerId_idx" ON "User"("agencyOwnerId");

-- Use account creation as ownership evidence. A counselor assignment alone
-- cannot move a student into another agency or expose their records.
UPDATE "User" AS member SET "agencyOwnerId" = owner.id
FROM "User" AS owner
WHERE member."createdById" = owner.id
  AND owner.role IN ('AGENCY', 'MANAGER') AND member.role IN ('COUNSELOR', 'STUDENT');

UPDATE "User" AS student SET "agencyOwnerId" = consultant."agencyOwnerId"
FROM "User" AS consultant
WHERE student."createdById" = consultant.id AND student.role = 'STUDENT'
  AND consultant.role = 'COUNSELOR' AND consultant."agencyOwnerId" IS NOT NULL;

UPDATE "User" AS student SET "platformManaged" = true
WHERE student.role = 'STUDENT' AND student."agencyOwnerId" IS NULL AND (
  EXISTS (SELECT 1 FROM "User" AS creator WHERE creator.id = student."createdById" AND creator.role = 'SUPER_ADMIN')
  OR (student."createdById" IS NULL AND EXISTS (
    SELECT 1 FROM "User" AS admin WHERE admin.id = student."assignedCounselorId" AND admin.role = 'SUPER_ADMIN'
  ))
  OR EXISTS (
    SELECT 1 FROM "User" AS consultant JOIN "User" AS admin ON admin.id = consultant."createdById"
    WHERE consultant.id = student."createdById" AND consultant.role = 'COUNSELOR'
      AND consultant."agencyOwnerId" IS NULL AND admin.role = 'SUPER_ADMIN'
  )
);

UPDATE "User" SET role = 'AGENCY' WHERE role = 'MANAGER';

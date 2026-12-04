ALTER TABLE "User" ADD COLUMN "passportExpiry" DATE, ADD COLUMN "companyLogo" TEXT;
ALTER TABLE "Program" ADD COLUMN "visaApplicationFee" DECIMAL(12,2), ADD COLUMN "otherCharges" DECIMAL(12,2);

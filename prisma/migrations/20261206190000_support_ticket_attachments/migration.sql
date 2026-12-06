CREATE TABLE "SupportAttachment" (
    "id" TEXT NOT NULL,
    "replyId" TEXT NOT NULL,
    "name" TEXT NOT NULL,
    "contentType" TEXT NOT NULL,
    "size" INTEGER NOT NULL,
    "content" BYTEA NOT NULL,
    CONSTRAINT "SupportAttachment_pkey" PRIMARY KEY ("id")
);
CREATE INDEX "SupportAttachment_replyId_idx" ON "SupportAttachment"("replyId");
ALTER TABLE "SupportAttachment" ADD CONSTRAINT "SupportAttachment_replyId_fkey"
  FOREIGN KEY ("replyId") REFERENCES "SupportReply"("id") ON DELETE CASCADE ON UPDATE CASCADE;

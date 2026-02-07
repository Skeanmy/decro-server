-- CreateTable
CREATE TABLE "TodoPackage" (
    "id" TEXT NOT NULL,
    "familyId" TEXT NOT NULL,
    "taskId" TEXT NOT NULL,
    "title" TEXT,
    "groups" JSONB NOT NULL DEFAULT '[]',
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "TodoPackage_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE UNIQUE INDEX "TodoPackage_familyId_taskId_key" ON "TodoPackage"("familyId", "taskId");

-- AddForeignKey
ALTER TABLE "TodoPackage" ADD CONSTRAINT "TodoPackage_familyId_fkey" FOREIGN KEY ("familyId") REFERENCES "Family"("id") ON DELETE CASCADE ON UPDATE CASCADE;

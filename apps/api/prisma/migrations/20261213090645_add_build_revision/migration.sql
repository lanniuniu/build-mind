-- CreateTable
CREATE TABLE `BuildRevision` (
    `id` VARCHAR(30) NOT NULL,
    `buildId` VARCHAR(30) NOT NULL,
    `revision` INTEGER NOT NULL,
    `name` VARCHAR(100) NOT NULL,
    `description` TEXT NULL,
    `status` ENUM('draft', 'published', 'archived') NOT NULL,
    `snapshot` JSON NOT NULL,
    `changeType` VARCHAR(30) NOT NULL DEFAULT 'manual',
    `changeSummary` VARCHAR(500) NULL,
    `createdAt` DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),

    INDEX `BuildRevision_buildId_createdAt_idx`(`buildId`, `createdAt`),
    UNIQUE INDEX `BuildRevision_buildId_revision_key`(`buildId`, `revision`),
    PRIMARY KEY (`id`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

-- AddForeignKey
ALTER TABLE `BuildRevision` ADD CONSTRAINT `BuildRevision_buildId_fkey` FOREIGN KEY (`buildId`) REFERENCES `Build`(`id`) ON DELETE CASCADE ON UPDATE CASCADE;

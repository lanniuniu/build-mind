-- AlterTable
ALTER TABLE `Equipment` ADD COLUMN `gameVersionId` VARCHAR(30) NULL;

-- AlterTable
ALTER TABLE `EquipmentSet` ADD COLUMN `gameVersionId` VARCHAR(30) NULL;

-- CreateTable
CREATE TABLE `Game` (
    `id` VARCHAR(30) NOT NULL,
    `name` VARCHAR(100) NOT NULL,
    `slug` VARCHAR(100) NOT NULL,
    `description` TEXT NULL,
    `createdAt` DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
    `updatedAt` DATETIME(3) NOT NULL,

    UNIQUE INDEX `Game_slug_key`(`slug`),
    INDEX `Game_name_idx`(`name`),
    PRIMARY KEY (`id`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

-- CreateTable
CREATE TABLE `GameVersion` (
    `id` VARCHAR(30) NOT NULL,
    `gameId` VARCHAR(30) NOT NULL,
    `version` VARCHAR(50) NOT NULL,
    `name` VARCHAR(100) NULL,
    `description` TEXT NULL,
    `isCurrent` BOOLEAN NOT NULL DEFAULT false,
    `status` ENUM('draft', 'active', 'archived') NOT NULL DEFAULT 'draft',
    `releasedAt` DATETIME(3) NULL,
    `createdAt` DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
    `updatedAt` DATETIME(3) NOT NULL,

    INDEX `GameVersion_gameId_isCurrent_idx`(`gameId`, `isCurrent`),
    INDEX `GameVersion_status_idx`(`status`),
    UNIQUE INDEX `GameVersion_gameId_version_key`(`gameId`, `version`),
    PRIMARY KEY (`id`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

-- CreateIndex
CREATE INDEX `Equipment_gameVersionId_idx` ON `Equipment`(`gameVersionId`);

-- CreateIndex
CREATE INDEX `EquipmentSet_gameVersionId_idx` ON `EquipmentSet`(`gameVersionId`);

-- AddForeignKey
ALTER TABLE `GameVersion` ADD CONSTRAINT `GameVersion_gameId_fkey` FOREIGN KEY (`gameId`) REFERENCES `Game`(`id`) ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE `Equipment` ADD CONSTRAINT `Equipment_gameVersionId_fkey` FOREIGN KEY (`gameVersionId`) REFERENCES `GameVersion`(`id`) ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE `EquipmentSet` ADD CONSTRAINT `EquipmentSet_gameVersionId_fkey` FOREIGN KEY (`gameVersionId`) REFERENCES `GameVersion`(`id`) ON DELETE RESTRICT ON UPDATE CASCADE;

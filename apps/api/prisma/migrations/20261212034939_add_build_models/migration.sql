-- CreateTable
CREATE TABLE `Build` (
    `id` VARCHAR(30) NOT NULL,
    `gameVersionId` VARCHAR(30) NOT NULL,
    `name` VARCHAR(100) NOT NULL,
    `description` TEXT NULL,
    `status` ENUM('draft', 'published', 'archived') NOT NULL DEFAULT 'draft',
    `createdAt` DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
    `updatedAt` DATETIME(3) NOT NULL,

    INDEX `Build_gameVersionId_idx`(`gameVersionId`),
    INDEX `Build_status_idx`(`status`),
    INDEX `Build_updatedAt_idx`(`updatedAt`),
    PRIMARY KEY (`id`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

-- CreateTable
CREATE TABLE `BuildEquipment` (
    `id` VARCHAR(30) NOT NULL,
    `buildId` VARCHAR(30) NOT NULL,
    `equipmentId` VARCHAR(30) NOT NULL,
    `slot` ENUM('sword', 'dual_swords', 'spear', 'helmet', 'chest', 'gloves', 'legs', 'boots', 'accessory') NOT NULL,
    `slotIndex` INTEGER NOT NULL DEFAULT 1,
    `createdAt` DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
    `updatedAt` DATETIME(3) NOT NULL,

    INDEX `BuildEquipment_buildId_idx`(`buildId`),
    INDEX `BuildEquipment_equipmentId_idx`(`equipmentId`),
    UNIQUE INDEX `BuildEquipment_buildId_slot_slotIndex_key`(`buildId`, `slot`, `slotIndex`),
    PRIMARY KEY (`id`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

-- CreateTable
CREATE TABLE `BuildSkill` (
    `id` VARCHAR(30) NOT NULL,
    `buildId` VARCHAR(30) NOT NULL,
    `skillId` VARCHAR(30) NOT NULL,
    `level` INTEGER NOT NULL DEFAULT 1,
    `createdAt` DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
    `updatedAt` DATETIME(3) NOT NULL,

    INDEX `BuildSkill_buildId_idx`(`buildId`),
    INDEX `BuildSkill_skillId_idx`(`skillId`),
    UNIQUE INDEX `BuildSkill_buildId_skillId_key`(`buildId`, `skillId`),
    PRIMARY KEY (`id`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

-- AddForeignKey
ALTER TABLE `Build` ADD CONSTRAINT `Build_gameVersionId_fkey` FOREIGN KEY (`gameVersionId`) REFERENCES `GameVersion`(`id`) ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE `BuildEquipment` ADD CONSTRAINT `BuildEquipment_buildId_fkey` FOREIGN KEY (`buildId`) REFERENCES `Build`(`id`) ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE `BuildEquipment` ADD CONSTRAINT `BuildEquipment_equipmentId_fkey` FOREIGN KEY (`equipmentId`) REFERENCES `Equipment`(`id`) ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE `BuildSkill` ADD CONSTRAINT `BuildSkill_buildId_fkey` FOREIGN KEY (`buildId`) REFERENCES `Build`(`id`) ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE `BuildSkill` ADD CONSTRAINT `BuildSkill_skillId_fkey` FOREIGN KEY (`skillId`) REFERENCES `Skill`(`id`) ON DELETE RESTRICT ON UPDATE CASCADE;

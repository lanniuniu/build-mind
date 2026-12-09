-- CreateTable
CREATE TABLE `Equipment` (
    `id` VARCHAR(30) NOT NULL,
    `name` VARCHAR(100) NOT NULL,
    `category` ENUM('weapon', 'armor', 'accessory') NOT NULL,
    `slot` ENUM('sword', 'dual_swords', 'spear', 'helmet', 'chest', 'gloves', 'legs', 'boots', 'accessory') NOT NULL,
    `rarity` ENUM('common', 'rare', 'epic', 'legendary') NOT NULL,
    `level` INTEGER NOT NULL DEFAULT 1,
    `description` TEXT NULL,
    `icon` VARCHAR(255) NULL,
    `gameVersion` VARCHAR(50) NOT NULL,
    `source` VARCHAR(500) NULL,
    `verified` BOOLEAN NOT NULL DEFAULT false,
    `setId` VARCHAR(30) NULL,
    `createdAt` DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
    `updatedAt` DATETIME(3) NOT NULL,

    INDEX `Equipment_category_idx`(`category`),
    INDEX `Equipment_slot_idx`(`slot`),
    INDEX `Equipment_rarity_idx`(`rarity`),
    INDEX `Equipment_name_idx`(`name`),
    INDEX `Equipment_gameVersion_idx`(`gameVersion`),
    PRIMARY KEY (`id`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

-- CreateTable
CREATE TABLE `EquipmentStat` (
    `id` VARCHAR(30) NOT NULL,
    `equipmentId` VARCHAR(30) NOT NULL,
    `name` VARCHAR(100) NOT NULL,
    `value` VARCHAR(100) NOT NULL,
    `sortOrder` INTEGER NOT NULL DEFAULT 0,

    INDEX `EquipmentStat_equipmentId_idx`(`equipmentId`),
    PRIMARY KEY (`id`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

-- CreateTable
CREATE TABLE `EquipmentAffix` (
    `id` VARCHAR(30) NOT NULL,
    `equipmentId` VARCHAR(30) NOT NULL,
    `name` VARCHAR(100) NOT NULL,
    `description` TEXT NOT NULL,
    `value` VARCHAR(100) NULL,
    `sortOrder` INTEGER NOT NULL DEFAULT 0,

    INDEX `EquipmentAffix_equipmentId_idx`(`equipmentId`),
    PRIMARY KEY (`id`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

-- CreateTable
CREATE TABLE `EquipmentSet` (
    `id` VARCHAR(30) NOT NULL,
    `name` VARCHAR(100) NOT NULL,
    `description` TEXT NULL,
    `createdAt` DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
    `updatedAt` DATETIME(3) NOT NULL,

    PRIMARY KEY (`id`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

-- CreateTable
CREATE TABLE `EquipmentSetBonus` (
    `id` VARCHAR(30) NOT NULL,
    `setId` VARCHAR(30) NOT NULL,
    `requiredCount` INTEGER NOT NULL,
    `name` VARCHAR(100) NOT NULL,
    `description` TEXT NOT NULL,

    INDEX `EquipmentSetBonus_setId_idx`(`setId`),
    PRIMARY KEY (`id`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

-- AddForeignKey
ALTER TABLE `Equipment` ADD CONSTRAINT `Equipment_setId_fkey` FOREIGN KEY (`setId`) REFERENCES `EquipmentSet`(`id`) ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE `EquipmentStat` ADD CONSTRAINT `EquipmentStat_equipmentId_fkey` FOREIGN KEY (`equipmentId`) REFERENCES `Equipment`(`id`) ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE `EquipmentAffix` ADD CONSTRAINT `EquipmentAffix_equipmentId_fkey` FOREIGN KEY (`equipmentId`) REFERENCES `Equipment`(`id`) ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE `EquipmentSetBonus` ADD CONSTRAINT `EquipmentSetBonus_setId_fkey` FOREIGN KEY (`setId`) REFERENCES `EquipmentSet`(`id`) ON DELETE CASCADE ON UPDATE CASCADE;

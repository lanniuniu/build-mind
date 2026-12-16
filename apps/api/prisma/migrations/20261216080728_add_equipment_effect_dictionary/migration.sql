/*
  Warnings:

  - A unique constraint covering the columns `[gameVersionId,name]` on the table `EquipmentSet` will be added. If there are existing duplicate values, this will fail.
  - A unique constraint covering the columns `[setId,requiredCount]` on the table `EquipmentSetBonus` will be added. If there are existing duplicate values, this will fail.

*/
-- AlterTable
ALTER TABLE `Equipment` ADD COLUMN `blockValue` INTEGER NULL,
    ADD COLUMN `breakValue` INTEGER NULL;

-- AlterTable
ALTER TABLE `EquipmentAffix` ADD COLUMN `effectDefinitionId` VARCHAR(191) NULL,
    ADD COLUMN `type` ENUM('innate', 'random', 'fixed') NOT NULL DEFAULT 'innate',
    MODIFY `description` TEXT NULL;

-- AlterTable
ALTER TABLE `EquipmentSetBonus` ADD COLUMN `effectDefinitionId` VARCHAR(191) NULL;

-- AlterTable
ALTER TABLE `SkillEffect` ADD COLUMN `effectDefinitionId` VARCHAR(191) NULL;

-- CreateTable
CREATE TABLE `EffectDefinition` (
    `id` VARCHAR(30) NOT NULL,
    `gameVersionId` VARCHAR(30) NOT NULL,
    `code` VARCHAR(100) NOT NULL,
    `name` VARCHAR(100) NOT NULL,
    `category` VARCHAR(50) NOT NULL,
    `description` TEXT NULL,
    `source` VARCHAR(500) NULL,
    `verified` BOOLEAN NOT NULL DEFAULT false,
    `createdAt` DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
    `updatedAt` DATETIME(3) NOT NULL,

    INDEX `EffectDefinition_gameVersionId_idx`(`gameVersionId`),
    INDEX `EffectDefinition_category_idx`(`category`),
    INDEX `EffectDefinition_name_idx`(`name`),
    UNIQUE INDEX `EffectDefinition_gameVersionId_code_key`(`gameVersionId`, `code`),
    PRIMARY KEY (`id`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

-- CreateTable
CREATE TABLE `EquipmentScaling` (
    `id` VARCHAR(30) NOT NULL,
    `equipmentId` VARCHAR(30) NOT NULL,
    `attribute` VARCHAR(50) NOT NULL,
    `grade` VARCHAR(20) NULL,
    `sortOrder` INTEGER NOT NULL DEFAULT 0,

    INDEX `EquipmentScaling_equipmentId_idx`(`equipmentId`),
    UNIQUE INDEX `EquipmentScaling_equipmentId_attribute_key`(`equipmentId`, `attribute`),
    PRIMARY KEY (`id`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

-- CreateIndex
CREATE INDEX `EquipmentAffix_effectDefinitionId_idx` ON `EquipmentAffix`(`effectDefinitionId`);

-- CreateIndex
CREATE UNIQUE INDEX `EquipmentSet_gameVersionId_name_key` ON `EquipmentSet`(`gameVersionId`, `name`);

-- CreateIndex
CREATE INDEX `EquipmentSetBonus_effectDefinitionId_idx` ON `EquipmentSetBonus`(`effectDefinitionId`);

-- CreateIndex
CREATE UNIQUE INDEX `EquipmentSetBonus_setId_requiredCount_key` ON `EquipmentSetBonus`(`setId`, `requiredCount`);

-- CreateIndex
CREATE INDEX `SkillEffect_effectDefinitionId_idx` ON `SkillEffect`(`effectDefinitionId`);

-- AddForeignKey
ALTER TABLE `EffectDefinition` ADD CONSTRAINT `EffectDefinition_gameVersionId_fkey` FOREIGN KEY (`gameVersionId`) REFERENCES `GameVersion`(`id`) ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE `EquipmentScaling` ADD CONSTRAINT `EquipmentScaling_equipmentId_fkey` FOREIGN KEY (`equipmentId`) REFERENCES `Equipment`(`id`) ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE `EquipmentAffix` ADD CONSTRAINT `EquipmentAffix_effectDefinitionId_fkey` FOREIGN KEY (`effectDefinitionId`) REFERENCES `EffectDefinition`(`id`) ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE `EquipmentSetBonus` ADD CONSTRAINT `EquipmentSetBonus_effectDefinitionId_fkey` FOREIGN KEY (`effectDefinitionId`) REFERENCES `EffectDefinition`(`id`) ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE `SkillEffect` ADD CONSTRAINT `SkillEffect_effectDefinitionId_fkey` FOREIGN KEY (`effectDefinitionId`) REFERENCES `EffectDefinition`(`id`) ON DELETE SET NULL ON UPDATE CASCADE;

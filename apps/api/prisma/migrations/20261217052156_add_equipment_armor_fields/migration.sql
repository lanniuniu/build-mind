-- AlterTable
ALTER TABLE `Equipment` ADD COLUMN `armorType` ENUM('light', 'medium', 'heavy') NULL,
    ADD COLUMN `style` ENUM('samurai', 'ninja') NULL,
    ADD COLUMN `toughness` INTEGER NULL,
    ADD COLUMN `weight` DECIMAL(6, 2) NULL,
    MODIFY `rarity` ENUM('common', 'rare', 'epic', 'legendary') NULL;

-- CreateTable
CREATE TABLE `EquipmentRequirement` (
    `id` VARCHAR(30) NOT NULL,
    `equipmentId` VARCHAR(30) NOT NULL,
    `requirementType` VARCHAR(30) NOT NULL DEFAULT 'standard',
    `attribute` VARCHAR(50) NOT NULL,
    `value` INTEGER NOT NULL,

    INDEX `EquipmentRequirement_equipmentId_idx`(`equipmentId`),
    UNIQUE INDEX `EquipmentRequirement_equipmentId_requirementType_attribute_key`(`equipmentId`, `requirementType`, `attribute`),
    PRIMARY KEY (`id`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

-- AddForeignKey
ALTER TABLE `EquipmentRequirement` ADD CONSTRAINT `EquipmentRequirement_equipmentId_fkey` FOREIGN KEY (`equipmentId`) REFERENCES `Equipment`(`id`) ON DELETE CASCADE ON UPDATE CASCADE;

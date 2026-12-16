/*
  Warnings:

  - You are about to alter the column `effectDefinitionId` on the `EquipmentAffix` table. The data in that column could be lost. The data in that column will be cast from `VarChar(191)` to `VarChar(30)`.
  - You are about to alter the column `effectDefinitionId` on the `EquipmentSetBonus` table. The data in that column could be lost. The data in that column will be cast from `VarChar(191)` to `VarChar(30)`.
  - You are about to alter the column `effectDefinitionId` on the `SkillEffect` table. The data in that column could be lost. The data in that column will be cast from `VarChar(191)` to `VarChar(30)`.

*/
-- DropForeignKey
ALTER TABLE `EquipmentAffix` DROP FOREIGN KEY `EquipmentAffix_effectDefinitionId_fkey`;

-- DropForeignKey
ALTER TABLE `EquipmentSetBonus` DROP FOREIGN KEY `EquipmentSetBonus_effectDefinitionId_fkey`;

-- DropForeignKey
ALTER TABLE `SkillEffect` DROP FOREIGN KEY `SkillEffect_effectDefinitionId_fkey`;

-- AlterTable
ALTER TABLE `EquipmentAffix` MODIFY `effectDefinitionId` VARCHAR(30) NULL;

-- AlterTable
ALTER TABLE `EquipmentSetBonus` MODIFY `effectDefinitionId` VARCHAR(30) NULL;

-- AlterTable
ALTER TABLE `SkillEffect` MODIFY `effectDefinitionId` VARCHAR(30) NULL;

-- AddForeignKey
ALTER TABLE `EquipmentAffix` ADD CONSTRAINT `EquipmentAffix_effectDefinitionId_fkey` FOREIGN KEY (`effectDefinitionId`) REFERENCES `EffectDefinition`(`id`) ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE `EquipmentSetBonus` ADD CONSTRAINT `EquipmentSetBonus_effectDefinitionId_fkey` FOREIGN KEY (`effectDefinitionId`) REFERENCES `EffectDefinition`(`id`) ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE `SkillEffect` ADD CONSTRAINT `SkillEffect_effectDefinitionId_fkey` FOREIGN KEY (`effectDefinitionId`) REFERENCES `EffectDefinition`(`id`) ON DELETE SET NULL ON UPDATE CASCADE;

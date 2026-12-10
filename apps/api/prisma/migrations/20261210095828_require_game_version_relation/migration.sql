/*
  Warnings:

  - Made the column `gameVersionId` on table `Equipment` required. This step will fail if there are existing NULL values in that column.
  - Made the column `gameVersionId` on table `EquipmentSet` required. This step will fail if there are existing NULL values in that column.

*/
-- DropForeignKey
ALTER TABLE `Equipment` DROP FOREIGN KEY `Equipment_gameVersionId_fkey`;

-- DropForeignKey
ALTER TABLE `EquipmentSet` DROP FOREIGN KEY `EquipmentSet_gameVersionId_fkey`;

-- AlterTable
ALTER TABLE `Equipment` MODIFY `gameVersionId` VARCHAR(30) NOT NULL;

-- AlterTable
ALTER TABLE `EquipmentSet` MODIFY `gameVersionId` VARCHAR(30) NOT NULL;

-- AddForeignKey
ALTER TABLE `Equipment` ADD CONSTRAINT `Equipment_gameVersionId_fkey` FOREIGN KEY (`gameVersionId`) REFERENCES `GameVersion`(`id`) ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE `EquipmentSet` ADD CONSTRAINT `EquipmentSet_gameVersionId_fkey` FOREIGN KEY (`gameVersionId`) REFERENCES `GameVersion`(`id`) ON DELETE RESTRICT ON UPDATE CASCADE;

-- AlterTable
ALTER TABLE `EquipmentStat` ADD COLUMN `effectDefinitionId` VARCHAR(30) NULL;

-- CreateIndex
CREATE INDEX `EquipmentStat_effectDefinitionId_idx` ON `EquipmentStat`(`effectDefinitionId`);

-- AddForeignKey
ALTER TABLE `EquipmentStat` ADD CONSTRAINT `EquipmentStat_effectDefinitionId_fkey` FOREIGN KEY (`effectDefinitionId`) REFERENCES `EffectDefinition`(`id`) ON DELETE SET NULL ON UPDATE CASCADE;

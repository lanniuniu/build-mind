/*
  Warnings:

  - You are about to drop the column `gameVersion` on the `Equipment` table. All the data in the column will be lost.

*/
-- DropIndex
DROP INDEX `Equipment_gameVersion_idx` ON `Equipment`;

-- AlterTable
ALTER TABLE `Equipment` DROP COLUMN `gameVersion`;

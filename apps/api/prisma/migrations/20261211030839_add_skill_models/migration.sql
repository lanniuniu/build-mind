-- CreateTable
CREATE TABLE `Skill` (
    `id` VARCHAR(30) NOT NULL,
    `gameVersionId` VARCHAR(30) NOT NULL,
    `name` VARCHAR(100) NOT NULL,
    `slug` VARCHAR(100) NOT NULL,
    `category` VARCHAR(50) NOT NULL,
    `weaponType` VARCHAR(50) NULL,
    `description` TEXT NULL,
    `icon` VARCHAR(255) NULL,
    `maxLevel` INTEGER NOT NULL DEFAULT 1,
    `source` VARCHAR(500) NULL,
    `verified` BOOLEAN NOT NULL DEFAULT false,
    `createdAt` DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
    `updatedAt` DATETIME(3) NOT NULL,

    INDEX `Skill_gameVersionId_idx`(`gameVersionId`),
    INDEX `Skill_category_idx`(`category`),
    INDEX `Skill_weaponType_idx`(`weaponType`),
    INDEX `Skill_name_idx`(`name`),
    UNIQUE INDEX `Skill_gameVersionId_slug_key`(`gameVersionId`, `slug`),
    PRIMARY KEY (`id`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

-- CreateTable
CREATE TABLE `SkillEffect` (
    `id` VARCHAR(30) NOT NULL,
    `skillId` VARCHAR(30) NOT NULL,
    `effectType` VARCHAR(50) NOT NULL,
    `target` VARCHAR(50) NULL,
    `value` VARCHAR(100) NOT NULL,
    `unit` VARCHAR(30) NULL,
    `condition` TEXT NULL,
    `description` TEXT NULL,
    `level` INTEGER NULL,
    `sortOrder` INTEGER NOT NULL DEFAULT 0,
    `createdAt` DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
    `updatedAt` DATETIME(3) NOT NULL,

    INDEX `SkillEffect_skillId_idx`(`skillId`),
    INDEX `SkillEffect_effectType_idx`(`effectType`),
    PRIMARY KEY (`id`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

-- CreateTable
CREATE TABLE `SkillPrerequisite` (
    `id` VARCHAR(30) NOT NULL,
    `skillId` VARCHAR(30) NOT NULL,
    `prerequisiteSkillId` VARCHAR(30) NOT NULL,
    `requiredLevel` INTEGER NOT NULL DEFAULT 1,
    `createdAt` DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),

    INDEX `SkillPrerequisite_prerequisiteSkillId_idx`(`prerequisiteSkillId`),
    UNIQUE INDEX `SkillPrerequisite_skillId_prerequisiteSkillId_key`(`skillId`, `prerequisiteSkillId`),
    PRIMARY KEY (`id`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

-- AddForeignKey
ALTER TABLE `Skill` ADD CONSTRAINT `Skill_gameVersionId_fkey` FOREIGN KEY (`gameVersionId`) REFERENCES `GameVersion`(`id`) ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE `SkillEffect` ADD CONSTRAINT `SkillEffect_skillId_fkey` FOREIGN KEY (`skillId`) REFERENCES `Skill`(`id`) ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE `SkillPrerequisite` ADD CONSTRAINT `SkillPrerequisite_skillId_fkey` FOREIGN KEY (`skillId`) REFERENCES `Skill`(`id`) ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE `SkillPrerequisite` ADD CONSTRAINT `SkillPrerequisite_prerequisiteSkillId_fkey` FOREIGN KEY (`prerequisiteSkillId`) REFERENCES `Skill`(`id`) ON DELETE CASCADE ON UPDATE CASCADE;

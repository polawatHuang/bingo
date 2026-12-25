-- BINGODEE complete MySQL migration sequence
-- Import this file only into an empty database. Do not run it alongside mysql-schema.sql.
-- Generated from backend/prisma/migrations in chronological order.

-- Migration: 20261224170000_foundation
-- CreateTable
CREATE TABLE `User` (
    `id` VARCHAR(30) NOT NULL,
    `name` VARCHAR(120) NOT NULL,
    `email` VARCHAR(254) NOT NULL,
    `passwordHash` VARCHAR(255) NOT NULL,
    `role` ENUM('SUPER_ADMIN', 'ORGANIZER') NOT NULL DEFAULT 'ORGANIZER',
    `status` ENUM('ACTIVE', 'DISABLED') NOT NULL DEFAULT 'ACTIVE',
    `createdAt` DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
    `updatedAt` DATETIME(3) NOT NULL,

    UNIQUE INDEX `User_email_key`(`email`),
    INDEX `User_role_status_idx`(`role`, `status`),
    PRIMARY KEY (`id`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

-- CreateTable
CREATE TABLE `Session` (
    `id` VARCHAR(36) NOT NULL,
    `userId` VARCHAR(30) NOT NULL,
    `refreshTokenHash` CHAR(64) NOT NULL,
    `expiresAt` DATETIME(3) NOT NULL,
    `revokedAt` DATETIME(3) NULL,
    `createdAt` DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),

    INDEX `Session_userId_revokedAt_idx`(`userId`, `revokedAt`),
    INDEX `Session_expiresAt_idx`(`expiresAt`),
    PRIMARY KEY (`id`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

-- CreateTable
CREATE TABLE `Event` (
    `id` VARCHAR(30) NOT NULL,
    `organizerId` VARCHAR(30) NOT NULL,
    `name` VARCHAR(160) NOT NULL,
    `description` TEXT NULL,
    `logoUrl` VARCHAR(2048) NULL,
    `coverUrl` VARCHAR(2048) NULL,
    `eventDate` DATETIME(3) NULL,
    `location` VARCHAR(255) NULL,
    `status` ENUM('DRAFT', 'PUBLISHED', 'REGISTRATION_OPEN', 'REGISTRATION_CLOSED', 'IN_PROGRESS', 'COMPLETED', 'CANCELLED') NOT NULL DEFAULT 'DRAFT',
    `createdAt` DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
    `updatedAt` DATETIME(3) NOT NULL,

    INDEX `Event_organizerId_status_eventDate_idx`(`organizerId`, `status`, `eventDate`),
    INDEX `Event_status_eventDate_idx`(`status`, `eventDate`),
    PRIMARY KEY (`id`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

-- AddForeignKey
ALTER TABLE `Session` ADD CONSTRAINT `Session_userId_fkey` FOREIGN KEY (`userId`) REFERENCES `User`(`id`) ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE `Event` ADD CONSTRAINT `Event_organizerId_fkey` FOREIGN KEY (`organizerId`) REFERENCES `User`(`id`) ON DELETE RESTRICT ON UPDATE CASCADE;

-- Migration: 20261224190000_game_platform
-- CreateTable
CREATE TABLE `Game` (
    `id` VARCHAR(30) NOT NULL,
    `eventId` VARCHAR(30) NOT NULL,
    `name` VARCHAR(120) NOT NULL,
    `publicToken` CHAR(64) NOT NULL,
    `maxPlayers` INTEGER NOT NULL DEFAULT 500,
    `playerCount` INTEGER NOT NULL DEFAULT 0,
    `totalRounds` INTEGER NOT NULL DEFAULT 3,
    `gridSize` INTEGER NOT NULL DEFAULT 5,
    `numberMin` INTEGER NOT NULL DEFAULT 1,
    `numberMax` INTEGER NOT NULL DEFAULT 75,
    `freeCenter` BOOLEAN NOT NULL DEFAULT true,
    `allowMultipleWinners` BOOLEAN NOT NULL DEFAULT true,
    `allowMultiplePatterns` BOOLEAN NOT NULL DEFAULT false,
    `cardMode` ENUM('FIXED_PER_GAME', 'REGENERATE_EACH_ROUND') NOT NULL DEFAULT 'FIXED_PER_GAME',
    `drawingMode` ENUM('MANUAL', 'AUTOMATIC') NOT NULL DEFAULT 'MANUAL',
    `drawIntervalSeconds` INTEGER NOT NULL DEFAULT 8,
    `soundEnabled` BOOLEAN NOT NULL DEFAULT true,
    `animationMode` VARCHAR(20) NOT NULL DEFAULT 'CINEMATIC',
    `theme` ENUM('PURPLE_ROYAL', 'GOLD_CELEBRATION', 'WEDDING_LUXURY', 'NEON_PARTY', 'CORPORATE_PREMIUM') NOT NULL DEFAULT 'PURPLE_ROYAL',
    `status` ENUM('DRAFT', 'PUBLISHED', 'REGISTRATION_OPEN', 'REGISTRATION_CLOSED', 'IN_PROGRESS', 'PAUSED', 'COMPLETED') NOT NULL DEFAULT 'DRAFT',
    `eventSequence` INTEGER NOT NULL DEFAULT 0,
    `createdAt` DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
    `updatedAt` DATETIME(3) NOT NULL,

    UNIQUE INDEX `Game_publicToken_key`(`publicToken`),
    INDEX `Game_eventId_status_createdAt_idx`(`eventId`, `status`, `createdAt`),
    INDEX `Game_status_updatedAt_idx`(`status`, `updatedAt`),
    PRIMARY KEY (`id`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

-- CreateTable
CREATE TABLE `GameRound` (
    `id` VARCHAR(30) NOT NULL,
    `gameId` VARCHAR(30) NOT NULL,
    `roundNumber` INTEGER NOT NULL,
    `status` ENUM('WAITING', 'ACTIVE', 'PAUSED', 'COMPLETED') NOT NULL DEFAULT 'WAITING',
    `drawCount` INTEGER NOT NULL DEFAULT 0,
    `startedAt` DATETIME(3) NULL,
    `endedAt` DATETIME(3) NULL,
    `createdAt` DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),

    INDEX `GameRound_gameId_status_idx`(`gameId`, `status`),
    UNIQUE INDEX `GameRound_gameId_roundNumber_key`(`gameId`, `roundNumber`),
    PRIMARY KEY (`id`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

-- CreateTable
CREATE TABLE `BingoPattern` (
    `id` VARCHAR(30) NOT NULL,
    `gameId` VARCHAR(30) NULL,
    `systemKey` VARCHAR(80) NULL,
    `name` VARCHAR(100) NOT NULL,
    `description` VARCHAR(500) NULL,
    `gridSize` INTEGER NOT NULL,
    `patternType` ENUM('HORIZONTAL', 'VERTICAL', 'DIAGONAL_LEFT', 'DIAGONAL_RIGHT', 'FOUR_CORNERS', 'X', 'FULL_HOUSE', 'BORDER', 'PLUS', 'T', 'L', 'CUSTOM') NOT NULL DEFAULT 'CUSTOM',
    `cellsJson` JSON NOT NULL,
    `isSystem` BOOLEAN NOT NULL DEFAULT false,
    `createdAt` DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
    `updatedAt` DATETIME(3) NOT NULL,

    UNIQUE INDEX `BingoPattern_systemKey_key`(`systemKey`),
    INDEX `BingoPattern_gameId_gridSize_patternType_idx`(`gameId`, `gridSize`, `patternType`),
    INDEX `BingoPattern_isSystem_gridSize_idx`(`isSystem`, `gridSize`),
    UNIQUE INDEX `BingoPattern_gameId_name_gridSize_key`(`gameId`, `name`, `gridSize`),
    PRIMARY KEY (`id`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

-- CreateTable
CREATE TABLE `Player` (
    `id` VARCHAR(30) NOT NULL,
    `gameId` VARCHAR(30) NOT NULL,
    `displayName` VARCHAR(120) NOT NULL,
    `normalizedName` VARCHAR(120) NOT NULL,
    `sessionTokenHash` CHAR(64) NOT NULL,
    `status` ENUM('ACTIVE', 'DISCONNECTED', 'REMOVED') NOT NULL DEFAULT 'ACTIVE',
    `joinedAt` DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
    `lastSeenAt` DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),

    INDEX `Player_gameId_status_joinedAt_idx`(`gameId`, `status`, `joinedAt`),
    INDEX `Player_lastSeenAt_idx`(`lastSeenAt`),
    UNIQUE INDEX `Player_gameId_normalizedName_key`(`gameId`, `normalizedName`),
    PRIMARY KEY (`id`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

-- CreateTable
CREATE TABLE `BingoCard` (
    `id` VARCHAR(30) NOT NULL,
    `playerId` VARCHAR(30) NOT NULL,
    `gameId` VARCHAR(30) NOT NULL,
    `roundId` VARCHAR(30) NOT NULL,
    `cardNumber` INTEGER NOT NULL,
    `gridSize` INTEGER NOT NULL,
    `numbersJson` JSON NOT NULL,
    `createdAt` DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),

    INDEX `BingoCard_gameId_playerId_idx`(`gameId`, `playerId`),
    UNIQUE INDEX `BingoCard_playerId_roundId_key`(`playerId`, `roundId`),
    UNIQUE INDEX `BingoCard_roundId_cardNumber_key`(`roundId`, `cardNumber`),
    PRIMARY KEY (`id`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

-- CreateTable
CREATE TABLE `DrawnNumber` (
    `id` VARCHAR(30) NOT NULL,
    `roundId` VARCHAR(30) NOT NULL,
    `number` INTEGER NOT NULL,
    `sequence` INTEGER NOT NULL,
    `drawnBy` VARCHAR(30) NULL,
    `drawnAt` DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),

    INDEX `DrawnNumber_roundId_drawnAt_idx`(`roundId`, `drawnAt`),
    UNIQUE INDEX `DrawnNumber_roundId_number_key`(`roundId`, `number`),
    UNIQUE INDEX `DrawnNumber_roundId_sequence_key`(`roundId`, `sequence`),
    PRIMARY KEY (`id`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

-- CreateTable
CREATE TABLE `PlayerMark` (
    `id` VARCHAR(30) NOT NULL,
    `playerId` VARCHAR(30) NOT NULL,
    `cardId` VARCHAR(30) NOT NULL,
    `roundId` VARCHAR(30) NOT NULL,
    `cellIndex` INTEGER NOT NULL,
    `number` INTEGER NOT NULL,
    `markedAt` DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),

    INDEX `PlayerMark_roundId_number_idx`(`roundId`, `number`),
    INDEX `PlayerMark_playerId_roundId_idx`(`playerId`, `roundId`),
    UNIQUE INDEX `PlayerMark_cardId_cellIndex_key`(`cardId`, `cellIndex`),
    PRIMARY KEY (`id`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

-- CreateTable
CREATE TABLE `Winner` (
    `id` VARCHAR(30) NOT NULL,
    `roundId` VARCHAR(30) NOT NULL,
    `playerId` VARCHAR(30) NOT NULL,
    `cardId` VARCHAR(30) NOT NULL,
    `patternId` VARCHAR(30) NOT NULL,
    `winningCellsJson` JSON NOT NULL,
    `drawSequence` INTEGER NOT NULL,
    `verifiedAt` DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),

    INDEX `Winner_roundId_verifiedAt_idx`(`roundId`, `verifiedAt`),
    INDEX `Winner_playerId_idx`(`playerId`),
    UNIQUE INDEX `Winner_roundId_playerId_key`(`roundId`, `playerId`),
    PRIMARY KEY (`id`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

-- CreateTable
CREATE TABLE `ActivityLog` (
    `id` VARCHAR(30) NOT NULL,
    `userId` VARCHAR(30) NULL,
    `eventId` VARCHAR(30) NULL,
    `gameId` VARCHAR(30) NULL,
    `playerId` VARCHAR(30) NULL,
    `action` VARCHAR(80) NOT NULL,
    `metadataJson` JSON NULL,
    `createdAt` DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),

    INDEX `ActivityLog_userId_createdAt_idx`(`userId`, `createdAt`),
    INDEX `ActivityLog_eventId_createdAt_idx`(`eventId`, `createdAt`),
    INDEX `ActivityLog_gameId_createdAt_idx`(`gameId`, `createdAt`),
    INDEX `ActivityLog_playerId_createdAt_idx`(`playerId`, `createdAt`),
    PRIMARY KEY (`id`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

-- CreateTable
CREATE TABLE `GameEventLog` (
    `id` VARCHAR(30) NOT NULL,
    `gameId` VARCHAR(30) NOT NULL,
    `roundId` VARCHAR(30) NULL,
    `eventType` VARCHAR(80) NOT NULL,
    `sequence` INTEGER NOT NULL,
    `payloadJson` JSON NOT NULL,
    `createdAt` DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),

    INDEX `GameEventLog_gameId_createdAt_idx`(`gameId`, `createdAt`),
    INDEX `GameEventLog_roundId_sequence_idx`(`roundId`, `sequence`),
    UNIQUE INDEX `GameEventLog_gameId_sequence_key`(`gameId`, `sequence`),
    PRIMARY KEY (`id`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

-- CreateTable
CREATE TABLE `SystemSetting` (
    `key` VARCHAR(80) NOT NULL,
    `value` TEXT NOT NULL,
    `updatedAt` DATETIME(3) NOT NULL,

    PRIMARY KEY (`key`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

-- CreateTable
CREATE TABLE `_BingoPatternToGameRound` (
    `A` VARCHAR(30) NOT NULL,
    `B` VARCHAR(30) NOT NULL,

    UNIQUE INDEX `_BingoPatternToGameRound_AB_unique`(`A`, `B`),
    INDEX `_BingoPatternToGameRound_B_index`(`B`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

-- AddForeignKey
ALTER TABLE `Game` ADD CONSTRAINT `Game_eventId_fkey` FOREIGN KEY (`eventId`) REFERENCES `Event`(`id`) ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE `GameRound` ADD CONSTRAINT `GameRound_gameId_fkey` FOREIGN KEY (`gameId`) REFERENCES `Game`(`id`) ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE `BingoPattern` ADD CONSTRAINT `BingoPattern_gameId_fkey` FOREIGN KEY (`gameId`) REFERENCES `Game`(`id`) ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE `Player` ADD CONSTRAINT `Player_gameId_fkey` FOREIGN KEY (`gameId`) REFERENCES `Game`(`id`) ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE `BingoCard` ADD CONSTRAINT `BingoCard_playerId_fkey` FOREIGN KEY (`playerId`) REFERENCES `Player`(`id`) ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE `BingoCard` ADD CONSTRAINT `BingoCard_gameId_fkey` FOREIGN KEY (`gameId`) REFERENCES `Game`(`id`) ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE `BingoCard` ADD CONSTRAINT `BingoCard_roundId_fkey` FOREIGN KEY (`roundId`) REFERENCES `GameRound`(`id`) ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE `DrawnNumber` ADD CONSTRAINT `DrawnNumber_roundId_fkey` FOREIGN KEY (`roundId`) REFERENCES `GameRound`(`id`) ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE `PlayerMark` ADD CONSTRAINT `PlayerMark_playerId_fkey` FOREIGN KEY (`playerId`) REFERENCES `Player`(`id`) ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE `PlayerMark` ADD CONSTRAINT `PlayerMark_cardId_fkey` FOREIGN KEY (`cardId`) REFERENCES `BingoCard`(`id`) ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE `PlayerMark` ADD CONSTRAINT `PlayerMark_roundId_fkey` FOREIGN KEY (`roundId`) REFERENCES `GameRound`(`id`) ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE `Winner` ADD CONSTRAINT `Winner_roundId_fkey` FOREIGN KEY (`roundId`) REFERENCES `GameRound`(`id`) ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE `Winner` ADD CONSTRAINT `Winner_playerId_fkey` FOREIGN KEY (`playerId`) REFERENCES `Player`(`id`) ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE `Winner` ADD CONSTRAINT `Winner_cardId_fkey` FOREIGN KEY (`cardId`) REFERENCES `BingoCard`(`id`) ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE `Winner` ADD CONSTRAINT `Winner_patternId_fkey` FOREIGN KEY (`patternId`) REFERENCES `BingoPattern`(`id`) ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE `ActivityLog` ADD CONSTRAINT `ActivityLog_userId_fkey` FOREIGN KEY (`userId`) REFERENCES `User`(`id`) ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE `ActivityLog` ADD CONSTRAINT `ActivityLog_eventId_fkey` FOREIGN KEY (`eventId`) REFERENCES `Event`(`id`) ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE `ActivityLog` ADD CONSTRAINT `ActivityLog_gameId_fkey` FOREIGN KEY (`gameId`) REFERENCES `Game`(`id`) ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE `ActivityLog` ADD CONSTRAINT `ActivityLog_playerId_fkey` FOREIGN KEY (`playerId`) REFERENCES `Player`(`id`) ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE `GameEventLog` ADD CONSTRAINT `GameEventLog_gameId_fkey` FOREIGN KEY (`gameId`) REFERENCES `Game`(`id`) ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE `GameEventLog` ADD CONSTRAINT `GameEventLog_roundId_fkey` FOREIGN KEY (`roundId`) REFERENCES `GameRound`(`id`) ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE `_BingoPatternToGameRound` ADD CONSTRAINT `_BingoPatternToGameRound_A_fkey` FOREIGN KEY (`A`) REFERENCES `BingoPattern`(`id`) ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE `_BingoPatternToGameRound` ADD CONSTRAINT `_BingoPatternToGameRound_B_fkey` FOREIGN KEY (`B`) REFERENCES `GameRound`(`id`) ON DELETE CASCADE ON UPDATE CASCADE;

-- Migration: 20261225200000_multiple_patterns_per_round
UPDATE `Game`
SET `allowMultiplePatterns` = true;

ALTER TABLE `Game`
    ALTER COLUMN `allowMultiplePatterns` SET DEFAULT true;

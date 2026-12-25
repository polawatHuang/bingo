UPDATE `Game`
SET `allowMultiplePatterns` = true;

ALTER TABLE `Game`
    ALTER COLUMN `allowMultiplePatterns` SET DEFAULT true;

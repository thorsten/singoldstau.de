<?php

declare(strict_types=1);

namespace App\Migrations;

use Doctrine\DBAL\Platforms\AbstractMySQLPlatform;
use Doctrine\DBAL\Schema\Schema;
use Doctrine\Migrations\AbstractMigration;

/**
 * Marks reports that found no train only because the train data was old. The others point to trains the board does
 * not know.
 */
final class Version20261223180000 extends AbstractMigration
{
    public function getDescription(): string
    {
        return 'Mark reports from times with old train data';
    }

    public function up(Schema $schema): void
    {
        $this->abortIf(
            !$this->connection->getDatabasePlatform() instanceof AbstractMySQLPlatform,
            'Migrations are written for MariaDB.',
        );
        $this->addSql('ALTER TABLE reports ADD stale TINYINT DEFAULT 0 NOT NULL');
    }

    public function down(Schema $schema): void
    {
        $this->addSql('ALTER TABLE reports DROP stale');
    }
}

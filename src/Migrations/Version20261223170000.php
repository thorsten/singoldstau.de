<?php

declare(strict_types=1);

namespace App\Migrations;

use Doctrine\DBAL\Platforms\AbstractMySQLPlatform;
use Doctrine\DBAL\Schema\Schema;
use Doctrine\Migrations\AbstractMigration;

/**
 * Keeps what the forecast expected next to what was reported, so the page can say how far off it was.
 */
final class Version20261223170000 extends AbstractMigration
{
    public function getDescription(): string
    {
        return 'Add the forecast offset to reports';
    }

    public function up(Schema $schema): void
    {
        $this->abortIf(
            !$this->connection->getDatabasePlatform() instanceof AbstractMySQLPlatform,
            'Migrations are written for MariaDB.',
        );
        $this->addSql('ALTER TABLE reports ADD predicted_seconds INT DEFAULT NULL AFTER offset_seconds');
    }

    public function down(Schema $schema): void
    {
        $this->addSql('ALTER TABLE reports DROP predicted_seconds');
    }
}

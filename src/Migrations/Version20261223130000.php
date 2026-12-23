<?php

declare(strict_types=1);

namespace App\Migrations;

use Doctrine\DBAL\Platforms\AbstractMySQLPlatform;
use Doctrine\DBAL\Schema\Schema;
use Doctrine\Migrations\AbstractMigration;

/**
 * Reports from the crossing, the only data this project has to keep.
 */
final class Version20261223130000 extends AbstractMigration
{
    public function getDescription(): string
    {
        return 'Create reports';
    }

    public function up(Schema $schema): void
    {
        $this->abortIf(
            !$this->connection->getDatabasePlatform() instanceof AbstractMySQLPlatform,
            'Migrations are written for MariaDB.',
        );
        $this->addSql(<<<'SQL'
            CREATE TABLE reports (
                id INT UNSIGNED AUTO_INCREMENT NOT NULL,
                direction VARCHAR(10) DEFAULT NULL,
                offset_seconds INT DEFAULT NULL,
                train_type VARCHAR(10) DEFAULT NULL,
                train_number VARCHAR(20) DEFAULT NULL,
                train_planned DATETIME DEFAULT NULL,
                live TINYINT NOT NULL,
                reported_at DATETIME NOT NULL,
                edge VARCHAR(5) NOT NULL,
                INDEX idx_reports_time (reported_at),
                INDEX idx_reports_learning (direction, edge, reported_at),
                PRIMARY KEY (id)
            ) DEFAULT CHARACTER SET utf8mb4
            SQL);
    }

    public function down(Schema $schema): void
    {
        $this->addSql('DROP TABLE reports');
    }
}

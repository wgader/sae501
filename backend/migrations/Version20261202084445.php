<?php

declare(strict_types=1);

namespace DoctrineMigrations;

use Doctrine\DBAL\Schema\Schema;
use Doctrine\Migrations\AbstractMigration;

/**
 * Auto-generated Migration: Please modify to your needs!
 */
final class Version20261202084445 extends AbstractMigration
{
    public function getDescription(): string
    {
        return '';
    }

    public function up(Schema $schema): void
    {
        // this up() migration is auto-generated, please modify it to your needs
        $this->addSql('ALTER TABLE association CHANGE module_subvention_actif module_subvention_actif TINYINT DEFAULT 1 NOT NULL, CHANGE module_materiel_actif module_materiel_actif TINYINT DEFAULT 1 NOT NULL, CHANGE module_salle_actif module_salle_actif TINYINT DEFAULT 1 NOT NULL');
    }

    public function down(Schema $schema): void
    {
        // this down() migration is auto-generated, please modify it to your needs
        $this->addSql('ALTER TABLE association CHANGE module_subvention_actif module_subvention_actif TINYINT DEFAULT 0 NOT NULL, CHANGE module_materiel_actif module_materiel_actif TINYINT DEFAULT 0 NOT NULL, CHANGE module_salle_actif module_salle_actif TINYINT DEFAULT 0 NOT NULL');
    }
}

<?php

declare(strict_types=1);

namespace DoctrineMigrations;

use Doctrine\DBAL\Schema\Schema;
use Doctrine\Migrations\AbstractMigration;

/**
 * Auto-generated Migration: Please modify to your needs!
 */
final class Version20261204073832 extends AbstractMigration
{
    public function getDescription(): string
    {
        return '';
    }

    public function up(Schema $schema): void
    {
        // this up() migration is auto-generated, please modify it to your needs
        $this->addSql('CREATE TABLE vault_document (id INT AUTO_INCREMENT NOT NULL, document_type VARCHAR(20) NOT NULL, label VARCHAR(255) NOT NULL, fichier_url VARCHAR(500) NOT NULL, fichier_metadata LONGTEXT DEFAULT NULL, expires_at DATE DEFAULT NULL, created_at DATETIME NOT NULL, updated_at DATETIME DEFAULT NULL, deleted_at DATETIME DEFAULT NULL, association_id INT NOT NULL, INDEX IDX_19568EAEEFB9C8A5 (association_id), PRIMARY KEY (id)) DEFAULT CHARACTER SET utf8mb4');
        $this->addSql('ALTER TABLE vault_document ADD CONSTRAINT FK_19568EAEEFB9C8A5 FOREIGN KEY (association_id) REFERENCES association (id) ON DELETE CASCADE');
    }

    public function down(Schema $schema): void
    {
        // this down() migration is auto-generated, please modify it to your needs
        $this->addSql('ALTER TABLE vault_document DROP FOREIGN KEY FK_19568EAEEFB9C8A5');
        $this->addSql('DROP TABLE vault_document');
    }
}

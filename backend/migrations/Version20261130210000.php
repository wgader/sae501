<?php

declare(strict_types=1);

namespace DoctrineMigrations;

use Doctrine\DBAL\Schema\Schema;
use Doctrine\Migrations\AbstractMigration;

/**
 * Création de la table vault_document pour le coffre-fort documentaire des associations.
 *
 * Chaque pièce est liée à une association, possède un type (ASSURANCE, STATUTS, RECEPISSE, RIB, AUTRE),
 * un libellé, un chemin de fichier privé, des métadonnées JSON et une date d'expiration optionnelle.
 * Le statut (VALID / EXPIRING_SOON / EXPIRED) est calculé à la volée par l'entité, non stocké.
 * Le soft-delete est assuré par deleted_at.
 */
final class Version20261130210000 extends AbstractMigration
{
    public function getDescription(): string
    {
        return 'Création de la table vault_document (coffre-fort documentaire des associations)';
    }

    public function up(Schema $schema): void
    {
        $this->addSql(<<<'SQL'
            CREATE TABLE vault_document (
                id              INT AUTO_INCREMENT NOT NULL,
                association_id  INT NOT NULL,
                document_type   VARCHAR(20) NOT NULL,
                label           VARCHAR(255) NOT NULL,
                fichier_url     VARCHAR(500) NOT NULL,
                fichier_metadata LONGTEXT DEFAULT NULL,
                expires_at      DATE DEFAULT NULL COMMENT '(DC2Type:date_immutable)',
                created_at      DATETIME NOT NULL COMMENT '(DC2Type:datetime_immutable)',
                updated_at      DATETIME DEFAULT NULL COMMENT '(DC2Type:datetime_immutable)',
                deleted_at      DATETIME DEFAULT NULL COMMENT '(DC2Type:datetime_immutable)',
                INDEX IDX_VAULT_ASSOCIATION (association_id),
                PRIMARY KEY(id)
            ) DEFAULT CHARACTER SET utf8mb4 COLLATE `utf8mb4_unicode_ci` ENGINE = InnoDB
        SQL);

        $this->addSql(<<<'SQL'
            ALTER TABLE vault_document
                ADD CONSTRAINT FK_vault_association
                FOREIGN KEY (association_id) REFERENCES association (id)
                ON DELETE CASCADE
        SQL);
    }

    public function down(Schema $schema): void
    {
        $this->addSql('ALTER TABLE vault_document DROP FOREIGN KEY FK_vault_association');
        $this->addSql('DROP TABLE vault_document');
    }
}

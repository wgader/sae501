<?php

declare(strict_types=1);

namespace DoctrineMigrations;

use Doctrine\DBAL\Schema\Schema;
use Doctrine\Migrations\AbstractMigration;

/**
 * Auto-generated Migration: Please modify to your needs!
 */
final class Version20261217173647 extends AbstractMigration
{
    public function getDescription(): string
    {
        return '';
    }

    public function up(Schema $schema): void
    {
        // this up() migration is auto-generated, please modify it to your needs
        $this->addSql('ALTER TABLE reservation_salle ADD campaign_wish_id INT DEFAULT NULL');
        $this->addSql('ALTER TABLE reservation_salle ADD CONSTRAINT FK_DE8AEFBEA02AAB4 FOREIGN KEY (campaign_wish_id) REFERENCES campaign_wish (id) ON DELETE SET NULL');
        $this->addSql('CREATE INDEX IDX_DE8AEFBEA02AAB4 ON reservation_salle (campaign_wish_id)');
    }

    public function down(Schema $schema): void
    {
        // this down() migration is auto-generated, please modify it to your needs
        $this->addSql('ALTER TABLE reservation_salle DROP FOREIGN KEY FK_DE8AEFBEA02AAB4');
        $this->addSql('DROP INDEX IDX_DE8AEFBEA02AAB4 ON reservation_salle');
        $this->addSql('ALTER TABLE reservation_salle DROP campaign_wish_id');
    }
}

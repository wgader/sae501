<?php

declare(strict_types=1);

namespace DoctrineMigrations;

use Doctrine\DBAL\Schema\Schema;
use Doctrine\Migrations\AbstractMigration;

/**
 * Auto-generated Migration: Please modify to your needs!
 */
final class Version20261202145419 extends AbstractMigration
{
    public function getDescription(): string
    {
        return '';
    }

    public function up(Schema $schema): void
    {
        // this up() migration is auto-generated, please modify it to your needs
        $this->addSql('CREATE TABLE chatbot_unresolved_question (id INT AUTO_INCREMENT NOT NULL, question VARCHAR(300) NOT NULL, created_at DATETIME NOT NULL, INDEX idx_chatbot_unresolved_created (created_at), PRIMARY KEY (id)) DEFAULT CHARACTER SET utf8mb4');
        $this->addSql('ALTER TABLE app_settings ADD support_email VARCHAR(180) DEFAULT \'contact@ville-feytiat.fr\' NOT NULL, ADD support_phone VARCHAR(30) DEFAULT NULL, ADD support_hours VARCHAR(255) DEFAULT NULL');
    }

    public function down(Schema $schema): void
    {
        // this down() migration is auto-generated, please modify it to your needs
        $this->addSql('DROP TABLE chatbot_unresolved_question');
        $this->addSql('ALTER TABLE app_settings DROP support_email, DROP support_phone, DROP support_hours');
    }
}
